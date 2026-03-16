import { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import { ScrollText, Search, Upload, FileUp, ChevronRight } from 'lucide-react'
import { uploadLogs, getLogs } from '../services/api'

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

function Logs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()

  async function fetchLogs() {
    setLoading(true)
    setError(null)
    try {
      const data = await getLogs()
      setLogs(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err?.detail ?? err?.message ?? 'Failed to load log files')
      setLogs([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()
  }, [])

  const filteredLogs = useMemo(() => {
    if (!searchQuery.trim()) return logs
    const q = searchQuery.trim().toLowerCase()
    return logs.filter(
      (log) =>
        (log.file_name && log.file_name.toLowerCase().includes(q)) ||
        (log.file_type && log.file_type.toLowerCase().includes(q))
    )
  }, [logs, searchQuery])

  async function handleUpload(e) {
    e.preventDefault()
    if (!selectedFile) return
    setUploading(true)
    setError(null)
    try {
      await uploadLogs(selectedFile)
      setSelectedFile(null)
      const input = document.getElementById('log-file-input')
      if (input) input.value = ''
      await fetchLogs()
    } catch (err) {
      setError(err?.detail ?? err?.message ?? 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <DashboardLayout>
      <PageHeader
        icon={ScrollText}
        title="Log Files"
        subtitle="Upload CSV or Excel operational logs. Click a log to view its entries."
      />
      <div className="space-y-6">
        {/* Upload card */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-500">
                Upload new log file
              </label>
              <form onSubmit={handleUpload} className="flex flex-wrap items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-700 transition hover:bg-slate-100">
                  <FileUp className="h-4 w-4" />
                  <span>{selectedFile ? selectedFile.name : 'Choose file'}</span>
                  <input
                    id="log-file-input"
                    type="file"
                    accept=".csv,.xlsx,.txt"
                    className="hidden"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                <button
                  type="submit"
                  disabled={!selectedFile || uploading}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Upload className="h-4 w-4" />
                  {uploading ? 'Uploading…' : 'Upload'}
                </button>
              </form>
            </div>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Search + list */}
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 px-4 py-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                placeholder="Search by name or type…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            {loading ? (
              <div className="px-4 py-8 text-center text-sm text-slate-500">Loading…</div>
            ) : filteredLogs.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-slate-500">
                {searchQuery.trim() ? 'No log files match your search.' : 'No log files yet. Upload one above.'}
              </div>
            ) : (
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      File
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Type
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Uploaded (local)
                    </th>
                    <th className="w-0 px-4 py-3" aria-label="Action" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map((log) => (
                    <tr
                      key={log.log_id}
                      role="button"
                      tabIndex={0}
                      onClick={() => navigate(`/logs/${log.log_id}`)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          navigate(`/logs/${log.log_id}`)
                        }
                      }}
                      className="cursor-pointer transition hover:bg-slate-50/50"
                    >
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {log.file_name ?? 'Untitled'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium uppercase text-slate-600">
                          {log.file_type ?? '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {formatLocalDateTime(log.upload_date)}
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <Link
                          to={`/logs/${log.log_id}`}
                          className="inline-flex items-center gap-1 text-emerald-600 hover:text-emerald-700"
                        >
                          View entries
                          <ChevronRight className="h-4 w-4" />
                        </Link>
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

export default Logs
