import express from 'express'
import {
  createTask,
  deleteTaskById,
  getTaskById,
  getTasks,
  putTaskById,
} from '../controllers/taskController.js'
import {
  requireTaskMember,
  requireTaskProjectMember,
} from '../middleware/taskAuthorization.js'
import {
  validateId,
  validateOptionalStrings,
  validateRequiredStrings,
} from '../middleware/validation.js'

const taskRouter = express.Router()

taskRouter.post(
  '/projects/:projectId/tasks',
  validateId('projectId'),
  requireTaskProjectMember,
  validateRequiredStrings(['title']),
  validateOptionalStrings(['status', 'priority']),
  createTask,
)

taskRouter.get(
  '/projects/:projectId/tasks',
  validateId('projectId'),
  requireTaskProjectMember,
  getTasks,
)

taskRouter.get(
  '/tasks/:id',
  validateId('id'),
  requireTaskMember,
  getTaskById,
)

taskRouter.put(
  '/tasks/:id',
  validateId('id'),
  requireTaskMember,
  validateOptionalStrings(['title', 'status', 'priority']),
  putTaskById,
)

taskRouter.delete(
  '/tasks/:id',
  validateId('id'),
  requireTaskMember,
  deleteTaskById,
)

export default taskRouter
