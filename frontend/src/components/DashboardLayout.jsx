import Sidebar from './Sidebar'

function DashboardLayout({ children }) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 bg-gray-50 min-h-screen p-8">
        {children}
      </main>
    </div>
  )
}

export default DashboardLayout
