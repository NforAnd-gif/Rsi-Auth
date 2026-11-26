
import type { Request, Response, NextFunction } from 'express'
import { Op, type WhereOptions } from 'sequelize'

import { AuditLog, User } from '../models'
import AppError from '../errors/AppError'
import type { auditLogQuerySchema } from '../schemas/auditLogSchema'
import type { z } from 'zod'

type AuditLogQuery = z.infer<typeof auditLogQuerySchema>

function parseMetadata(value: string | null): Record<string, unknown> | null {
  if (!value) {
    return null
  }

  try {
    const parsed: unknown = JSON.parse(value)

    if (
      parsed !== null &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed)
    ) {
      return parsed as Record<string, unknown>
    }

    return { value: parsed }
  } catch {
    return { raw: value }
  }
}

function formatAuditLog(log: AuditLog) {
  const record = log.toJSON() as Record<string, unknown>
  const user = record.user as
    | { id: number; name: string; email: string }
    | undefined

  return {
    id: record.id,
    userId: record.user_id,
    userName: user?.name ?? null,
    userEmail: user?.email ?? null,
    action: record.action,
    targetTable: record.target_table,
    targetId: record.target_id,
    metadata: parseMetadata(
      typeof record.metadata === 'string' ? record.metadata : null,
    ),
    createdAt: record.created_at,
  }
}

export async function getAuditLogs(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const query = req.query as unknown as AuditLogQuery

    const {
      page,
      pageSize,
      action,
      targetTable,
      targetId,
      userId,
      from,
      to,
    } = query

    const where: WhereOptions = {}

    if (action) {
      where.action = action
    }

    if (targetTable) {
      where.target_table = targetTable
    }

    if (targetId !== undefined) {
      where.target_id = targetId
    }

    if (userId !== undefined) {
      where.user_id = userId
    }

    if (from || to) {
      const dateCondition: Record<symbol, Date> = {}

      if (from) {
        dateCondition[Op.gte] = new Date(`${from}T00:00:00.000`)
      }

      if (to) {
        const endExclusive = new Date(`${to}T00:00:00.000`)
        endExclusive.setDate(endExclusive.getDate() + 1)
        dateCondition[Op.lt] = endExclusive
      }

      where.created_at = dateCondition
    }

    const offset = (page - 1) * pageSize

    const result = await AuditLog.findAndCountAll({
      where,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email'],
          required: false,
        },
      ],
      order: [
        ['created_at', 'DESC'],
        ['id', 'DESC'],
      ],
      limit: pageSize,
      offset,
      distinct: true,
    })

    const total = result.count
    const totalPages = Math.ceil(total / pageSize)

    res.status(200).json({
      status: 'success',
      data: {
        items: result.rows.map(formatAuditLog),
        pagination: {
          page,
          pageSize,
          total,
          totalPages,
        },
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function getAuditLogById(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const id = Number(req.params.id)

    const log = await AuditLog.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email'],
          required: false,
        },
      ],
    })

    if (!log) {
      throw new AppError('Audit log tidak ditemukan', 404)
    }

    res.status(200).json({
      status: 'success',
      data: formatAuditLog(log),
    })
  } catch (error) {
    next(error)
  }
}
