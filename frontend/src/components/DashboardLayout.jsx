import Sidebar from './Sidebar'

function DashboardLayout({ children }) {
  return (
    <div className="flex h-screen overflow-hidden bg-slate-100">
      <Sidebar />
      <main className="min-h-0 flex-1 overflow-y-auto bg-slate-100 px-8 pb-8 pt-0 text-slate-900">
        {children}
      </main>
    </div>
  )
}

export default DashboardLayout
