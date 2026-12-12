import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import Home from './pages/Home.jsx'
import CitizenDashboard from './pages/CitizenDashboard.jsx'
import ApplicationTracking from './pages/ApplicationTracking.jsx'
import AIAssistant from './pages/AIAssistant.jsx'
import ApplyService from './pages/ApplyService.jsx'
import Grievances from './pages/Grievances.jsx'
import Profile from './pages/Profile.jsx'
import OfficerDashboard from './pages/OfficerDashboard.jsx'
import TransparencyDashboard from './pages/TransparencyDashboard.jsx'
import PortalNavigation from './components/PortalNavigation.jsx' // NEW

// NEW: shows the portal navigation above every portal page.
function PortalLayout() {
  return (
    <>
      <PortalNavigation />
      <Outlet />
    </>
  )
}

function App() {
  return (
    <Routes>
      {/* The landing page keeps its own Navbar */}
      <Route path="/" element={<Home />} />

      {/* All three portals share the portal navigation */}
      <Route element={<PortalLayout />}>
        {/* Citizen portal */}
        <Route path="/dashboard" element={<CitizenDashboard />} />
        <Route path="/applications" element={<ApplicationTracking />} />
        <Route path="/apply" element={<ApplyService />} />
        <Route path="/assistant" element={<AIAssistant />} />
        <Route path="/grievances" element={<Grievances />} />
        <Route path="/profile" element={<Profile />} />

        {/* Officer portal (demo, no login) */}
        <Route path="/officer" element={<OfficerDashboard />} />

        {/* Public transparency portal */}
        <Route path="/transparency" element={<TransparencyDashboard />} />
      </Route>

      {/* Unknown URLs go back home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App