import { Transaction } from 'sequelize'
import { AuditLog } from '../models'

interface AuditLogInput {
  user_id: number
  action: string
  target_table: string
  target_id: number
  metadata?: Record<string, unknown> | null
}

export async function writeAuditLog(
  data: AuditLogInput,
  transaction?: Transaction,
): Promise<void> {
  const payload = {
    user_id: data.user_id,
    action: data.action,
    target_table: data.target_table,
    target_id: data.target_id,
    metadata: data.metadata
      ? JSON.stringify(data.metadata)
      : null,
    created_at: new Date(),
  }

  await AuditLog.create(
    payload,
    transaction ? { transaction } : undefined,
  )
}

export async function writeAuditLogBestEffort(
  data: AuditLogInput,
): Promise<void> {
  try {
    await writeAuditLog(data)
  } catch (error) {
    console.error('Gagal menyimpan audit log autentikasi:', error)
  }
}
