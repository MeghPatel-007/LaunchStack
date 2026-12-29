import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import {
  addMember,
  assertTestEnvironment,
  cleanup,
  closePool,
  createPhase,
  createProject,
  loginCookie,
  registerUser,
  request,
  app,
  pool,
} from './helpers.js'

const createdEmails = []
const createdProjectIds = []

const ORIGIN = 'http://localhost:3000'

before(async () => {
  assertTestEnvironment()
  await pool.query('SELECT 1')
})

after(async () => {
  await cleanup({ projectIds: createdProjectIds, emails: createdEmails })
  await closePool()
})

async function setupOwner(projectOverrides) {
  const owner = await registerUser()
  createdEmails.push(owner.email)
  const cookie = await loginCookie(owner.email, owner.password)
  const projectId = await createProject(cookie, projectOverrides)
  createdProjectIds.push(projectId)
  return { owner, cookie, projectId }
}

async function setupMember(projectId, ownerCookie) {
  const member = await registerUser()
  createdEmails.push(member.email)
  await addMember(ownerCookie, projectId, member.userId)
  const cookie = await loginCookie(member.email, member.password)
  return { ...member, cookie }
}

async function activitiesFor(cookie, projectId, query = {}) {
  const response = await request(app)
    .get('/activities')
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .query({ projectId, ...query })
  return response
}

async function activityCount(cookie, projectId) {
  const response = await activitiesFor(cookie, projectId)
  return response.body.pagination.total
}

test('activity routes - reject unauthenticated requests', async () => {
  const { projectId } = await setupOwner()
  const response = await request(app)
    .get('/activities')
    .set('Origin', ORIGIN)
    .query({ projectId })
  assert.equal(response.status, 401)
  assert.deepEqual(response.body, { error: 'Authentication required' })
})

test('activity routes - reject invalid projectId', async () => {
  const { cookie } = await setupOwner()
  const response = await activitiesFor(cookie, 'abc')
  assert.equal(response.status, 400)
  assert.equal(response.body.error, 'projectId is required and must be a positive integer')
})

test('activity routes - reject unknown project', async () => {
  const { cookie } = await setupOwner()
  const response = await activitiesFor(cookie, 999999999)
  assert.equal(response.status, 404)
  assert.equal(response.body.error, 'Project does not exist')
})

test('activity routes - reject non-members', async () => {
  const { cookie, projectId } = await setupOwner()
  const outsider = await registerUser()
  createdEmails.push(outsider.email)
  const outsiderCookie = await loginCookie(outsider.email, outsider.password)
  const response = await activitiesFor(outsiderCookie, projectId)
  assert.equal(response.status, 403)
  assert.equal(response.body.error, 'Non members are not allowed')
})

test('POST /projects - creates a project_created activity in the same transaction', async () => {
  const { owner, cookie, projectId } = await setupOwner()

  const response = await activitiesFor(cookie, projectId)
  assert.equal(response.status, 200)
  assert.equal(response.body.pagination.total, 1)

  const activity = response.body.activities[0]
  assert.equal(activity.action, 'project_created')
  assert.equal(activity.target_type, 'project')
  assert.equal(activity.target_id, projectId)
  assert.equal(activity.actor_id, owner.userId)
  assert.equal(activity.project_id, projectId)
  assert.ok(activity.created_at, 'activity timestamp must be set')
})

test('POST /projects/:id/members - creates a member_added activity', async () => {
  const { cookie, projectId, owner } = await setupOwner()
  const member = await registerUser()
  createdEmails.push(member.email)
  await addMember(cookie, projectId, member.userId)

  const response = await activitiesFor(cookie, projectId)
  assert.equal(response.status, 200)
  assert.equal(response.body.pagination.total, 2)

  const memberAdded = response.body.activities.find((a) => a.action === 'member_added')
  assert.ok(memberAdded, 'expected a member_added activity')
  assert.equal(memberAdded.actor_id, owner.userId)
  assert.equal(memberAdded.target_type, 'project')
  assert.equal(memberAdded.target_id, projectId)
  assert.deepEqual(memberAdded.metadata, { addedUserId: member.userId, role: 'MEMBER' })
})

test('POST /projects/:projectId/tasks - creates a task_created activity', async () => {
  const { cookie, projectId } = await setupOwner()

  const response = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ title: 'Design dashboard', status: 'Under Work', priority: 'Medium' })
  assert.equal(response.status, 201)
  const taskId = response.body.task.task_id

  const activities = await activitiesFor(cookie, projectId)
  assert.equal(activities.status, 200)
  const taskCreated = activities.body.activities.find((a) => a.action === 'task_created')
  assert.ok(taskCreated, 'expected a task_created activity')
  assert.equal(taskCreated.target_type, 'task')
  assert.equal(taskCreated.target_id, taskId)
  assert.equal(taskCreated.project_id, projectId)
})

test('PUT /tasks/:id - creates a task_assigned activity when assignee is set', async () => {
  const { cookie, projectId } = await setupOwner()
  const member = await registerUser()
  createdEmails.push(member.email)
  await addMember(cookie, projectId, member.userId)

  const post = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ title: 'Task', status: 'Under Work', priority: 'Medium' })
  assert.equal(post.status, 201)
  const taskId = post.body.task.task_id

  const response = await request(app)
    .put(`/tasks/${taskId}`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ assignee_id: member.userId })
  assert.equal(response.status, 200)

  const activities = await activitiesFor(cookie, projectId)
  const assigned = activities.body.activities.find((a) => a.action === 'task_assigned')
  assert.ok(assigned, 'expected a task_assigned activity')
  assert.equal(assigned.target_type, 'task')
  assert.equal(assigned.target_id, taskId)
  assert.deepEqual(assigned.metadata, {
    assignee_id: member.userId,
    phase_id: null,
  })
})

test('PUT /tasks/:id - creates a task_status_changed activity on review transitions', async () => {
  const { cookie, projectId } = await setupOwner()
  const member = await setupMember(projectId, cookie)

  const post = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ title: 'Task', status: 'Under Work', priority: 'Medium', assignee_id: member.userId })
  assert.equal(post.status, 201)
  const taskId = post.body.task.task_id

  // Member submits for review: Under Work -> Under Review.
  const submit = await request(app)
    .put(`/tasks/${taskId}`)
    .set('Cookie', member.cookie)
    .set('Origin', ORIGIN)
    .send({ status: 'Under Review' })
  assert.equal(submit.status, 200)

  const activities = await activitiesFor(cookie, projectId)
  const changed = activities.body.activities.find((a) => a.action === 'task_status_changed')
  assert.ok(changed, 'expected a task_status_changed activity')
  assert.deepEqual(changed.metadata, { oldStatus: 'Under Work', newStatus: 'Under Review', phase_id: null })
})

test('POST /projects/:projectId/phases - then PUT /phases/:id creates a phase_changed activity', async () => {
  const { cookie, projectId } = await setupOwner()

  const phase = await createPhase(cookie, projectId)
  assert.equal(phase.status, 'IN_PROGRESS')

  const response = await request(app)
    .put(`/phases/${phase.phase_id}`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({
      name: 'Discovery',
      description: 'Learn the domain',
      position: 1,
      deadline: '2026-12-20',
    })
  assert.equal(response.status, 200)

  const activities = await activitiesFor(cookie, projectId)
  const phaseChanged = activities.body.activities.find((a) => a.action === 'phase_changed')
  assert.ok(phaseChanged, 'expected a phase_changed activity')
  assert.equal(phaseChanged.target_type, 'phase')
  assert.equal(phaseChanged.target_id, phase.phase_id)
  assert.equal(phaseChanged.metadata.name, 'Discovery')
})

test('GET /activities - paginates results', async () => {
  const { cookie, projectId } = await setupOwner()

  // Create several tasks to generate several task_created activities.
  for (let i = 1; i <= 5; i++) {
    await request(app)
      .post(`/projects/${projectId}/tasks`)
      .set('Cookie', cookie)
      .set('Origin', ORIGIN)
      .send({ title: `Task ${i}`, status: 'Under Work', priority: 'Medium' })
  }

  const first = await activitiesFor(cookie, projectId, { page: 1, limit: 2 })
  assert.equal(first.status, 200)
  assert.equal(first.body.activities.length, 2)
  assert.equal(first.body.pagination.page, 1)
  assert.equal(first.body.pagination.limit, 2)
  assert.equal(first.body.pagination.total, 6) // 1 project_created + 5 task_created
  assert.equal(first.body.pagination.totalPages, 3)

  const second = await activitiesFor(cookie, projectId, { page: 2, limit: 2 })
  assert.equal(second.body.activities.length, 2)
  assert.equal(second.body.pagination.page, 2)

  const last = await activitiesFor(cookie, projectId, { page: 3, limit: 2 })
  assert.equal(last.body.activities.length, 2)
  assert.equal(last.body.pagination.page, 3)
})

test('GET /activities - orders activities newest first', async () => {
  const { cookie, projectId } = await setupOwner()

  await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ title: 'First task', status: 'Under Work', priority: 'Medium' })
  await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ title: 'Second task', status: 'Under Work', priority: 'Medium' })

  const activities = await activitiesFor(cookie, projectId)
  assert.equal(activities.body.activities.length, 3)
  assert.equal(activities.body.activities[0].action, 'task_created')
  const second = activities.body.activities[1]
  const third = activities.body.activities[2]
  assert.equal(second.action, 'task_created')
  assert.equal(third.action, 'project_created')
})

test('GET /activities - scoped to project only', async () => {
  const { cookie: ownerA, projectId: projectA } = await setupOwner()
  const { cookie: ownerB, projectId: projectB } = await setupOwner()

  await request(app)
    .post(`/projects/${projectA}/tasks`)
    .set('Cookie', ownerA)
    .set('Origin', ORIGIN)
    .send({ title: 'Task A', status: 'Under Work', priority: 'Medium' })

  const activities = await activitiesFor(ownerB, projectB)
  assert.equal(activities.status, 200)
  assert.equal(activities.body.pagination.total, 1) // only projectB's project_created
  assert.ok(
    activities.body.activities.every((a) => a.project_id === projectB),
    'every activity must belong to the requested project',
  )
})

test('activity records cannot be created without an action', async () => {
  const { cookie, projectId } = await setupOwner()
  const countBefore = await activityCount(cookie, projectId)

  // There is no standalone activity creation endpoint; posting directly should
  // not create an activity.
  const response = await request(app)
    .post('/activities')
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ projectId, action: 'project_created' })
  assert.equal(response.status, 404)

  const countAfter = await activityCount(cookie, projectId)
  assert.equal(countAfter, countBefore)
})
