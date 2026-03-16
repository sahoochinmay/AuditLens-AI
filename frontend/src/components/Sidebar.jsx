import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, FileText, ScrollText, BarChart3 } from 'lucide-react'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/sops', label: 'SOP Documents', icon: FileText },
  { to: '/logs', label: 'Log Files', icon: ScrollText },
  { to: '/analyze', label: 'Analyze', icon: BarChart3 },
]

function Sidebar() {
  const location = useLocation()

  return (
    <aside className="w-64 h-screen flex flex-col bg-slate-900 text-white shadow-xl">
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-xl font-semibold tracking-tight">AuditLens AI</h1>
      </div>
      <nav className="flex flex-col gap-1 p-4">
        {navItems.map(({ to, label, icon: Icon }) => {
          const isActive = location.pathname === to
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 px-4 py-2 rounded-md transition ${
                isActive ? 'bg-slate-800 text-white' : 'hover:bg-slate-800 text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span>{label}</span>
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}

export default Sidebar
