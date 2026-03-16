import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import { LayoutDashboard, FileText, ScrollText, BarChart3, ArrowRight, FileUp, ListChecks, ShieldCheck, Sparkles } from 'lucide-react'
import { getSOPs, getLogs } from '../services/api'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return { text: 'Good morning', sub: 'Start the day with a clear view of your compliance.' }
  if (hour < 17) return { text: 'Good afternoon', sub: 'Here’s your compliance overview and quick actions.' }
  return { text: 'Good evening', sub: 'Catch up on SOPs, logs, and run analysis before you wrap up.' }
}

const TIPS = [
  'Run analysis after uploading new logs to keep your readiness score up to date.',
  'Click any SOP in the list to view all AI-extracted rules in one place.',
  'Download the audit report from the Analyze page for a PDF summary.',
]

function getTipOfDay() {
  const day = Math.floor(new Date().getTime() / (1000 * 60 * 60 * 24)) % TIPS.length
  return TIPS[day]
}

const quickLinks = [
  { to: '/sops', label: 'SOP Documents', icon: FileText, description: 'Upload and manage SOPs' },
  { to: '/logs', label: 'Log Files', icon: ScrollText, description: 'Upload operational logs' },
  { to: '/analyze', label: 'Analyze', icon: BarChart3, description: 'Run compliance analysis' },
]

const getStartedSteps = [
  { step: 1, title: 'Upload SOPs', detail: 'Add your Standard Operating Procedure documents (PDF, Word, or text). AI will extract compliance rules.', to: '/sops', icon: FileUp },
  { step: 2, title: 'Upload logs', detail: 'Import operational logs (CSV or Excel). They are indexed for fast search during analysis.', to: '/logs', icon: ScrollText },
  { step: 3, title: 'Run analysis', detail: 'Select an SOP and a log file, then run compliance analysis to get your readiness score and report.', to: '/analyze', icon: ListChecks },
]

function Dashboard() {
  const [sopCount, setSopCount] = useState(null)
  const [logCount, setLogCount] = useState(null)

  useEffect(() => {
    Promise.all([getSOPs(), getLogs()])
      .then(([sops, logs]) => {
        setSopCount(Array.isArray(sops) ? sops.length : 0)
        setLogCount(Array.isArray(logs) ? logs.length : 0)
      })
      .catch(() => {
        setSopCount(0)
        setLogCount(0)
      })
  }, [])

  return (
    <DashboardLayout>
      <PageHeader
        icon={LayoutDashboard}
        title="Dashboard"
        subtitle="Welcome to AuditLens AI. Upload SOPs and logs, then run compliance analysis."
      />
      <div className="space-y-8">
        {/* Greeting + tip */}
        <section className="rounded-xl border border-slate-200 bg-linear-to-br from-slate-50 to-white p-5 shadow-sm">
          <p className="text-lg font-semibold text-slate-900">{getGreeting().text}</p>
          <p className="mt-0.5 text-sm text-slate-600">{getGreeting().sub}</p>
          <div className="mt-4 flex flex-wrap items-start gap-2 rounded-lg bg-emerald-50/80 px-3 py-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
            <p className="text-xs text-emerald-800">
              <span className="font-semibold">Tip:</span> {getTipOfDay()}
            </p>
          </div>
        </section>

        {/* Stats strip */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">SOP documents</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{sopCount ?? '—'}</p>
            <Link to="/sops" className="mt-2 inline-block text-xs font-medium text-emerald-600 hover:text-emerald-700">
              View all →
            </Link>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Log files</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{logCount ?? '—'}</p>
            <Link to="/logs" className="mt-2 inline-block text-xs font-medium text-emerald-600 hover:text-emerald-700">
              View all →
            </Link>
          </div>
        </section>

        {/* Quick actions */}
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-4">Quick actions</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {quickLinks.map(({ to, label, icon: Icon, description }) => (
              <Link
                key={to}
                to={to}
                className="group flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-200 hover:shadow-md"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 transition group-hover:bg-emerald-500/20">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-900">{label}</h3>
                  <p className="mt-0.5 text-sm text-slate-500">{description}</p>
                </div>
                <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600" />
              </Link>
            ))}
          </div>
        </section>

        {/* Get started */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Get started
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Follow these steps to run your first compliance check and get an inspection readiness score.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {getStartedSteps.map(({ step, title, detail, to, icon: Icon }) => (
              <Link
                key={step}
                to={to}
                className="group flex gap-4 rounded-lg border border-slate-100 bg-slate-50/50 p-4 transition hover:border-emerald-200 hover:bg-emerald-50/30"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-emerald-600 shadow-sm ring-1 ring-slate-200">
                  {step}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-slate-900">{title}</h3>
                  <p className="mt-0.5 text-xs text-slate-600">{detail}</p>
                </div>
                <Icon className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:text-emerald-600" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </DashboardLayout>
  )
}

export default Dashboard
