import { useState, useEffect } from 'react'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import { ScrollText } from 'lucide-react'
import { uploadLogs, getLogs } from '../services/api'

function Logs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedFile, setSelectedFile] = useState(null)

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

  async function handleUpload(e) {
    e.preventDefault()
    if (!selectedFile) return
    setUploading(true)
    setError(null)
    try {
      await uploadLogs(selectedFile)
      setSelectedFile(null)
      if (document.getElementById('log-file-input')) {
        document.getElementById('log-file-input').value = ''
      }
      await fetchLogs()
    } catch (err) {
      setError(err?.detail ?? err?.message ?? 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  function formatDate(isoString) {
    if (!isoString) return '—'
    try {
      const d = new Date(isoString)
      return d.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return isoString
    }
  }

  return (
    <DashboardLayout>
      <PageHeader
        icon={ScrollText}
        title="Log Files"
        subtitle="Upload CSV or Excel operational logs for compliance analysis."
      />
      <div className="space-y-8">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Upload log file</h2>
          <form onSubmit={handleUpload} className="flex flex-wrap items-end gap-4">
            <div className="min-w-[200px] flex-1">
              <label htmlFor="log-file-input" className="mb-1 block text-sm font-medium text-slate-700">
                Choose file
              </label>
              <input
                id="log-file-input"
                type="file"
                accept=".csv,.xlsx,.txt"
                className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? 'Uploading…' : 'Upload'}
            </button>
          </form>
        </section>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <section>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Uploaded log files</h2>
          {loading ? (
            <p className="text-slate-500">Loading…</p>
          ) : logs.length === 0 ? (
            <p className="text-slate-500">No log files yet. Upload one above.</p>
          ) : (
            <ul className="space-y-3">
              {logs.map((log) => (
                <li
                  key={log.log_id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300"
                >
                  <div className="font-medium text-slate-900">{log.file_name ?? 'Untitled'}</div>
                  <div className="mt-1 text-sm text-slate-500">
                    Uploaded {formatDate(log.upload_date)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </DashboardLayout>
  )
}

export default Logs
