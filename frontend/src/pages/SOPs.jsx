import { useState, useEffect } from 'react'
import DashboardLayout from '../components/DashboardLayout'
import { uploadSOP, getSOPs } from '../services/api'

function SOPs() {
  const [sops, setSops] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedFile, setSelectedFile] = useState(null)

  async function fetchSOPs() {
    setLoading(true)
    setError(null)
    try {
      const data = await getSOPs()
      setSops(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err?.detail ?? err?.message ?? 'Failed to load SOPs')
      setSops([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSOPs()
  }, [])

  async function handleUpload(e) {
    e.preventDefault()
    if (!selectedFile) return
    setUploading(true)
    setError(null)
    try {
      await uploadSOP(selectedFile)
      setSelectedFile(null)
      if (document.getElementById('sop-file-input')) {
        document.getElementById('sop-file-input').value = ''
      }
      await fetchSOPs()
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
      <div className="space-y-8">
        <h1 className="text-2xl font-bold text-gray-900">SOP Documents</h1>

        <section className="bg-white shadow rounded-lg p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Upload SOP</h2>
          <form onSubmit={handleUpload} className="flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[200px]">
              <label htmlFor="sop-file-input" className="block text-sm font-medium text-gray-700 mb-1">
                Choose file
              </label>
              <input
                id="sop-file-input"
                type="file"
                accept=".pdf,.docx,.txt"
                className="block w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <button
              type="submit"
              disabled={!selectedFile || uploading}
              className="px-4 py-2 bg-slate-800 text-white text-sm font-medium rounded-md hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {uploading ? 'Uploading…' : 'Upload'}
            </button>
          </form>
        </section>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
            {error}
          </div>
        )}

        <section>
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Uploaded documents</h2>
          {loading ? (
            <p className="text-gray-500">Loading…</p>
          ) : sops.length === 0 ? (
            <p className="text-gray-500">No SOP documents yet. Upload one above.</p>
          ) : (
            <ul className="space-y-3">
              {sops.map((sop) => (
                <li
                  key={sop.sop_id}
                  className="bg-white shadow-sm rounded-md p-4 mb-3"
                >
                  <div className="font-medium text-gray-900">{sop.sop_name ?? 'Untitled'}</div>
                  <div className="text-sm text-gray-500 mt-1">
                    Uploaded {formatDate(sop.upload_date)}
                    {sop.file_type && (
                      <span className="ml-2">· {sop.file_type}</span>
                    )}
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

export default SOPs
