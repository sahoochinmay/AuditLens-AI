import { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import { FileText, ArrowLeft, ListChecks, AlertCircle, Calendar } from 'lucide-react'
import { getSOPWithRules } from '../services/api'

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

function SOPDetail() {
  const { sopId } = useParams()
  const [sop, setSop] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!sopId) return
    setLoading(true)
    setError(null)
    getSOPWithRules(sopId)
      .then(setSop)
      .catch((err) => {
        setError(err?.detail ?? err?.message ?? 'Failed to load SOP')
        setSop(null)
      })
      .finally(() => setLoading(false))
  }, [sopId])

  if (loading) {
    return (
      <DashboardLayout>
        <PageHeader icon={FileText} title="SOP Details" />
        <div className="py-8 text-center text-sm text-slate-500">Loading…</div>
      </DashboardLayout>
    )
  }

  if (error || !sop) {
    return (
      <DashboardLayout>
        <PageHeader icon={FileText} title="SOP Details" />
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error ?? 'SOP not found'}
        </div>
        <Link
          to="/sops"
          className="mt-4 inline-flex items-center gap-2 text-sm text-emerald-600 hover:text-emerald-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to SOP Documents
        </Link>
      </DashboardLayout>
    )
  }

  const rules = sop.rules ?? []

  return (
    <DashboardLayout>
      <PageHeader
        icon={FileText}
        title={sop.sop_name ?? 'Untitled SOP'}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Uploaded {formatLocalDateTime(sop.upload_date)}
            </span>
            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium uppercase text-slate-600">
              {sop.file_type ?? '—'}
            </span>
            <span>{rules.length} rule{rules.length !== 1 ? 's' : ''} extracted</span>
          </span>
        }
      />
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/sops"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to SOP Documents
          </Link>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-4 py-3">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <ListChecks className="h-4 w-4 text-emerald-600" />
              Extracted compliance rules
            </h2>
          </div>
          <div className="overflow-x-auto">
            {rules.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
                <AlertCircle className="h-10 w-10 text-slate-300" />
                <p className="text-sm text-slate-500">No rules were extracted from this document.</p>
              </div>
            ) : (
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Activity
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Frequency
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Threshold
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Responsible role
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Severity
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rules.map((rule) => (
                    <tr key={rule.rule_id} className="transition hover:bg-slate-50/50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {rule.activity || '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{rule.frequency || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{rule.threshold || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">
                        {rule.responsible_role || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            rule.severity
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {rule.severity || '—'}
                        </span>
                      </td>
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

export default SOPDetail
