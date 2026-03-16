import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import { ScrollText, ArrowLeft, ListOrdered, AlertCircle } from 'lucide-react'
import { getLogWithEntries } from '../services/api'

function formatLocalDateTime(isoString) {
  if (!isoString) return '—'
  try {
    const d = new Date(isoString)
    return d.toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
      hour12: true,
    })
  } catch {
    return isoString
  }
}

function LogDetail() {
  const { logId } = useParams()
  const [log, setLog] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!logId) return
    setLoading(true)
    setError(null)
    getLogWithEntries(logId)
      .then(setLog)
      .catch((err) => {
        setError(err?.detail ?? err?.message ?? 'Failed to load log')
        setLog(null)
      })
      .finally(() => setLoading(false))
  }, [logId])

  if (loading) {
    return (
      <DashboardLayout>
        <PageHeader icon={ScrollText} title="Log Details" />
        <div className="py-8 text-center text-sm text-slate-500">Loading…</div>
      </DashboardLayout>
    )
  }

  if (error || !log) {
    return (
      <DashboardLayout>
        <PageHeader icon={ScrollText} title="Log Details" />
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error ?? 'Log not found'}
        </div>
        <Link
          to="/logs"
          className="mt-4 inline-flex items-center gap-2 text-sm text-emerald-600 hover:text-emerald-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Log Files
        </Link>
      </DashboardLayout>
    )
  }

  const entries = log.entries ?? []

  return (
    <DashboardLayout>
      <PageHeader
        icon={ScrollText}
        title={log.file_name ?? 'Untitled Log'}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span>Uploaded {formatLocalDateTime(log.upload_date)}</span>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium uppercase text-slate-600">
              {log.file_type ?? '—'}
            </span>
            <span>{entries.length} entr{entries.length !== 1 ? 'ies' : 'y'}</span>
          </span>
        }
      />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/logs"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Log Files
          </Link>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ListOrdered className="h-4 w-4 text-emerald-600" />
              Log entries (parsed from file)
            </h2>
          </div>
          <div className="overflow-x-auto">
            {entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
                <AlertCircle className="h-10 w-10 text-slate-300" />
                <p className="text-sm text-slate-500">No entries available for this log.</p>
              </div>
            ) : (
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      #
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Entry
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {entries.map((entry, idx) => (
                    <tr key={idx} className="transition hover:bg-slate-50/50">
                      <td className="w-12 px-4 py-2.5 text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-2.5 text-slate-700">{entry}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>
      </div>
    </DashboardLayout>
  )
}

export default LogDetail
