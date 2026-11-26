import { Router } from 'express'

import {
  getAuditLogs,
  getAuditLogById,
} from '../controllers/auditLogController'

import { authenticate } from '../middlewares/authenticate'
import { authorize } from '../middlewares/authorize'
import { validate } from '../middlewares/validate'

import {
  auditLogQuerySchema,
  auditLogIdParamSchema,
} from '../schemas/auditLogSchema'

const router = Router()

router.get(
  '/',
  authenticate,
  authorize('admin'),
  validate(auditLogQuerySchema, 'query'),
  getAuditLogs,
)

router.get(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(auditLogIdParamSchema, 'params'),
  getAuditLogById,
)

export default router
