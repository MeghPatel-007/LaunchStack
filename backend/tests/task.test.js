import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import {
  addMember,
  assertTestEnvironment,
  cleanup,
  closePool,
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

function taskBody(overrides = {}) {
  return {
    title: 'Design the dashboard',
    status: 'Under Work',
    priority: 'Medium',
    ...overrides,
  }
}

test('task routes - reject unauthenticated requests', async () => {
  const { projectId } = await setupOwner()
  const taskId = 1
  const responses = await Promise.all([
    request(app)
      .post(`/projects/${projectId}/tasks`)
      .set('Origin', ORIGIN)
      .send(taskBody()),
    request(app).get(`/projects/${projectId}/tasks`),
    request(app).get(`/tasks/${taskId}`),
    request(app)
      .put(`/tasks/${taskId}`)
      .set('Origin', ORIGIN)
      .send(taskBody()),
    request(app).delete(`/tasks/${taskId}`).set('Origin', ORIGIN),
  ])

  for (const response of responses) {
    assert.equal(response.status, 401)
    assert.deepEqual(response.body, { error: 'Authentication required' })
  }
})

test('POST /projects/:projectId/tasks - creates a task as a project member', async () => {
  const { cookie, projectId, owner } = await setupOwner()

  const response = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody())

  assert.equal(response.status, 201)
  assert.equal(response.body.msg, 'Task is created successfully')
  assert.equal(response.body.task.project_id, projectId)
  assert.equal(response.body.task.title, 'Design the dashboard')
  assert.equal(response.body.task.status, 'Under Work')
  assert.equal(response.body.task.priority, 'Medium')
  assert.equal(response.body.task.assignee_id, null)
  assert.equal(response.body.task.due_date, null)
  assert.equal(typeof response.body.task.task_id, 'number')

  const stored = await pool.query(
    'SELECT title, status, priority, assignee_id, due_date FROM tasks WHERE task_id = $1',
    [response.body.task.task_id],
  )
  assert.deepEqual(stored.rows[0], {
    title: 'Design the dashboard',
    status: 'Under Work',
    priority: 'Medium',
    assignee_id: null,
    due_date: null,
  })
})

test('POST /projects/:projectId/tasks - accepts status, priority, assignee and due date', async () => {
  const { cookie, projectId } = await setupOwner()
  const member = await setupMember(projectId, cookie)

  const response = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(
      taskBody({
        status: 'Under Work',
        priority: 'High',
        assignee_id: member.userId,
        due_date: '2026-12-20',
      }),
    )

  assert.equal(response.status, 201)
  assert.equal(response.body.task.status, 'Under Work')
  assert.equal(response.body.task.priority, 'High')
  assert.equal(response.body.task.assignee_id, member.userId)
  assert.ok(response.body.task.due_date, 'due date should be stored')
  const storedDue = await pool.query(
    'select to_char(due_date, \'YYYY-MM-DD\') as due_date from tasks where task_id = $1',
    [response.body.task.task_id],
  )
  assert.equal(storedDue.rows[0].due_date, '2026-12-20')
})

test('POST /projects/:projectId/tasks - rejects invalid body, status, priority, and non-member assignee', async () => {
  const { cookie, projectId } = await setupOwner()
  const outsider = await registerUser()
  createdEmails.push(outsider.email)

  const cases = [
    [{ title: undefined, status: 'Under Work' }, 'title is required and must be a non-empty string'],
    [{ title: '   ' }, 'title is required and must be a non-empty string'],
    [{ title: 42 }, 'title is required and must be a non-empty string'],
    [{ title: 'x', status: 'Archived' }, 'Invalid Task status'],
    [{ title: 'x', priority: 'Urgent' }, 'Invalid Task priority'],
    [
      { title: 'x', assignee_id: outsider.userId },
      'Assignee must be a project member',
    ],
  ]

  for (const [body, error] of cases) {
    const response = await request(app)
      .post(`/projects/${projectId}/tasks`)
      .set('Cookie', cookie)
      .set('Origin', ORIGIN)
      .send(taskBody(body))

    assert.equal(response.status, 400)
    assert.deepEqual(response.body, { error })
  }
})

test('POST /projects/:projectId/tasks - rejects unknown project and non-members', async () => {
  const { cookie } = await setupOwner()
  const outsider = await registerUser()
  createdEmails.push(outsider.email)
  const outsiderCookie = await loginCookie(outsider.email, outsider.password)

  const missing = await request(app)
    .post('/projects/2000000000/tasks')
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody())
  assert.equal(missing.status, 404)
  assert.equal(missing.body, 'Project does not exist')

  const projectId = await createProject(cookie)
  createdProjectIds.push(projectId)
  const forbidden = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', outsiderCookie)
    .set('Origin', ORIGIN)
    .send(taskBody())
  assert.equal(forbidden.status, 403)
  assert.equal(forbidden.body, 'Non members are not allowed')
})

test('GET /projects/:projectId/tasks - lists tasks for members', async () => {
  const { cookie, projectId } = await setupOwner()
  await createProject(cookie)
  await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody({ title: 'First' }))
  await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody({ title: 'Second' }))

  const asOwner = await request(app)
    .get(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
  assert.equal(asOwner.status, 200)
  assert.deepEqual(
    asOwner.body.map((task) => task.title),
    ['First', 'Second'],
  )

  const member = await setupMember(projectId, cookie)
  const asMember = await request(app)
    .get(`/projects/${projectId}/tasks`)
    .set('Cookie', member.cookie)
  assert.equal(asMember.status, 200)
  assert.equal(asMember.body.length, 2)
})

test('GET /projects/:projectId/tasks - returns an empty list for a project without tasks', async () => {
  const { cookie, projectId } = await setupOwner()

  const response = await request(app)
    .get(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)

  assert.equal(response.status, 200)
  assert.deepEqual(response.body, [])
})

test('GET /tasks/:id - returns a task to project members', async () => {
  const { cookie, projectId } = await setupOwner()
  const task = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody())
  const member = await setupMember(projectId, cookie)

  const response = await request(app)
    .get(`/tasks/${task.body.task.task_id}`)
    .set('Cookie', member.cookie)

  assert.equal(response.status, 200)
  assert.equal(response.body.task_id, task.body.task.task_id)
  assert.equal(response.body.project_id, projectId)
  assert.equal(response.body.title, 'Design the dashboard')
})

test('GET /tasks/:id - rejects invalid ids, unknown tasks, and non-members', async () => {
  const { cookie, projectId } = await setupOwner()
  const task = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody())
  const outsider = await registerUser()
  createdEmails.push(outsider.email)
  const outsiderCookie = await loginCookie(outsider.email, outsider.password)

  const invalid = await request(app)
    .get('/tasks/abc')
    .set('Cookie', outsiderCookie)
  assert.equal(invalid.status, 400)
  assert.equal(invalid.body, 'Invalid Id')

  const unknown = await request(app)
    .get('/tasks/2000000000')
    .set('Cookie', outsiderCookie)
  assert.equal(unknown.status, 404)
  assert.equal(unknown.body, 'Task does not exist')

  const forbidden = await request(app)
    .get(`/tasks/${task.body.task.task_id}`)
    .set('Cookie', outsiderCookie)
  assert.equal(forbidden.status, 403)
  assert.equal(forbidden.body, 'Non members are not allowed')
})

test('PUT /tasks/:id - updates a task as a project member', async () => {
  const { cookie, projectId } = await setupOwner()
  const task = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody({ status: 'Under Work' }))

  const response = await request(app)
    .put(`/tasks/${task.body.task.task_id}`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({
      title: '  Build the dashboard  ',
      priority: 'Critical',
    })

  assert.equal(response.status, 200)
  assert.equal(response.body.msg, 'Task is updated successfully')
  assert.equal(response.body.task.title, 'Build the dashboard')
  assert.equal(response.body.task.status, 'Under Work')
  assert.equal(response.body.task.priority, 'Critical')

  const stored = await pool.query(
    'SELECT title, status, priority FROM tasks WHERE task_id = $1',
    [task.body.task.task_id],
  )
  assert.deepEqual(stored.rows[0], {
    title: 'Build the dashboard',
    status: 'Under Work',
    priority: 'Critical',
  })
})

test('PUT /tasks/:id - clears assignee and due date as a project member', async () => {
  const { cookie, projectId } = await setupOwner()
  const member = await setupMember(projectId, cookie)
  const post = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody({ assignee_id: member.userId, due_date: '2026-12-20' }))

  assert.equal(post.status, 201)

  const response = await request(app)
    .put(`/tasks/${post.body.task.task_id}`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ assignee_id: null, due_date: null })

  assert.equal(response.status, 200)
  assert.equal(response.body.task.assignee_id, null)
  assert.equal(response.body.task.due_date, null)
})

test('PUT /tasks/:id - review workflow: member submits for review, owner approves or rejects', async () => {
  const { cookie, projectId, owner } = await setupOwner()
  const member = await setupMember(projectId, cookie)

  // Owner creates a task assigned to the member.
  const created = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody({ status: 'Under Work', assignee_id: member.userId }))
  assert.equal(created.status, 201)
  const taskId = created.body.task.task_id

  // A non-assignee member cannot submit for review.
  const outsider = await registerUser()
  createdEmails.push(outsider.email)
  await addMember(cookie, projectId, outsider.userId)
  const outsiderCookie = await loginCookie(outsider.email, outsider.password)
  const asOutsider = await request(app)
    .put(`/tasks/${taskId}`)
    .set('Cookie', outsiderCookie)
    .set('Origin', ORIGIN)
    .send({ status: 'Under Review' })
  assert.equal(asOutsider.status, 403)

  // The assignee submits the task for review (To do -> In review).
  const submit = await request(app)
    .put(`/tasks/${taskId}`)
    .set('Cookie', member.cookie)
    .set('Origin', ORIGIN)
    .send({ status: 'Under Review' })
  assert.equal(submit.status, 200)
  assert.equal(submit.body.task.status, 'Under Review')

  // The owner cannot jump straight from Backlog to Done.
  const backlog = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody({ status: 'Under Work' }))
  const backlogId = backlog.body.task.task_id
  const directDone = await request(app)
    .put(`/tasks/${backlogId}`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ status: 'Done' })
  assert.equal(directDone.status, 400)
  assert.equal(directDone.body.error, 'Only tasks in Under Review can be approved or rejected')

  // Owner approves (In review -> Done).
  const approve = await request(app)
    .put(`/tasks/${taskId}`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ status: 'Done' })
  assert.equal(approve.status, 200)
  assert.equal(approve.body.task.status, 'Done')

  // Re-open: create another task, owner rejects (In review -> Backlog) with feedback.
  const second = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody({ status: 'Under Work', assignee_id: member.userId }))
  assert.equal(second.status, 201)
  const secondId = second.body.task.task_id
  await request(app)
    .put(`/tasks/${secondId}`)
    .set('Cookie', member.cookie)
    .set('Origin', ORIGIN)
    .send({ status: 'Under Review' })

  // Rejecting without feedback is rejected.
  const noFeedback = await request(app)
    .put(`/tasks/${secondId}`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ status: 'Under Work' })
  assert.equal(noFeedback.status, 400)
  assert.equal(noFeedback.body.error, 'Review feedback is required when rejecting a task')

  // Rejecting with feedback is allowed.
  const reject = await request(app)
    .put(`/tasks/${secondId}`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ status: 'Under Work', review_feedback: 'Needs more work on the dashboard.' })
  assert.equal(reject.status, 200)
  assert.equal(reject.body.task.status, 'Under Work')
  assert.equal(reject.body.task.review_feedback, 'Needs more work on the dashboard.')
})

test('PUT /tasks/:id - member cannot approve or move past In review', async () => {
  const { cookie, projectId } = await setupOwner()
  const member = await setupMember(projectId, cookie)

  const created = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody({ status: 'Under Review', assignee_id: member.userId }))
  assert.equal(created.status, 201)
  const taskId = created.body.task.task_id

  // A member cannot approve their own reviewed task.
  const asMember = await request(app)
    .put(`/tasks/${taskId}`)
    .set('Cookie', member.cookie)
    .set('Origin', ORIGIN)
    .send({ status: 'Done' })
  assert.equal(asMember.status, 400)
  assert.equal(
    asMember.body.error,
    "Only Under Work tasks can be submitted for review",
  )
})

test('PUT /tasks/:id - validates assignee membership and rejects invalid updates', async () => {
  const { cookie, projectId } = await setupOwner()
  const outsider = await registerUser()
  createdEmails.push(outsider.email)
  const task = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody())

  const badAssignee = await request(app)
    .put(`/tasks/${task.body.task.task_id}`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ assignee_id: outsider.userId })
  assert.equal(badAssignee.status, 400)
  assert.deepEqual(badAssignee.body, { error: 'Assignee must be a project member' })

  const invalidStatus = await request(app)
    .put(`/tasks/${task.body.task.task_id}`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send({ status: 'Archived' })
  assert.equal(invalidStatus.status, 400)
  assert.deepEqual(invalidStatus.body, { error: 'Invalid Task status' })
})

test('PUT /tasks/:id - rejects non-members, unknown tasks, and invalid ids', async () => {
  const { cookie, projectId } = await setupOwner()
  const task = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody())
  const member = await setupMember(projectId, cookie)
  const outsider = await registerUser()
  createdEmails.push(outsider.email)
  const outsiderCookie = await loginCookie(outsider.email, outsider.password)

  const asOutsider = await request(app)
    .put(`/tasks/${task.body.task.task_id}`)
    .set('Cookie', outsiderCookie)
    .set('Origin', ORIGIN)
    .send(taskBody())
  assert.equal(asOutsider.status, 403)
  assert.equal(asOutsider.body, 'Non members are not allowed')

  const unknown = await request(app)
    .put('/tasks/2000000000')
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody())
  assert.equal(unknown.status, 404)
  assert.equal(unknown.body, 'Task does not exist')

  const invalidId = await request(app)
    .put('/tasks/abc')
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody())
  assert.equal(invalidId.status, 400)
  assert.equal(invalidId.body, 'Invalid Id')
})

test('DELETE /tasks/:id - deletes a task as a project member', async () => {
  const { cookie, projectId } = await setupOwner()
  const task = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody())

  const response = await request(app)
    .delete(`/tasks/${task.body.task.task_id}`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)

  assert.equal(response.status, 200)
  assert.equal(response.body, 'successfully deleted')

  const stored = await pool.query('SELECT 1 FROM tasks WHERE task_id = $1', [
    task.body.task.task_id,
  ])
  assert.equal(stored.rowCount, 0)
})

test('DELETE /tasks/:id - rejects non-members, unknown tasks, and invalid ids', async () => {
  const { cookie, projectId } = await setupOwner()
  const task = await request(app)
    .post(`/projects/${projectId}/tasks`)
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
    .send(taskBody())
  const outsider = await registerUser()
  createdEmails.push(outsider.email)
  const outsiderCookie = await loginCookie(outsider.email, outsider.password)

  const asOutsider = await request(app)
    .delete(`/tasks/${task.body.task.task_id}`)
    .set('Cookie', outsiderCookie)
    .set('Origin', ORIGIN)
  assert.equal(asOutsider.status, 403)
  assert.equal(asOutsider.body, 'Non members are not allowed')

  const unknown = await request(app)
    .delete('/tasks/2000000000')
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
  assert.equal(unknown.status, 404)
  assert.equal(unknown.body, 'Task does not exist')

  const invalidId = await request(app)
    .delete('/tasks/abc')
    .set('Cookie', cookie)
    .set('Origin', ORIGIN)
  assert.equal(invalidId.status, 400)
  assert.equal(invalidId.body, 'Invalid Id')
})
