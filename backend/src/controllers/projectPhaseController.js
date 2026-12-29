// ? handles this requests and responses
// POST /projects/:projectId/phases  (owner creates phase + tasks)
// GET /projects/:projectId/phases
// GET /phases/:id
// PUT /phases/:id
// DELETE /phases/:id
// PUT /phases/:id/complete  (owner locks a phase as completed)

import pool from '../db/pool.js'
import { recordActivity } from '../db/activity.js'
import { validateTaskDueDate } from '../utils/taskValidation.js'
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

export async function createPhase(req, res, next) {
  const projectId = req.params.projectId
  const { name, description, deadline, tasks, position } = req.body
  const actorId = req.user.user_id

  const role = await getRole(actorId, projectId)
  if (role !== 'OWNER') {
    return res.status(403).json('Only project owners can create phases')
  }

  if (!name || String(name).trim() === '') {
    return res.status(400).json({ error: 'name is required' })
  }
  const phaseTasks = Array.isArray(tasks) ? tasks : []
  if (position === undefined || !Number.isInteger(position) || position <= 0) {
    return res.status(400).json({ error: 'position must be a positive integer' })
  }
  if (deadline !== undefined && deadline !== null && deadline !== '') {
    validateTaskDueDate(deadline)
  }

  // Validate each task.
  for (const t of phaseTasks) {
    if (!t.title || String(t.title).trim() === '') {
      return res.status(400).json({ error: 'each task needs a title' })
    }
    if (t.assignee_id !== undefined && t.assignee_id !== null) {
      validateTaskDueDate(t.due_date)
    }
  }

  const client = await pool.connect()
  try {
    await client.query('begin')
    const projectCheck = await client.query(
      'select project_id from projects where project_id = $1',
      [projectId],
    )
    if (projectCheck.rowCount === 0) {
      await client.query('rollback')
      return res.status(404).json({ error: 'Project does not exist' })
    }
    const positionCheck = await client.query(
      `select position from project_phases where project_id = $1 and position = $2`,
      [projectId, position],
    )
    if (positionCheck.rowCount > 0) {
      await client.query('rollback')
      return res.status(409).json({ error: 'Position is already used by another phase' })
    }

    const phaseResult = await client.query(
      `insert into project_phases(project_id, name, description, status, position, deadline)
       values ($1, $2, $3, 'NOT_STARTED', $4, $5)
       returning *`,
      [projectId, name.trim(), description ?? null, position, deadline ?? null],
    )
    const phase = phaseResult.rows[0]

    // Create tasks under this phase.
    const createdTasks = []
    for (const t of phaseTasks) {
      const assignee = t.assignee_id !== undefined && t.assignee_id !== null ? t.assignee_id : null
      if (assignee !== null) {
        const memberCheck = await client.query(
          'select user_id from project_members where project_id = $1 and user_id = $2',
          [projectId, assignee],
        )
        if (memberCheck.rowCount === 0) {
          await client.query('rollback')
          return res.status(400).json({ error: 'Assignee must be a project member' })
        }
      }
      const taskResult = await client.query(
        `insert into tasks(project_id, phase_id, title, status, priority, assignee_id, due_date)
         values ($1, $2, $3, 'Under Work', $4, $5, $6)
         returning *`,
        [projectId, phase.phase_id, t.title.trim(), t.priority ?? 'Medium', assignee, t.due_date ?? null],
      )
      createdTasks.push(taskResult.rows[0])
      if (assignee !== null) {
        await recordActivity(client, {
          projectId,
          actorId,
          action: 'task_assigned',
          targetType: 'task',
          targetId: taskResult.rows[0].task_id,
          metadata: { assignee_id: assignee, phase_id: phase.phase_id },
        })
      }
    }

    // Phase now has tasks -> IN_PROGRESS; no tasks -> NOT_STARTED.
    await recomputePhaseStatus(client, phase.phase_id, projectId)
    phase.status = phaseTasks.length > 0 ? 'IN_PROGRESS' : 'NOT_STARTED'

    await recordActivity(client, {
      projectId,
      actorId,
      action: 'phase_changed',
      targetType: 'phase',
      targetId: phase.phase_id,
      metadata: { name, deadline, taskCount: createdTasks.length },
    })

    await client.query('commit')
    res.status(201).json({
      msg: 'Project Phase is created successfully',
      phase,
      tasks: createdTasks,
    })
  } catch (e) {
    await client.query('rollback')
    if (e.code == 'PHASE_VALIDATION' || e.code === 'TASK_VALIDATION') {
      return res.status(400).json({ error: e.message })
    }
    next(e)
  } finally {
    client.release()
  }
}

export async function completePhase(req, res, next) {
  const phaseId = req.params.id
  const actorId = req.user.user_id

  const client = await pool.connect()
  try {
    await client.query('begin')
    const phaseCheck = await client.query(
      'select phase_id, project_id, status from project_phases where phase_id = $1',
      [phaseId],
    )
    if (phaseCheck.rowCount === 0) {
      await client.query('rollback')
      return res.status(404).json({ error: 'Phase does not exist' })
    }
    const phase = phaseCheck.rows[0]
    const role = await getRole(actorId, phase.project_id)
    if (role !== 'OWNER') {
      await client.query('rollback')
      return res.status(403).json('Only project owners can complete a phase')
    }
    if (phase.status === 'COMPLETED') {
      await client.query('rollback')
      return res.status(400).json({ error: 'Phase is already completed' })
    }
    // All tasks must be Done before a phase can be completed.
    const taskResult = await client.query(
      'select status from tasks where phase_id = $1',
      [phaseId],
    )
    if (taskResult.rows.length > 0 && !taskResult.rows.every((t) => t.status === 'Done')) {
      await client.query('rollback')
      return res.status(400).json({ error: 'All tasks must be completed before completing the phase' })
    }

    await client.query(
      `update project_phases
         set status = 'COMPLETED', updated_at = current_timestamp
       where phase_id = $1`,
      [phaseId],
    )
    await recordActivity(client, {
      projectId: phase.project_id,
      actorId,
      action: 'phase_changed',
      targetType: 'phase',
      targetId: phaseId,
      metadata: { status: 'COMPLETED', reason: 'owner_completed' },
    })
    await client.query('commit')
    res.status(200).json({ msg: 'Phase is completed successfully' })
  } catch (e) {
    await client.query('rollback')
    next(e)
  } finally {
    client.release()
  }
}

export async function getPhases(req, res, next) {
  const id = req.params.projectId
  try {
    const projectIdcheck = await pool.query(
      `select project_id from projects where project_id = $1`,
      [id],
    )
    if (projectIdcheck.rowCount === 0) {
      return res.status(404).json({ error: 'Project does not exist' })
    }
    const query = `
      select *
      from project_phases
      where project_id = $1
      order by position;
    `
    const result = await pool.query(query, [id])
    res.status(200).json(result.rows)
  } catch (e) {
    next(e)
  }
}

export async function getPhaseById(req, res, next) {
  const id = req.params.id
  try {
    const query = `
      select *
      from project_phases
      where phase_id = $1;
    `
    const result = await pool.query(query, [id])
    if (result.rowCount === 0) {
      return res.status(404).json('Phase id does not exist')
    }
    res.status(200).json(result.rows[0])
  } catch (e) {
    next(e)
  }
}

export async function putPhaseById(req, res, next) {
  const id = req.params.id
  const { name, description, position, deadline } = req.body
  const actorId = req.user.user_id
  const client = await pool.connect()
  try {
    await client.query('begin')
    const phaseIdcheck = await client.query(
      `
        select phase_id, project_id
        from project_phases
        where phase_id = $1`,
      [id],
    )
    if (phaseIdcheck.rowCount === 0) {
      await client.query('rollback')
      return res.status(404).json({ error: 'Phase id does not exist' })
    }
    const phase = phaseIdcheck.rows[0]
    const role = await getRole(actorId, phase.project_id)
    if (role !== 'OWNER') {
      await client.query('rollback')
      return res.status(403).json('Only project owners can edit a phase')
    }
    const positionCheck = await client.query(
      `
        select position
        from project_phases
        where project_id = $1
        and position = $2
        and phase_id != $3
        `,
      [phase.project_id, position, id],
    )
    if (positionCheck.rowCount > 0) {
      await client.query('rollback')
      return res
        .status(409)
        .json({ error: 'Position is already used by another phase' })
    }
    const query = `
      update project_phases
      set name = $2,
        description = $3,
        position = $4,
        deadline = $5,
        updated_at = current_timestamp
      where phase_id = $1
      returning *;
    `
    const result = await client.query(query, [
      id,
      name,
      description,
      position,
      deadline ?? null,
    ])
    await recomputePhaseStatus(client, id, phase.project_id)
    await recordActivity(client, {
      projectId: phase.project_id,
      actorId,
      action: 'phase_changed',
      targetType: 'phase',
      targetId: id,
      metadata: { name, description, position, deadline },
    })
    await client.query('commit')
    res.status(200).json({
      msg: 'Project Phase is updated successfully',
      phase: result.rows[0],
    })
  } catch (e) {
    await client.query('rollback')
    next(e)
  } finally {
    client.release()
  }
}

export async function deletePhaseById(req, res, next) {
  const id = req.params.id
  const actorId = req.user.user_id

  const client = await pool.connect()
  try {
    await client.query('begin')
    const phaseCheck = await client.query(
      'select phase_id, project_id from project_phases where phase_id = $1',
      [id],
    )
    if (phaseCheck.rowCount === 0) {
      await client.query('rollback')
      return res.status(404).json({ error: 'Id does not exist' })
    }
    const phase = phaseCheck.rows[0]
    const role = await getRole(actorId, phase.project_id)
    if (role !== 'OWNER') {
      await client.query('rollback')
      return res.status(403).json('Only project owners can delete a phase')
    }
    // Remove the phase's tasks first so the foreign key is satisfied.
    await client.query('delete from tasks where phase_id = $1', [id])
    const result = await client.query(
      'delete from project_phases where phase_id = $1',
      [id],
    )
    if (!result.rowCount) {
      await client.query('rollback')
      return res.status(404).json({ error: 'Id does not exist' })
    }
    await recordActivity(client, {
      projectId: phase.project_id,
      actorId,
      action: 'phase_changed',
      targetType: 'phase',
      targetId: id,
      metadata: { removed: true },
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
