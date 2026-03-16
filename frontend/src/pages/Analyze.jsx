import { useState, useEffect } from 'react'
import DashboardLayout from '../components/DashboardLayout'
import { getSOPs, getLogs, analyzeCompliance } from '../services/api'

function Analyze() {
  const [sops, setSops] = useState([])
  const [logs, setLogs] = useState([])
  const [selectedSopId, setSelectedSopId] = useState('')
  const [selectedLogId, setSelectedLogId] = useState('')
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadingData, setLoadingData] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    async function fetchOptions() {
      setLoadingData(true)
      setError(null)
      try {
        const [sopsData, logsData] = await Promise.all([getSOPs(), getLogs()])
        setSops(Array.isArray(sopsData) ? sopsData : [])
        setLogs(Array.isArray(logsData) ? logsData : [])
      } catch (err) {
        setError(err?.detail ?? err?.message ?? 'Failed to load options')
      } finally {
        setLoadingData(false)
      }
    }
    fetchOptions()
  }, [])

  async function handleAnalyze(e) {
    e.preventDefault()
    if (!selectedSopId || !selectedLogId) return
    setLoading(true)
    setError(null)
    setResults(null)
    try {
      const data = await analyzeCompliance(selectedSopId, selectedLogId)
      setResults(data?.analysis_results ?? [])
    } catch (err) {
      setError(err?.detail ?? err?.message ?? 'Analysis failed')
      setResults(null)
    } finally {
      setLoading(false)
    }
  }

  function formatStatus(status) {
    if (status === 'compliant') return 'Compliant'
    if (status === 'potential_gap') return 'Potential gap'
    if (status === 'no_evidence') return 'No evidence'
    return status
  }

  function statusBadgeClass(status) {
    if (status === 'compliant') return 'bg-green-100 text-green-800'
    if (status === 'potential_gap') return 'bg-amber-100 text-amber-800'
    if (status === 'no_evidence') return 'bg-red-100 text-red-800'
    return 'bg-gray-100 text-gray-800'
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <h1 className="text-2xl font-bold text-gray-900">Compliance Analysis</h1>

        <section className="space-y-4">
          <div className="flex flex-wrap gap-6 items-end">
            <div className="min-w-[200px]">
              <label htmlFor="sop-select" className="block text-sm font-medium text-gray-700 mb-1">
                Select SOP
              </label>
              <select
                id="sop-select"
                value={selectedSopId}
                onChange={(e) => setSelectedSopId(e.target.value)}
                disabled={loadingData}
                className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">Choose an SOP…</option>
                {sops.map((sop) => (
                  <option key={sop.sop_id} value={sop.sop_id}>
                    {sop.sop_name ?? sop.sop_id}
                  </option>
                ))}
              </select>
            </div>
            <div className="min-w-[200px]">
              <label htmlFor="log-select" className="block text-sm font-medium text-gray-700 mb-1">
                Select Log File
              </label>
              <select
                id="log-select"
                value={selectedLogId}
                onChange={(e) => setSelectedLogId(e.target.value)}
                disabled={loadingData}
                className="block w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              >
                <option value="">Choose a log file…</option>
                {logs.map((log) => (
                  <option key={log.log_id} value={log.log_id}>
                    {log.file_name ?? log.log_id}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={handleAnalyze}
              disabled={!selectedSopId || !selectedLogId || loading || loadingData}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {loading ? 'Analyzing…' : 'Analyze Compliance'}
            </button>
          </div>
        </section>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
            {error}
          </div>
        )}

        {results !== null && (
          <section className="bg-white shadow rounded-lg p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Results</h2>
            {results.length === 0 ? (
              <p className="text-gray-500">No rules to display for this SOP.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr>
                      <th className="text-left text-xs font-semibold text-gray-600 uppercase tracking-wider py-3 pr-4">
                        Rule
                      </th>
                      <th className="text-left text-xs font-semibold text-gray-600 uppercase tracking-wider py-3 pr-4">
                        Status
                      </th>
                      <th className="text-left text-xs font-semibold text-gray-600 uppercase tracking-wider py-3 pr-4">
                        Evidence Found
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {results.map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-3 pr-4 text-sm text-gray-900">
                          {row.rule || '—'}
                        </td>
                        <td className="py-3 pr-4">
                          <span
                            className={`inline-flex px-2 py-0.5 text-xs font-medium rounded ${statusBadgeClass(row.status)}`}
                          >
                            {formatStatus(row.status)}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-sm text-gray-600">
                          {Array.isArray(row.evidence_found) && row.evidence_found.length > 0
                            ? row.evidence_found.join(' • ')
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </DashboardLayout>
  )
}

export default Analyze
