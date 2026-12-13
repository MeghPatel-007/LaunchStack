const VALID_STATUSES = ['Backlog', 'To do', 'In progress', 'In review', 'Done']
const VALID_PRIORITIES = ['Low', 'Medium', 'High', 'Critical']

// Lifecycle: a task may only move to an adjacent allowed status. Done can be
// reopened to Backlog. Anything else is a deliberate error.
const ALLOWED_TRANSITIONS = {
  Backlog: ['To do'],
  'To do': ['In progress', 'Done'],
  'In progress': ['In review', 'Done'],
  'In review': ['Done'],
  Done: ['Backlog'],
}

export function validateTaskStatus(status) {
  if (typeof status !== 'string' || !VALID_STATUSES.includes(status)) {
    const error = new Error('Invalid Task status')
    error.code = 'TASK_VALIDATION'
    throw error
  }
}

export function validateTaskPriority(priority) {
  if (typeof priority !== 'string' || !VALID_PRIORITIES.includes(priority)) {
    const error = new Error('Invalid Task priority')
    error.code = 'TASK_VALIDATION'
    throw error
  }
}

export function validateTaskTransition(fromStatus, toStatus) {
  if (!VALID_STATUSES.includes(fromStatus) || !VALID_STATUSES.includes(toStatus)) {
    const error = new Error('Invalid Task status')
    error.code = 'TASK_VALIDATION'
    throw error
  }
  const allowed = ALLOWED_TRANSITIONS[fromStatus]
  if (!allowed || !allowed.includes(toStatus)) {
    const error = new Error(
      `Invalid status transition from ${fromStatus} to ${toStatus}`,
    )
    error.code = 'TASK_TRANSITION'
    throw error
  }
}

export function validateTaskDueDate(dueDate) {
  if (dueDate !== undefined && dueDate !== null && dueDate !== '') {
    if (typeof dueDate !== 'string' || isNaN(Date.parse(dueDate))) {
      const error = new Error('Invalid due_date')
      error.code = 'TASK_VALIDATION'
      throw error
    }
  }
}
