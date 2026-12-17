import { Routes, Route, Navigate } from 'react-router-dom'
import Shell from './components/Shell'
import Chat from './pages/Chat'
import { Mortgage, Insurance } from './pages/Intake'
import Booking from './pages/Booking'
import CRM from './pages/CRM'
import Automation from './pages/Automation'
import Analytics from './pages/Analytics'

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Chat />} />
        <Route path="mortgage" element={<Mortgage />} />
        <Route path="insurance" element={<Insurance />} />
        <Route path="booking" element={<Booking />} />
        <Route path="crm" element={<CRM />} />
        <Route path="automation" element={<Automation />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
