import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, FileText, ScrollText, BarChart3, ShieldCheck } from 'lucide-react'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/sops', label: 'SOP Documents', icon: FileText },
  { to: '/logs', label: 'Log Files', icon: ScrollText },
  { to: '/analyze', label: 'Analyze', icon: BarChart3 },
]

function Sidebar() {
  const location = useLocation()

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-slate-800/80 bg-slate-950 text-white">
      <div className="flex items-center gap-2 border-b border-slate-800/80 p-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <span className="text-xl font-semibold tracking-tight">AuditLens AI</span>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-4">
        {navItems.map(({ to, label, icon: Icon }) => {
          const isActive = location.pathname === to
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30'
                  : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}

export default Sidebar
