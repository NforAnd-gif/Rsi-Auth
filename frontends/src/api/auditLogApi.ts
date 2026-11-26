
import { api } from './client'

import type {
  AuditLogFilters,
  AuditLogListResponse,
  AuditLogDetailResponse,
} from '../types/auditLog'

export async function getAuditLogs(
  filters: AuditLogFilters
): Promise<AuditLogListResponse['data']> {
  const response = await api.get<AuditLogListResponse>(
    '/audit-logs',
    {
      params: filters,
    }
  )

  return response.data.data
}

export async function getAuditLogById(
  id: number
): Promise<AuditLogDetailResponse['data']> {
  const response = await api.get<AuditLogDetailResponse>(
    `/audit-logs/${id}`
  )

  return response.data.data
}
