import { Link } from 'react-router-dom'
import DashboardLayout from '../components/DashboardLayout'
import PageHeader from '../components/PageHeader'
import { LayoutDashboard, FileText, ScrollText, BarChart3, ArrowRight } from 'lucide-react'

const quickLinks = [
  { to: '/sops', label: 'SOP Documents', icon: FileText, description: 'Upload and manage SOPs' },
  { to: '/logs', label: 'Log Files', icon: ScrollText, description: 'Upload operational logs' },
  { to: '/analyze', label: 'Analyze', icon: BarChart3, description: 'Run compliance analysis' },
]

function Dashboard() {
  return (
    <DashboardLayout>
      <PageHeader
        icon={LayoutDashboard}
        title="Dashboard"
        subtitle="Welcome to AuditLens AI. Upload SOPs and logs, then run compliance analysis."
      />
      <div className="space-y-8">
        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {quickLinks.map(({ to, label, icon: Icon, description }) => (
            <Link
              key={to}
              to={to}
              className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-200 hover:shadow-md"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 transition group-hover:bg-emerald-500/20">
                <Icon className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold text-slate-900">{label}</h2>
                <p className="mt-0.5 text-sm text-slate-500">{description}</p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-600" />
            </Link>
          ))}
        </section>
      </div>
    </DashboardLayout>
  )
}

export default Dashboard
