import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Landing from './pages/Landing'
import Dashboard from './pages/Dashboard'
import SOPs from './pages/SOPs'
import SOPDetail from './pages/SOPDetail'
import Logs from './pages/Logs'
import LogDetail from './pages/LogDetail'
import Analyze from './pages/Analyze'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/sops" element={<SOPs />} />
        <Route path="/sops/:sopId" element={<SOPDetail />} />
        <Route path="/logs" element={<Logs />} />
        <Route path="/logs/:logId" element={<LogDetail />} />
        <Route path="/analyze" element={<Analyze />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
