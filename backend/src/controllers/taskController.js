import pool from '../db/pool.js'
import {
  validateTaskStatus,
  validateTaskPriority,
  validateTaskTransition,
  validateTaskDueDate,
} from '../utils/taskValidation.js'

export async function createTask(req, res, next) {
  const projectId = req.params.projectId
  const { title, status, priority, assignee_id, due_date } = req.body
  const resolvedStatus = status ?? 'Backlog'
  const resolvedPriority = priority ?? 'Medium'
  try {
    const projectCheck = await pool.query(
      'select project_id from projects where project_id = $1',
      [projectId],
    )
    if (projectCheck.rowCount === 0) {
      return res.status(404).json({ error: 'Project does not exist' })
    }
    validateTaskStatus(resolvedStatus)
    validateTaskPriority(resolvedPriority)
    validateTaskDueDate(due_date)
    if (assignee_id !== undefined && assignee_id !== null) {
      const memberCheck = await pool.query(
        'select user_id from project_members where project_id = $1 and user_id = $2',
        [projectId, assignee_id],
      )
      if (memberCheck.rowCount === 0) {
        return res.status(400).json({ error: 'Assignee must be a project member' })
      }
    }
    const query = `
      insert into tasks(project_id, title, status, priority, assignee_id, due_date)
      values ($1, $2, $3, $4, $5, $6)
      returning *
    `
    const result = await pool.query(query, [
      projectId,
      title.trim(),
      resolvedStatus,
      resolvedPriority,
      assignee_id ?? null,
      due_date ?? null,
    ])
    res.status(201).json({
      msg: 'Task is created successfully',
      task: result.rows[0],
    })
  } catch (e) {
    if (e.code === 'TASK_VALIDATION' || e.code === 'TASK_TRANSITION') {
      return res.status(400).json({ error: e.message })
    }
    next(e)
  }
}

export async function getTasks(req, res, next) {
  const projectId = req.params.projectId
  try {
    const result = await pool.query(
      'select * from tasks where project_id = $1 order by task_id',
      [projectId],
    )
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
  const { title, status, priority, assignee_id, due_date } = req.body
  try {
    const current = await pool.query('select * from tasks where task_id = $1', [
      id,
    ])
    if (current.rowCount === 0) {
      return res.status(404).json({ error: 'Task does not exist' })
    }
    const task = current.rows[0]
    const newStatus = status !== undefined ? status : task.status
    const newPriority = priority !== undefined ? priority : task.priority
    validateTaskStatus(newStatus)
    validateTaskPriority(newPriority)
    validateTaskDueDate(due_date)
    if (newStatus !== task.status) {
      validateTaskTransition(task.status, newStatus)
    }
    if (assignee_id !== undefined && assignee_id !== null) {
      const memberCheck = await pool.query(
        'select user_id from project_members where project_id = $1 and user_id = $2',
        [task.project_id, assignee_id],
      )
      if (memberCheck.rowCount === 0) {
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
    updates.push('updated_at = current_timestamp')
    values.push(id)
    const query = `
      update tasks
      set ${updates.join(', ')}
      where task_id = $${param}
      returning *
    `
    const result = await pool.query(query, values)
    res.status(200).json({
      msg: 'Task is updated successfully',
      task: result.rows[0],
    })
  } catch (e) {
    if (e.code === 'TASK_VALIDATION' || e.code === 'TASK_TRANSITION') {
      return res.status(400).json({ error: e.message })
    }
    next(e)
  }
}

export async function deleteTaskById(req, res, next) {
  const id = req.params.id
  try {
    const result = await pool.query(
      'delete from tasks where task_id = $1',
      [id],
    )
    if (!result.rowCount) {
      return res.status(404).json({ error: 'Task does not exist' })
    }
    res.json('successfully deleted')
  } catch (e) {
    next(e)
  }
}
