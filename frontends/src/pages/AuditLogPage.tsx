import {
  useCallback,
  useEffect,
  useState,
} from 'react'

import {
  ClipboardList,
  Eye,
  Filter,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'

import {
  getAuditLogs,
} from '../api/auditLogApi'

import {
  getApiError,
} from '../api/client'

import type {
  AuditLogItem,
  AuditLogFilters,
  AuditPagination,
} from '../types/auditLog'

import Loading from '../components/Loading'
import Alert from '../components/Alert'
import AuditDetailModal from '../components/AuditDetailModal'

const initialPagination: AuditPagination = {
  page: 1,
  pageSize: 20,
  total: 0,
  totalPages: 0,
}

function formatDate(value: string): string {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

export default function AuditLogPage() {
  const [items, setItems] = useState<AuditLogItem[]>([])
  const [pagination, setPagination] =
    useState<AuditPagination>(initialPagination)

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const [actionInput, setActionInput] = useState('')
  const [targetTableInput, setTargetTableInput] = useState('')
  const [targetIdInput, setTargetIdInput] = useState('')
  const [userIdInput, setUserIdInput] = useState('')
  const [fromInput, setFromInput] = useState('')
  const [toInput, setToInput] = useState('')

  const [filters, setFilters] = useState<AuditLogFilters>({})

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const result = await getAuditLogs({
        page,
        pageSize,
        ...filters,
      })

      setItems(result.items)
      setPagination(result.pagination)
    } catch (requestError) {
      setError(getApiError(requestError))
      setItems([])
      setPagination(initialPagination)
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, filters])

  useEffect(() => {
    void load()
  }, [load])

  const applyFilters = (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault()

    const nextFilters: AuditLogFilters = {}

    if (actionInput.trim()) {
      nextFilters.action = actionInput.trim()
    }

    if (targetTableInput.trim()) {
      nextFilters.targetTable = targetTableInput.trim()
    }

    if (targetIdInput.trim()) {
      nextFilters.targetId = Number(targetIdInput)
    }

    if (userIdInput.trim()) {
      nextFilters.userId = Number(userIdInput)
    }

    if (fromInput) {
      nextFilters.from = fromInput
    }

    if (toInput) {
      nextFilters.to = toInput
    }

    setPage(1)
    setFilters(nextFilters)
  }

  const resetFilters = () => {
    setActionInput('')
    setTargetTableInput('')
    setTargetIdInput('')
    setUserIdInput('')
    setFromInput('')
    setToInput('')
    setFilters({})
    setPage(1)
  }

  const changePageSize = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    setPageSize(Number(event.target.value))
    setPage(1)
  }

  return (
    <main className="container page-content audit-page">
      <div className="dashboard-topline">
        <div>
          <div className="eyebrow dark">
            <ClipboardList size={14} />
            ADMINISTRATION
          </div>

          <h1>Audit Log</h1>

          <p className="muted">
            Pantau aktivitas pengguna dan perubahan data
            yang tercatat pada sistem Review Kantin.
          </p>
        </div>

        <span className="role-pill">
          <ClipboardList size={15} />
          Append-only records
        </span>
      </div>

      <section className="audit-summary">
        <div className="audit-summary-icon">
          <ClipboardList size={21} />
        </div>

        <div>
          <small>Total catatan sesuai filter</small>
          <b>{pagination.total.toLocaleString('id-ID')}</b>
        </div>

        <div className="audit-summary-note">
          Data diambil langsung dari database melalui API.
        </div>
      </section>

      <section className="management-panel audit-panel">
        <div className="management-heading">
          <div>
            <h2>Riwayat aktivitas</h2>
            <p className="muted">
              Gunakan filter untuk menemukan catatan tertentu.
            </p>
          </div>

          <button
            type="button"
            className="button button-ghost"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Muat ulang
          </button>
        </div>

        <form
          className="audit-filters"
          onSubmit={applyFilters}
        >
          <div className="audit-filter-field">
            <label htmlFor="audit-action">Action</label>
            <input
              id="audit-action"
              value={actionInput}
              onChange={(event) => setActionInput(event.target.value)}
              placeholder="Contoh: LOGIN"
              maxLength={50}
            />
          </div>

          <div className="audit-filter-field">
            <label htmlFor="audit-target-table">Target Table</label>
            <input
              id="audit-target-table"
              value={targetTableInput}
              onChange={(event) => setTargetTableInput(event.target.value)}
              placeholder="Contoh: USERS"
              maxLength={50}
            />
          </div>

          <div className="audit-filter-field">
            <label htmlFor="audit-target-id">Target ID</label>
            <input
              id="audit-target-id"
              type="number"
              min="1"
              step="1"
              value={targetIdInput}
              onChange={(event) => setTargetIdInput(event.target.value)}
              placeholder="ID target"
            />
          </div>

          <div className="audit-filter-field">
            <label htmlFor="audit-user-id">User ID</label>
            <input
              id="audit-user-id"
              type="number"
              min="1"
              step="1"
              value={userIdInput}
              onChange={(event) => setUserIdInput(event.target.value)}
              placeholder="ID pengguna"
            />
          </div>

          <div className="audit-filter-field">
            <label htmlFor="audit-from">Dari tanggal</label>
            <input
              id="audit-from"
              type="date"
              value={fromInput}
              onChange={(event) => setFromInput(event.target.value)}
            />
          </div>

          <div className="audit-filter-field">
            <label htmlFor="audit-to">Sampai tanggal</label>
            <input
              id="audit-to"
              type="date"
              value={toInput}
              onChange={(event) => setToInput(event.target.value)}
            />
          </div>

          <div className="audit-filter-actions">
            <button
              type="submit"
              className="button button-primary"
            >
              <Search size={15} />
              Terapkan filter
            </button>

            <button
              type="button"
              className="button button-ghost"
              onClick={resetFilters}
            >
              <Filter size={15} />
              Reset
            </button>
          </div>
        </form>

        {error && (
          <div className="audit-error">
            <Alert type="error">{error}</Alert>
          </div>
        )}

        {loading ? (
          <Loading label="Memuat catatan audit..." />
        ) : (
          <>
            <div className="table-tools audit-table-tools">
              <span className="muted">
                Menampilkan {items.length} dari{' '}
                {pagination.total.toLocaleString('id-ID')} catatan
              </span>

              <label className="audit-page-size">
                Baris per halaman
                <select
                  value={pageSize}
                  onChange={changePageSize}
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </label>
            </div>

            {items.length === 0 ? (
              <div className="empty-state audit-empty">
                <ClipboardList size={25} />
                <h3>Tidak ada catatan audit</h3>
                <p>
                  Belum ada aktivitas yang sesuai dengan filter.
                </p>
              </div>
            ) : (
              <div className="table-wrap">
                <table className="audit-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Pengguna</th>
                      <th>Action</th>
                      <th>Target</th>
                      <th>Waktu</th>
                      <th>Detail</th>
                    </tr>
                  </thead>

                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td>#{item.id}</td>

                        <td>
                          <b>{item.userName ?? 'Tidak tersedia'}</b>
                          <small>{item.userEmail ?? '-'}</small>
                        </td>

                        <td>
                          <span className="audit-action">
                            {item.action}
                          </span>
                        </td>

                        <td>
                          <b>{item.targetTable}</b>
                          <small>ID: {item.targetId}</small>
                        </td>

                        <td>{formatDate(item.createdAt)}</td>

                        <td>
                          <button
                            type="button"
                            className="icon-button"
                            aria-label={`Lihat audit ${item.id}`}
                            title="Lihat detail"
                            onClick={() => setSelectedId(item.id)}
                          >
                            <Eye size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="audit-pagination">
              <span>
                Halaman {page} dari{' '}
                {Math.max(pagination.totalPages, 1)}
              </span>

              <div>
                <button
                  type="button"
                  className="button button-ghost button-small"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => current - 1)}
                >
                  <ChevronLeft size={15} />
                  Sebelumnya
                </button>

                <button
                  type="button"
                  className="button button-ghost button-small"
                  disabled={
                    pagination.totalPages === 0 ||
                    page >= pagination.totalPages ||
                    loading
                  }
                  onClick={() => setPage((current) => current + 1)}
                >
                  Berikutnya
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {selectedId !== null && (
        <AuditDetailModal
          auditId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </main>
  )
}
