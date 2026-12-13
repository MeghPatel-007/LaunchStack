import pool from '../db/pool.js'
import { getProjectRole } from '../db/projectMembership.js'

const DEFAULT_LIMIT = 10
const MAX_LIMIT = 100

export async function getActivities(req, res, next) {
  const projectId = Number(req.query.projectId)
  const userId = req.user.user_id
  const page = Math.max(Number(req.query.page) || 1, 1)
  const limit = Math.min(Math.max(Number(req.query.limit) || DEFAULT_LIMIT, 1), MAX_LIMIT)

  try {
    if (
      Number.isNaN(projectId) ||
      !Number.isInteger(projectId) ||
      projectId <= 0
    ) {
      return res.status(400).json({ error: 'projectId is required and must be a positive integer' })
    }

    const role = await getProjectRole(userId, projectId)
    if (role === null) {
      const projectCheck = await pool.query(
        'select project_id from projects where project_id = $1',
        [projectId],
      )
      if (projectCheck.rowCount === 0) {
        return res.status(404).json({ error: 'Project does not exist' })
      }
      return res.status(403).json({ error: 'Non members are not allowed' })
    }

    const offset = (page - 1) * limit
    const activitiesResult = await pool.query(
      `
        select activity_id, project_id, actor_id, action, target_type, target_id, metadata, created_at
        from activities
        where project_id = $1
        order by created_at desc, activity_id desc
        limit $2 offset $3
      `,
      [projectId, limit, offset],
    )
    const countResult = await pool.query(
      'select count(*)::int as total from activities where project_id = $1',
      [projectId],
    )
    const total = countResult.rows[0].total
    res.status(200).json({
      activities: activitiesResult.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    })
  } catch (e) {
    next(e)
  }
}
