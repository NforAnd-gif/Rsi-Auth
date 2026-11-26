import { useEffect, useState } from 'react'
import { X, ClipboardList } from 'lucide-react'

import { getAuditLogById } from '../api/auditLogApi'
import { getApiError } from '../api/client'

import type { AuditLogItem } from '../types/auditLog'

interface AuditDetailModalProps {
  auditId: number
  onClose: () => void
}

function formatDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeStyle: 'medium',
  }).format(date)
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '-'
  }

  if (typeof value === 'string') {
    return value
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }

  return JSON.stringify(value, null, 2)
}

export default function AuditDetailModal({
  auditId,
  onClose,
}: AuditDetailModalProps) {
  const [audit, setAudit] = useState<AuditLogItem | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    setLoading(true)
    setError('')

    getAuditLogById(auditId)
      .then((result) => {
        if (active) {
          setAudit(result)
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(getApiError(requestError))
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [auditId])

  return (
    <div
      className="audit-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <section
        className="audit-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-modal-title"
      >
        <header className="audit-modal-header">
          <div>
            <span className="eyebrow dark">
              <ClipboardList size={14} />
              DETAIL AKTIVITAS
            </span>

            <h2 id="audit-modal-title">
              Audit Log #{auditId}
            </h2>
          </div>

          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Tutup detail audit"
          >
            <X size={17} />
          </button>
        </header>

        {loading ? (
          <div className="state-message">
            <div className="spinner" />
            Memuat detail audit...
          </div>
        ) : error ? (
          <div className="alert alert-error">
            {error}
          </div>
        ) : audit ? (
          <div className="audit-detail-content">
            <div className="audit-detail-grid">
              <div>
                <small>ID Audit</small>
                <b>#{audit.id}</b>
              </div>

              <div>
                <small>Aksi</small>
                <b>{audit.action}</b>
              </div>

              <div>
                <small>Pengguna</small>
                <b>{audit.userName ?? 'Pengguna tidak tersedia'}</b>
                <span>{audit.userEmail ?? '-'}</span>
              </div>

              <div>
                <small>User ID</small>
                <b>{audit.userId}</b>
              </div>

              <div>
                <small>Target</small>
                <b>{audit.targetTable}</b>
                <span>ID: {audit.targetId}</span>
              </div>

              <div>
                <small>Waktu</small>
                <b>{formatDate(audit.createdAt)}</b>
              </div>

              <div>
                <small>Role</small>
                <b>{displayValue(audit.metadata?.role)}</b>
              </div>

              <div>
                <small>Result</small>
                <b>{displayValue(audit.metadata?.result)}</b>
              </div>

              <div>
                <small>IP Address</small>
                <b>{displayValue(audit.metadata?.ip_address)}</b>
              </div>

              <div>
                <small>User Agent</small>
                <b className="audit-user-agent">
                  {displayValue(audit.metadata?.user_agent)}
                </b>
              </div>
            </div>

            <div className="audit-json-section">
              <h3>Metadata lengkap</h3>

              <pre>
                {JSON.stringify(
                  audit.metadata ?? {},
                  null,
                  2
                )}
              </pre>
            </div>
          </div>
        ) : (
          <div className="empty-state">
            <h3>Data audit tidak ditemukan</h3>
          </div>
        )}

        <footer className="audit-modal-footer">
          <button
            type="button"
            className="button button-ghost"
            onClick={onClose}
          >
            Tutup
          </button>
        </footer>
      </section>
    </div>
  )
}
