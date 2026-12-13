import pool from './pool.js'

// Inserts an activity record through an optional transaction client. When a
// client is supplied the write joins that client's transaction; otherwise it
// runs on the pool directly. Callers are responsible for wrapping the action
// and this call in a single begin/commit so an activity is never persisted
// without the action it records.
export async function recordActivity(client, {
  projectId,
  actorId,
  action,
  targetType,
  targetId,
  metadata,
} = {}) {
  const query = `
    insert into activities(project_id, actor_id, action, target_type, target_id, metadata)
    values ($1, $2, $3, $4, $5, $6)
    returning *
  `
  const values = [projectId, actorId, action, targetType, targetId, metadata ?? null]
  const run = client ? client.query.bind(client) : pool.query.bind(pool)
  return run(query, values)
}
