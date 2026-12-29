import express from 'express'
import {
  completePhase,
  createPhase,
  deletePhaseById,
  getPhaseById,
  getPhases,
  putPhaseById,
} from '../controllers/projectPhaseController.js'
import {
  requirePhaseMember,
  requirePhaseOwner,
  requireProjectPhaseMember,
  requireProjectPhaseOwner,
} from '../middleware/projectPhasesAuthorization.js'
import {
  validateId,
  validateOptionalStrings,
  validatePositiveInteger,
  validateRequiredStrings,
} from '../middleware/validation.js'

const projectPhaseRouter = express.Router()

projectPhaseRouter.post(
  '/projects/:projectId/phases',
  validateId('projectId'),
  requireProjectPhaseOwner,
  validateRequiredStrings(['name']),
  validatePositiveInteger(['position']),
  validateOptionalStrings(['description']),
  createPhase,
)

projectPhaseRouter.get(
  '/projects/:projectId/phases',
  validateId('projectId'),
  requireProjectPhaseMember,
  getPhases,
)

projectPhaseRouter.get(
  '/phases/:id',
  validateId('id'),
  requirePhaseMember,
  getPhaseById,
)

projectPhaseRouter.put(
  '/phases/:id',
  validateId('id'),
  requirePhaseOwner,
  validateRequiredStrings(['name']),
  validatePositiveInteger(['position']),
  validateOptionalStrings(['description', 'deadline']),
  putPhaseById,
)

projectPhaseRouter.put(
  '/phases/:id/complete',
  validateId('id'),
  requirePhaseOwner,
  completePhase,
)

projectPhaseRouter.delete(
  '/phases/:id',
  validateId('id'),
  requirePhaseOwner,
  deletePhaseById,
)

export default projectPhaseRouter
