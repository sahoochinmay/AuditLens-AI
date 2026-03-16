import { useState, useEffect } from 'react'
import { PieChart, Pie, Cell, Tooltip, Legend } from 'recharts'
import { jsPDF } from 'jspdf'
import DashboardLayout from '../components/DashboardLayout'
import { getSOPs, getLogs, analyzeCompliance } from '../services/api'

const COMPLIANCE_CHART_COLORS = {
  compliant: '#22c55e',
  potential_gap: '#eab308',
  no_evidence: '#dc2626',
}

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

  function computeReadinessScore(analysisResults) {
    if (!Array.isArray(analysisResults)) return 100
    let score = 100
    for (const row of analysisResults) {
      if (row.status === 'potential_gap') score -= 8
      else if (row.status === 'no_evidence') score -= 20
    }
    return Math.max(0, score)
  }

  function scoreColorClass(score) {
    if (score > 85) return 'text-green-600'
    if (score >= 60 && score <= 85) return 'text-yellow-600'
    return 'text-red-600'
  }

  function generateCAPA(status, rule) {
    if (status === 'potential_gap') {
      return 'Recommended CAPA: Review this activity and perform corrective action to ensure the SOP requirement is met.'
    }
    if (status === 'no_evidence') {
      return 'Recommended CAPA: Verify documentation and ensure this activity is properly recorded in operational logs.'
    }
    if (status === 'compliant') {
      return 'No action required.'
    }
    return ''
  }

  function getComplianceChartData(analysisResults) {
    if (!Array.isArray(analysisResults)) {
      return [
        { name: 'Compliant', value: 0 },
        { name: 'Potential Gap', value: 0 },
        { name: 'No Evidence', value: 0 },
      ]
    }
    let compliantCount = 0
    let gapCount = 0
    let noEvidenceCount = 0
    for (const row of analysisResults) {
      if (row.status === 'compliant') compliantCount += 1
      else if (row.status === 'potential_gap') gapCount += 1
      else if (row.status === 'no_evidence') noEvidenceCount += 1
    }
    return [
      { name: 'Compliant', value: compliantCount },
      { name: 'Potential Gap', value: gapCount },
      { name: 'No Evidence', value: noEvidenceCount },
    ]
  }

  function handleDownloadReport() {
    if (results === null) return
    const doc = new jsPDF()
    const margin = 20
    const lineHeight = 7
    let y = 20

    doc.setFontSize(18)
    doc.text('AuditLens AI Compliance Report', margin, y)
    y += lineHeight + 4

    doc.setFontSize(11)
    const sopName = sops.find((s) => s.sop_id === selectedSopId)?.sop_name ?? selectedSopId
    const logName = logs.find((l) => l.log_id === selectedLogId)?.file_name ?? selectedLogId
    doc.text(`SOP: ${sopName}`, margin, y)
    y += lineHeight
    doc.text(`Log file: ${logName}`, margin, y)
    y += lineHeight + 4

    const score = computeReadinessScore(results)
    doc.text(`Inspection Readiness Score: ${score} / 100`, margin, y)
    y += lineHeight + 4

    const chartData = getComplianceChartData(results)
    doc.text('Compliance Summary:', margin, y)
    y += lineHeight
    chartData.forEach((item) => {
      doc.text(`  ${item.name}: ${item.value}`, margin, y)
      y += lineHeight
    })
    y += 4

    doc.text('Detailed Results:', margin, y)
    y += lineHeight + 2

    doc.setFontSize(9)
    results.forEach((row, idx) => {
      if (y > 270) {
        doc.addPage()
        y = 20
      }
      doc.text(`Rule: ${(row.rule || '—').substring(0, 80)}${(row.rule || '').length > 80 ? '…' : ''}`, margin, y)
      y += lineHeight
      doc.text(`Status: ${formatStatus(row.status)}`, margin, y)
      y += lineHeight
      const capa = generateCAPA(row.status, row.rule)
      const capaLines = doc.splitTextToSize(capa, 170)
      capaLines.forEach((line) => {
        doc.text(line, margin, y)
        y += lineHeight - 1
      })
      y += 3
    })

    doc.save('audit_report.pdf')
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
          <>
            <section className="bg-white shadow rounded-lg p-6 mb-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-2">Inspection Readiness Score</h2>
              <p className={`text-4xl font-bold ${scoreColorClass(computeReadinessScore(results))}`}>
                {computeReadinessScore(results)} / 100
              </p>
            </section>

            <section className="bg-white shadow rounded-lg p-6 mb-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Compliance Distribution</h2>
              <div className="flex justify-center">
                <PieChart width={360} height={300}>
                  <Pie
                    data={getComplianceChartData(results)}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={100}
                    dataKey="value"
                  >
                    {getComplianceChartData(results).map((entry, index) => {
                      const colorKey = index === 0 ? 'compliant' : index === 1 ? 'potential_gap' : 'no_evidence'
                      return <Cell key={entry.name} fill={COMPLIANCE_CHART_COLORS[colorKey]} />
                    })}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </div>
            </section>

            <div className="mb-6">
              <button
                type="button"
                onClick={handleDownloadReport}
                disabled={results === null}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                Download Audit Report
              </button>
            </div>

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
                      <th className="text-left text-xs font-semibold text-gray-600 uppercase tracking-wider py-3 pr-4">
                        CAPA Recommendation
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
                        <td className="py-3 pr-4 text-sm text-gray-600">
                          {generateCAPA(row.status, row.rule)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  )
}

export default Analyze
