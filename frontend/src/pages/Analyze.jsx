import { useState, useEffect } from 'react'
import { PieChart, Pie, Cell, Tooltip, Legend } from 'recharts'
import { jsPDF } from 'jspdf'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import { BarChart3 } from 'lucide-react'
import { getSOPs, getLogs, analyzeCompliance } from '../services/api'

const COMPLIANCE_CHART_COLORS = {
  compliant: '#10b981',
  potential_gap: '#eab308',
  no_evidence: '#ef4444',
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
    if (status === 'compliant') return 'bg-emerald-100 text-emerald-800'
    if (status === 'potential_gap') return 'bg-amber-100 text-amber-800'
    if (status === 'no_evidence') return 'bg-red-100 text-red-800'
    return 'bg-slate-100 text-slate-700'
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
    if (score > 85) return 'text-emerald-600'
    if (score >= 60 && score <= 85) return 'text-amber-600'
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

  const chartData = results !== null ? getComplianceChartData(results) : []

  return (
    <DashboardLayout>
      <PageHeader
        icon={BarChart3}
        title="Compliance Analysis"
        subtitle="Select an SOP and log file, then run analysis to get your readiness score."
      />
      <div className="space-y-8">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-end gap-6">
            <div className="min-w-[200px]">
              <label htmlFor="sop-select" className="mb-1 block text-sm font-medium text-slate-700">
                Select SOP
              </label>
              <select
                id="sop-select"
                value={selectedSopId}
                onChange={(e) => setSelectedSopId(e.target.value)}
                disabled={loadingData}
                className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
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
              <label htmlFor="log-select" className="mb-1 block text-sm font-medium text-slate-700">
                Select Log File
              </label>
              <select
                id="log-select"
                value={selectedLogId}
                onChange={(e) => setSelectedLogId(e.target.value)}
                disabled={loadingData}
                className="block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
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
              className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Analyzing…' : 'Analyze Compliance'}
            </button>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {results !== null && (
          <>
            {/* Row 1: Score donut + Compliance pie */}
            <div className="grid gap-6 sm:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">
                  Inspection Readiness Score
                </h2>
                <div className="relative flex justify-center">
                  <PieChart width={280} height={220}>
                    <Pie
                      data={[
                        { name: 'Score', value: computeReadinessScore(results) },
                        { name: 'Remaining', value: Math.max(0, 100 - computeReadinessScore(results)) },
                      ]}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={85}
                      paddingAngle={0}
                      dataKey="value"
                      startAngle={270}
                      endAngle={-90}
                    >
                      <Cell fill={computeReadinessScore(results) > 85 ? '#10b981' : computeReadinessScore(results) >= 60 ? '#eab308' : '#ef4444'} />
                      <Cell fill="#e2e8f0" />
                    </Pie>
                  </PieChart>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                    <span className={`text-3xl font-bold sm:text-4xl ${scoreColorClass(computeReadinessScore(results))}`}>
                      {computeReadinessScore(results)}
                    </span>
                    <span className="text-xs font-medium text-slate-500">out of 100</span>
                    <span className="mt-1 text-xs text-slate-500 max-w-[140px] text-center">
                      {computeReadinessScore(results) >= 85 && 'Ready for inspection'}
                      {computeReadinessScore(results) >= 60 && computeReadinessScore(results) < 85 && 'Review gaps'}
                      {computeReadinessScore(results) < 60 && 'Address gaps'}
                    </span>
                  </div>
                </div>
              </section>
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">
                  Compliance Distribution
                </h2>
                <div className="flex justify-center">
                  <PieChart width={280} height={220}>
                    <Pie
                      data={chartData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      outerRadius={80}
                      dataKey="value"
                    >
                      {chartData.map((entry, index) => {
                        const colorKey = index === 0 ? 'compliant' : index === 1 ? 'potential_gap' : 'no_evidence'
                        return <Cell key={entry.name} fill={COMPLIANCE_CHART_COLORS[colorKey]} />
                      })}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'white',
                        border: '1px solid rgb(226, 232, 240)',
                        borderRadius: '12px',
                        color: 'rgb(15, 23, 42)',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      }}
                      labelStyle={{ color: 'rgb(15, 23, 42)' }}
                    />
                    <Legend wrapperStyle={{ color: 'rgb(71, 85, 105)' }} />
                  </PieChart>
                </div>
              </section>
            </div>

            {/* Row 2: Compliant, No Evidence, Potential Gap cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <section className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Compliant
                </p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  {chartData[0]?.value ?? 0}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">rules with evidence</p>
              </section>
              <section className="rounded-xl border border-red-200 bg-red-50/50 p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-red-700">
                  No Evidence
                </p>
                <p className="mt-1 text-2xl font-bold text-red-700">
                  {chartData[2]?.value ?? 0}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">rules with no evidence</p>
              </section>
              <section className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                  Potential Gap
                </p>
                <p className="mt-1 text-2xl font-bold text-amber-700">
                  {chartData[1]?.value ?? 0}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">rules need review</p>
              </section>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleDownloadReport}
                disabled={results === null}
                className="rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Download Audit Report
              </button>
            </div>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Results</h2>
              {results.length === 0 ? (
                <p className="text-slate-500">No rules to display for this SOP.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200">
                    <thead>
                      <tr>
                        <th className="py-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                          Rule
                        </th>
                        <th className="py-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                          Status
                        </th>
                        <th className="py-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                          Evidence Found
                        </th>
                        <th className="py-3 pr-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">
                          CAPA Recommendation
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {results.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-3 pr-4 text-sm text-slate-700">
                            {row.rule || '—'}
                          </td>
                          <td className="py-3 pr-4">
                            <span
                              className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-medium ${statusBadgeClass(row.status)}`}
                            >
                              {formatStatus(row.status)}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-sm text-slate-600">
                            {Array.isArray(row.evidence_found) && row.evidence_found.length > 0
                              ? row.evidence_found.join(' • ')
                              : '—'}
                          </td>
                          <td className="py-3 pr-4 text-sm text-slate-600">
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
