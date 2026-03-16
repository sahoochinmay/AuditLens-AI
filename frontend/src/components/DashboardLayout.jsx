import Sidebar from './Sidebar'

function DashboardLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-slate-100">
      <Sidebar />
      <main className="min-h-screen flex-1 bg-slate-100 p-8 text-slate-900">
        {children}
      </main>
    </div>
  )
}

export default DashboardLayout
