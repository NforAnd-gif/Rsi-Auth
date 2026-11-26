export interface AuditMetadata {
  role?: string
  ip_address?: string | null
  user_agent?: string | null
  result?: string
  [key: string]: unknown
}

export interface AuditLogItem {
  id: number
  userId: number
  userName: string | null
  userEmail: string | null
  action: string
  targetTable: string
  targetId: number
  metadata: AuditMetadata | null
  createdAt: string
}

export interface AuditPagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface AuditLogListResponse {
  status: 'success'
  data: {
    items: AuditLogItem[]
    pagination: AuditPagination
  }
}

export interface AuditLogDetailResponse {
  status: 'success'
  data: AuditLogItem
}

export interface AuditLogFilters {
  page?: number
  pageSize?: number
  action?: string
  targetTable?: string
  targetId?: number
  userId?: number
  from?: string
  to?: string
}
