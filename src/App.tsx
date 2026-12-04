import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { LandingPage } from './pages/LandingPage'
import { DashboardPage } from './pages/DashboardPage'
import { WorkspacePage } from './pages/WorkspacePage'
import { MissionsPage } from './pages/MissionsPage'
import { NetworkPage } from './pages/NetworkPage'
import { CryptoLabPage } from './pages/CryptoLabPage'
import { ForensicsPage } from './pages/ForensicsPage'
import { AchievementsPage } from './pages/AchievementsPage'
import { SettingsPage } from './pages/SettingsPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route element={<AppShell />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/workspace" element={<WorkspacePage />} />
        <Route path="/missions" element={<MissionsPage />} />
        <Route path="/network" element={<NetworkPage />} />
        <Route path="/crypto" element={<CryptoLabPage />} />
        <Route path="/forensics" element={<ForensicsPage />} />
        <Route path="/achievements" element={<AchievementsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
