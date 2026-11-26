import { z } from 'zod'

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = new Date(`${value}T00:00:00.000Z`)

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  )
}

export const auditLogQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),

  pageSize: z.coerce.number().int().min(1).max(100).default(20),

  action: z.string().trim().min(1).max(50).optional(),

  targetTable: z.string().trim().min(1).max(50).optional(),

  targetId: z.coerce.number().int().positive().optional(),

  userId: z.coerce.number().int().positive().optional(),

  from: z.string().refine(isValidDate, {
    message: 'Format from harus berupa tanggal valid YYYY-MM-DD',
  }).optional(),

  to: z.string().refine(isValidDate, {
    message: 'Format to harus berupa tanggal valid YYYY-MM-DD',
  }).optional(),
})
.strict()
.refine(
  (data) => {
    if (data.from && data.to) {
      return data.from <= data.to
    }

    return true
  },
  {
    message: 'Tanggal from tidak boleh lebih besar daripada tanggal to',
    path: ['from'],
  },
)

export const auditLogIdParamSchema = z.object({
  id: z.string().regex(/^[1-9]\d*$/, 'ID audit harus berupa bilangan bulat positif'),
})