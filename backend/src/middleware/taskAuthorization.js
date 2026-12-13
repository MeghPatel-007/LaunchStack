import pool from '../db/pool.js'
import { getProjectRole } from '../db/projectMembership.js'
import { projectChecker } from './projectAuthorization.js'

export async function requireTaskProjectMember(req, res, next) {
  const projectId = req.params.projectId
  const userId = req.user.user_id
  try {
    if (!(await projectChecker(projectId))) {
      return res.status(404).json('Project does not exist')
    }
    const role = await getProjectRole(userId, projectId)
    if (role === null) {
      return res.status(403).json('Non members are not allowed')
    }
    next()
  } catch (e) {
    next(e)
  }
}

export async function requireTaskMember(req, res, next) {
  const taskId = req.params.id
  const userId = req.user.user_id
  try {
    const task = await pool.query(
      'select project_id from tasks where task_id = $1',
      [taskId],
    )
    if (task.rowCount === 0) {
      return res.status(404).json('Task does not exist')
    }
    const role = await getProjectRole(userId, task.rows[0].project_id)
    if (role === null) {
      return res.status(403).json('Non members are not allowed')
    }
    next()
  } catch (e) {
    next(e)
  }
}
