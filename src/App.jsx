import { Routes, Route, Navigate } from 'react-router-dom'
import Shell from './components/Shell'
import { Guard } from './components/Auth'
import Login from './pages/Login'
import Chat from './pages/Chat'
import { Mortgage, Insurance } from './pages/Intake'
import Booking from './pages/Booking'
import CRM from './pages/CRM'
import Automation from './pages/Automation'
import Analytics from './pages/Analytics'

export default function App() {
  return (
    <Routes>
      <Route path="login" element={<Login />} />
      <Route element={<Shell />}>
        <Route index element={<Chat />} />
        <Route path="mortgage" element={<Mortgage />} />
        <Route path="insurance" element={<Insurance />} />
        <Route path="booking" element={<Booking />} />
        <Route path="crm" element={<Guard group="Team"><CRM /></Guard>} />
        <Route path="automation" element={<Guard group="Team"><Automation /></Guard>} />
        <Route path="analytics" element={<Guard group="Team"><Analytics /></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
