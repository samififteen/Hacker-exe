import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Crosshair,
  FlaskConical,
  LayoutDashboard,
  Menu,
  ScanSearch,
  Settings,
  Share2,
  SquareTerminal,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
  ZapOff,
} from 'lucide-react'
import { useState } from 'react'
import { useGame } from '../state/game'
import { levelProgress, rankFor } from '../sim/progression'
import { ProgressBar } from './ui'
import { EffectsOverlay, GridBackdrop } from './Effects'

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/workspace', label: 'Terminal', icon: SquareTerminal },
  { to: '/missions', label: 'Missions', icon: Crosshair },
  { to: '/network', label: 'Network', icon: Share2 },
  { to: '/crypto', label: 'Cipher Lab', icon: FlaskConical },
  { to: '/forensics', label: 'Forensics', icon: ScanSearch },
  { to: '/achievements', label: 'Rankings', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'operator dashboard',
  '/workspace': 'workstation',
  '/missions': 'mission control',
  '/network': 'network explorer',
  '/crypto': 'cipher lab',
  '/forensics': 'forensics lab',
  '/achievements': 'achievements & rankings',
  '/settings': 'settings',
}

export function AppShell() {
  const { state, updateSettings } = useGame()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const rank = rankFor(state.player.xp)
  const level = levelProgress(state.player.xp)
  const title = PAGE_TITLES[location.pathname] ?? 'hacker.exe'

  return (
    <div className="relative flex min-h-screen flex-col bg-ink-950 text-white/80">
      <GridBackdrop />
      <div className="relative z-10 flex min-h-screen flex-1">
        <aside className="hidden w-[78px] shrink-0 flex-col border-r border-white/10 bg-black/40 backdrop-blur md:flex">
          <NavLink to="/" className="flex h-16 flex-col items-center justify-center border-b border-white/10" title="Hacker.exe">
            <span className="text-lg font-bold text-accent glow">{'>_'}</span>
            <span className="text-[8px] uppercase tracking-[0.2em] text-white/35">hacker.exe</span>
          </NavLink>
          <nav className="flex flex-1 flex-col gap-1 p-2">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                title={item.label}
                className={({ isActive }) =>
                  `group flex flex-col items-center gap-1 border px-1 py-2 text-[8px] uppercase tracking-[0.12em] transition-colors ${
                    isActive
                      ? 'border-accent/40 bg-accent/10 text-accent'
                      : 'border-transparent text-white/40 hover:border-white/10 hover:text-white/80'
                  }`
                }
              >
                <item.icon className="h-4 w-4" />
                <span className="text-center leading-tight">{item.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-white/10 p-2 text-center">
            <div className="text-[9px] uppercase tracking-wider text-white/30">LVL</div>
            <div className="text-sm font-bold text-accent">{level.level}</div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-white/10 bg-ink-950/90 px-3 backdrop-blur md:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <button
                className="text-white/60 hover:text-accent md:hidden"
                onClick={() => setMobileOpen((value) => !value)}
                aria-label="Toggle navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="truncate text-[10px] uppercase tracking-[0.28em] text-white/35">
                  ghost@hacker.exe // simulation
                </div>
                <h1 className="truncate text-sm uppercase tracking-[0.18em] text-accent glow">{title}</h1>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-4">
              <div className="hidden w-40 flex-col gap-1 sm:flex">
                <div className="flex items-center justify-between text-[9px] uppercase tracking-wider">
                  <span className="text-white/40">{rank.name}</span>
                  <span className="text-accent">{state.player.xp} XP</span>
                </div>
                <ProgressBar value={level.pct} height="h-1" />
              </div>
              <div className="hidden border border-accent/30 px-2 py-1 text-center sm:block">
                <div className="text-[8px] uppercase tracking-wider text-white/35">level</div>
                <div className="text-sm font-bold text-accent">{level.level}</div>
              </div>
              <button
                onClick={() => updateSettings({ sound: !state.settings.sound })}
                className="border border-white/10 p-2 text-white/50 hover:border-accent/40 hover:text-accent"
                aria-label={state.settings.sound ? 'Disable sound' : 'Enable sound'}
                title={state.settings.sound ? 'Sound on' : 'Sound off'}
              >
                {state.settings.sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              <button
                onClick={() => updateSettings({ effects: !state.settings.effects })}
                className="border border-white/10 p-2 text-white/50 hover:border-accent/40 hover:text-accent"
                aria-label={state.settings.effects ? 'Disable visual effects' : 'Enable visual effects'}
                title={state.settings.effects ? 'Effects on' : 'Effects off'}
              >
                {state.settings.effects ? <Zap className="h-4 w-4" /> : <ZapOff className="h-4 w-4" />}
              </button>
            </div>
          </header>

          {mobileOpen && (
            <nav className="grid grid-cols-4 gap-1 border-b border-white/10 bg-black/50 p-2 md:hidden">
              {NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-1 border py-2 text-[8px] uppercase tracking-wider ${
                      isActive ? 'border-accent/40 bg-accent/10 text-accent' : 'border-white/10 text-white/45'
                    }`
                  }
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          )}

          <main className="relative z-10 flex-1 p-3 md:p-5">
            <Outlet />
          </main>

          <footer className="relative z-10 border-t border-white/5 px-4 py-2 text-[9px] uppercase tracking-[0.18em] text-white/20">
            self-contained simulation · no real hosts, no real traffic · v1.0
          </footer>
        </div>
      </div>
      <EffectsOverlay />
    </div>
  )
}
