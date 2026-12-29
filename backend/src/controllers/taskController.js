import pool from '../db/pool.js'
import { recordActivity } from '../db/activity.js'
import {
  validateTaskStatus,
  validateTaskPriority,
  validateTaskTransition,
  validateTaskDueDate,
} from '../utils/taskValidation.js'
import { getProjectRole } from '../db/projectMembership.js'

async function getRole(userId, projectId) {
  return getProjectRole(userId, projectId)
}

// Recomputes phase status from its tasks:
// - no tasks  -> NOT_STARTED
// - any task  -> IN_PROGRESS
// - all Done  -> COMPLETED
async function recomputePhaseStatus(client, phaseId, projectId) {
  if (!phaseId) return
  const taskResult = await client.query(
    'select status from tasks where phase_id = $1',
    [phaseId],
  )
  const tasks = taskResult.rows
  let newStatus = 'NOT_STARTED'
  if (tasks.length > 0) {
    newStatus = tasks.every((t) => t.status === 'Done') ? 'COMPLETED' : 'IN_PROGRESS'
  }
  await client.query(
    `update project_phases
       set status = $1, updated_at = current_timestamp
     where phase_id = $2`,
    [newStatus, phaseId],
  )
}

export async function createTask(req, res, next) {
  const projectId = req.params.projectId
  const { title, status, phase_id, assignee_id, due_date, priority } = req.body
  const actorId = req.user.user_id

  const role = await getRole(actorId, projectId)
  if (role !== 'OWNER') {
    return res.status(403).json('Only project owners can create tasks')
  }

  if (typeof title !== 'string' || title.trim() === '') {
    return res.status(400).json({ error: 'title is required and must be a non-empty string' })
  }
  const titleStr = title.trim()

  // Validate the phase belongs to this project, when one is provided.
  if (phase_id !== undefined && phase_id !== null && phase_id !== '') {
    const phaseCheck = await pool.query(
      'select phase_id from project_phases where phase_id = $1 and project_id = $2',
      [phase_id, projectId],
    )
    if (phaseCheck.rowCount === 0) {
      return res.status(404).json({ error: 'Phase does not exist in this project' })
    }
  }

  const resolvedStatus = status ?? 'Under Work'

  const client = await pool.connect()
  try {
    await client.query('begin')
    validateTaskStatus(resolvedStatus)
    validateTaskPriority(priority ?? 'Medium')
    validateTaskDueDate(due_date)
    const projectCheck = await client.query(
      'select project_id from projects where project_id = $1',
      [projectId],
    )
    if (projectCheck.rowCount === 0) {
      await client.query('rollback')
      return res.status(404).json({ error: 'Project does not exist' })
    }
    if (assignee_id !== undefined && assignee_id !== null) {
      const memberCheck = await client.query(
        'select user_id from project_members where project_id = $1 and user_id = $2',
        [projectId, assignee_id],
      )
      if (memberCheck.rowCount === 0) {
        await client.query('rollback')
        return res.status(400).json({ error: 'Assignee must be a project member' })
      }
    }
    const query = `
      insert into tasks(project_id, phase_id, title, status, priority, assignee_id, due_date)
      values ($1, $2, $3, $4, $5, $6, $7)
      returning *
    `
    const result = await client.query(query, [
      projectId,
      phase_id,
      titleStr,
      resolvedStatus,
      priority ?? 'Medium',
      assignee_id ?? null,
      due_date ?? null,
    ])
    const task = result.rows[0]

    // Phase now has a task -> move to IN_PROGRESS.
    await recomputePhaseStatus(client, phase_id, projectId)

    await recordActivity(client, {
      projectId,
      actorId,
      action: 'task_created',
      targetType: 'task',
      targetId: task.task_id,
      metadata: { phase_id },
    })
    if (assignee_id !== undefined && assignee_id !== null) {
      await recordActivity(client, {
        projectId,
        actorId,
        action: 'task_assigned',
        targetType: 'task',
        targetId: task.task_id,
        metadata: { assignee_id, phase_id },
      })
    }
    await client.query('commit')
    res.status(201).json({
      msg: 'Task is created successfully',
      task,
    })
  } catch (e) {
    await client.query('rollback')
    if (e.code === 'TASK_VALIDATION' || e.code === 'TASK_TRANSITION') {
      return res.status(400).json({ error: e.message })
    }
    next(e)
  } finally {
    client.release()
  }
}

export async function getTasks(req, res, next) {
  const projectId = req.params.projectId
  const { phase_id } = req.query
  try {
    let query = 'select * from tasks where project_id = $1'
    const values = [projectId]
    if (phase_id !== undefined && phase_id !== null && phase_id !== '') {
      query += ' and phase_id = $2'
      values.push(phase_id)
    }
    query += ' order by task_id'
    const result = await pool.query(query, values)
    res.status(200).json(result.rows)
  } catch (e) {
    next(e)
  }
}

export async function getTaskById(req, res, next) {
  const id = req.params.id
  try {
    const result = await pool.query('select * from tasks where task_id = $1', [
      id,
    ])
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Task does not exist' })
    }
    res.status(200).json(result.rows[0])
  } catch (e) {
    next(e)
  }
}

export async function putTaskById(req, res, next) {
  const id = req.params.id
  const { title, status, priority, assignee_id, due_date, review_feedback } =
    req.body
  const actorId = req.user.user_id

  const client = await pool.connect()
  try {
    await client.query('begin')
    const current = await client.query('select * from tasks where task_id = $1', [
      id,
    ])
    if (current.rowCount === 0) {
      await client.query('rollback')
      return res.status(404).json({ error: 'Task does not exist' })
    }
    const task = current.rows[0]
    const role = await getRole(actorId, task.project_id)
    if (role === null) {
      await client.query('rollback')
      return res.status(403).json('Non members are not allowed')
    }

    const newStatus = status !== undefined ? status : task.status
    const newPriority = priority !== undefined ? priority : task.priority
    validateTaskStatus(newStatus)
    validateTaskPriority(newPriority)
    validateTaskDueDate(due_date)

    // Authorization matrix on status changes.
    const statusChanging = newStatus !== task.status
    if (statusChanging) {
      if (role === 'MEMBER') {
        // A member may only submit their own assigned task for review.
        if (task.assignee_id !== actorId) {
          await client.query('rollback')
          return res
            .status(403)
            .json('You can only submit tasks assigned to you for review')
        }
        if (task.status !== 'Under Work') {
          await client.query('rollback')
          return res.status(400).json({
            error: 'Only Under Work tasks can be submitted for review',
          })
        }
        if (newStatus !== 'Under Review') {
          await client.query('rollback')
          return res.status(400).json({
            error: 'Members can only move a task to Under Review',
          })
        }
      } else if (role === 'OWNER') {
        // Owner submitting their own assigned task for review (Under Work -> Under Review).
        if (task.status === 'Under Work' && newStatus === 'Under Review') {
          if (task.assignee_id !== actorId) {
            await client.query('rollback')
            return res
              .status(403)
              .json('You can only submit tasks assigned to you for review')
          }
        } else if (task.status === 'Under Review') {
          // Owner approves (Under Review -> Done) or rejects (Under Review -> Under Work).
          if (!['Done', 'Under Work'].includes(newStatus)) {
            await client.query('rollback')
            return res.status(400).json({
              error: 'Owner can only move a task to Done or Under Work',
            })
          }
          if (newStatus === 'Under Work' && (!review_feedback || review_feedback.trim() === '')) {
            await client.query('rollback')
            return res.status(400).json({
              error: 'Review feedback is required when rejecting a task',
            })
          }
        } else {
          await client.query('rollback')
          return res.status(400).json({
            error: 'Only tasks in Under Review can be approved or rejected',
          })
        }
      }
    }

    if (newStatus !== task.status) {
      validateTaskTransition(task.status, newStatus)
    }

    if (assignee_id !== undefined && assignee_id !== null) {
      const memberCheck = await client.query(
        'select user_id from project_members where project_id = $1 and user_id = $2',
        [task.project_id, assignee_id],
      )
      if (memberCheck.rowCount === 0) {
        await client.query('rollback')
        return res.status(400).json({ error: 'Assignee must be a project member' })
      }
    }

    const updates = []
    const values = []
    let param = 1
    if (title !== undefined) {
      updates.push(`title = $${param++}`)
      values.push(title.trim())
    }
    if (status !== undefined) {
      updates.push(`status = $${param++}`)
      values.push(newStatus)
    }
    if (priority !== undefined) {
      updates.push(`priority = $${param++}`)
      values.push(newPriority)
    }
    if (assignee_id !== undefined) {
      updates.push(`assignee_id = $${param++}`)
      values.push(assignee_id)
    }
    if (due_date !== undefined) {
      updates.push(`due_date = $${param++}`)
      values.push(due_date)
    }
    if (review_feedback !== undefined) {
      updates.push(`review_feedback = $${param++}`)
      values.push(review_feedback || null)
    }
    updates.push('updated_at = current_timestamp')
    values.push(id)
    const query = `
      update tasks
      set ${updates.join(', ')}
      where task_id = $${param}
      returning *
    `
    const result = await client.query(query, values)
    const updated = result.rows[0]

    if (assignee_id !== undefined && assignee_id !== null && assignee_id !== task.assignee_id) {
      await recordActivity(client, {
        projectId: task.project_id,
        actorId,
        action: 'task_assigned',
        targetType: 'task',
        targetId: id,
        metadata: { assignee_id, phase_id: task.phase_id },
      })
    }

    if (statusChanging) {
      await recomputePhaseStatus(client, task.phase_id, task.project_id)

      if (role === 'OWNER' && newStatus === 'Done') {
        await recordActivity(client, {
          projectId: task.project_id,
          actorId,
          action: 'task_status_changed',
          targetType: 'task',
          targetId: id,
          metadata: { oldStatus: task.status, newStatus, phase_id: task.phase_id },
        })
      }
      if (role === 'OWNER' && newStatus === 'Under Work') {
        await recordActivity(client, {
          projectId: task.project_id,
          actorId,
          action: 'task_status_changed',
          targetType: 'task',
          targetId: id,
          metadata: {
            oldStatus: task.status,
            newStatus,
            review_feedback,
            phase_id: task.phase_id,
          },
        })
      }
      if (role === 'MEMBER' && newStatus === 'Under Review') {
        await recordActivity(client, {
          projectId: task.project_id,
          actorId,
          action: 'task_status_changed',
          targetType: 'task',
          targetId: id,
          metadata: { oldStatus: task.status, newStatus, phase_id: task.phase_id },
        })
      }
    }

    await client.query('commit')
    res.status(200).json({
      msg: 'Task is updated successfully',
      task: updated,
    })
  } catch (e) {
    await client.query('rollback')
    if (e.code === 'TASK_VALIDATION' || e.code === 'TASK_TRANSITION') {
      return res.status(400).json({ error: e.message })
    }
    next(e)
  } finally {
    client.release()
  }
}

export async function deleteTaskById(req, res, next) {
  const id = req.params.id
  const actorId = req.user.user_id

  const client = await pool.connect()
  try {
    await client.query('begin')
    const current = await client.query(
      'select project_id, phase_id from tasks where task_id = $1',
      [id],
    )
    if (!current.rowCount) {
      await client.query('rollback')
      return res.status(404).json({ error: 'Task does not exist' })
    }
    const task = current.rows[0]
    const role = await getRole(actorId, task.project_id)
    if (role !== 'OWNER') {
      await client.query('rollback')
      return res.status(403).json('Only project owners can delete tasks')
    }
    const phaseId = task.phase_id
    const projectId = task.project_id
    const result = await pool.query('delete from tasks where task_id = $1', [id])
    if (!result.rowCount) {
      await client.query('rollback')
      return res.status(404).json({ error: 'Task does not exist' })
    }
    await recomputePhaseStatus(client, phaseId, projectId)
    await recordActivity(client, {
      projectId,
      actorId,
      action: 'task_status_changed',
      targetType: 'task',
      targetId: id,
      metadata: { phase_id: phaseId, removed: true },
    })
    await client.query('commit')
    res.json('successfully deleted')
  } catch (e) {
    await client.query('rollback')
    next(e)
  } finally {
    client.release()
  }
}
