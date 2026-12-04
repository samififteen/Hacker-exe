import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  CheckCircle2,
  CircleDashed,
  Crosshair,
  Database,
  Layers,
  Maximize2,
  Network,
  Plus,
  RotateCcw,
  Server,
  SquareTerminal,
  Terminal as TerminalIcon,
  User,
  Zap,
} from 'lucide-react'
import { useGame } from '../state/game'
import type { ThemeId } from '../lib/types'
import { TerminalSession, type TerminalBridge } from '../sim/terminal'
import { visibleHosts } from '../sim/network'
import { missionViews } from '../sim/missions'
import { levelProgress, rankFor } from '../sim/progression'
import { ACHIEVEMENTS } from '../sim/achievements'
import { TerminalPane } from '../components/TerminalPane'
import { WorkstationWindow, type WinRect, type WinState } from '../components/WorkstationWindow'
import { ACHIEVEMENT_ICONS, NeonButton, Panel, ProgressBar, StatTile } from '../components/ui'

const INITIAL_WINDOWS: WinState[] = [
  {
    id: 'term-1',
    title: 'terminal // session 1',
    subtitle: 'ghost@hacker.exe',
    rect: { x: 0, y: 0, w: 640, h: 400 },
    z: 20,
    minimized: false,
    maximized: false,
  },
  {
    id: 'mission',
    title: 'mission control',
    rect: { x: 652, y: 0, w: 424, h: 288 },
    z: 12,
    minimized: false,
    maximized: false,
  },
  {
    id: 'network',
    title: 'network overview',
    rect: { x: 652, y: 300, w: 424, h: 204 },
    z: 11,
    minimized: false,
    maximized: false,
  },
  {
    id: 'system',
    title: 'system status',
    rect: { x: 0, y: 412, w: 300, h: 248 },
    z: 9,
    minimized: false,
    maximized: false,
  },
  {
    id: 'activity',
    title: 'activity log',
    rect: { x: 312, y: 412, w: 520, h: 248 },
    z: 10,
    minimized: false,
    maximized: false,
  },
  {
    id: 'profile',
    title: 'operator',
    rect: { x: 844, y: 412, w: 232, h: 248 },
    z: 8,
    minimized: false,
    maximized: false,
  },
]

const cloneInitial = () => INITIAL_WINDOWS.map((win) => ({ ...win, rect: { ...win.rect } }))

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== 'undefined' && (window.innerWidth >= 1024 || window.matchMedia('(min-width: 1024px)').matches),
  )
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)')
    const update = () => setIsDesktop(query.matches || window.innerWidth >= 1024)
    update()
    query.addEventListener('change', update)
    window.addEventListener('resize', update)
    return () => {
      query.removeEventListener('change', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return isDesktop
}

export function WorkspacePage() {
  const { state, addFact, addFacts, runCommand, setTheme, openTerminal, updateSettings } = useGame()
  const isDesktop = useIsDesktop()
  const [windows, setWindows] = useState<WinState[]>(cloneInitial)
  const [activeId, setActiveId] = useState<string | null>('term-1')
  const [bounds, setBounds] = useState({ w: 1080, h: 660 })
  const [tick, setTick] = useState(0)
  const canvasRef = useRef<HTMLDivElement>(null)
  const sessions = useRef(new Map<string, TerminalSession>())
  const zRef = useRef(30)

  const bridgeRef = useRef<TerminalBridge>({
    facts: state.facts,
    addFact,
    addFacts,
    runCommand,
    setTheme: (theme: string) => setTheme(theme as ThemeId),
  })
  bridgeRef.current = {
    facts: state.facts,
    addFact,
    addFacts,
    runCommand,
    setTheme: (theme: string) => setTheme(theme as ThemeId),
  }

  const getSession = (id: string) => {
    let session = sessions.current.get(id)
    if (!session) {
      const number = Array.from(sessions.current.keys()).filter((key) => key.startsWith('term-')).length + 1
      session = new TerminalSession(bridgeRef.current, undefined, number)
      sessions.current.set(id, session)
    }
    return session
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const observer = new ResizeObserver(() => {
      setBounds({ w: canvas.clientWidth, h: canvas.clientHeight })
    })
    observer.observe(canvas)
    setBounds({ w: canvas.clientWidth, h: canvas.clientHeight })
    return () => observer.disconnect()
  }, [isDesktop])

  useEffect(() => {
    const timer = window.setInterval(() => setTick((value) => value + 1), 2400)
    return () => window.clearInterval(timer)
  }, [])

  const focusWindow = (id: string) => {
    zRef.current += 1
    const z = zRef.current
    setActiveId(id)
    setWindows((current) =>
      current.map((win) => (win.id === id ? { ...win, z, minimized: false } : win)),
    )
  }

  const moveWindow = (id: string, rect: WinRect) =>
    setWindows((current) => current.map((win) => (win.id === id ? { ...win, rect } : win)))

  const minimizeWindow = (id: string) => {
    setWindows((current) => current.map((win) => (win.id === id ? { ...win, minimized: true } : win)))
    setActiveId(null)
  }

  const maximizeWindow = (id: string) => {
    zRef.current += 1
    const z = zRef.current
    setActiveId(id)
    setWindows((current) =>
      current.map((win) => (win.id === id ? { ...win, maximized: !win.maximized, z, minimized: false } : win)),
    )
  }

  const closeWindow = (id: string) => {
    setWindows((current) => current.filter((win) => win.id !== id))
    sessions.current.delete(id)
  }

  const addTerminal = () => {
    const count = windows.filter((win) => win.id.startsWith('term-')).length + 1
    const id = `term-${Date.now()}`
    const offset = 24 * count
    zRef.current += 1
    setWindows((current) => [
      ...current,
      {
        id,
        title: `terminal // session ${count}`,
        subtitle: 'ghost@hacker.exe',
        rect: {
          x: Math.min(80 + offset, Math.max(0, bounds.w - 480)),
          y: Math.min(60 + offset, Math.max(0, bounds.h - 300)),
          w: 620,
          h: 380,
        },
        z: zRef.current,
        minimized: false,
        maximized: false,
      },
    ])
    setActiveId(id)
    openTerminal()
  }

  const resetLayout = () => {
    setWindows(cloneInitial())
    setActiveId('term-1')
  }

  const minimized = windows.filter((win) => win.minimized)
  const terminalWindows = windows.filter((win) => win.id.startsWith('term-'))

  const renderContent = (win: WinState) => {
    if (win.id.startsWith('term-')) {
      return (
        <TerminalPane
          session={getSession(win.id)}
          bridge={bridgeRef.current}
          theme={state.settings.theme}
          fontSize={state.settings.fontSize}
          sound={state.settings.sound}
          onExit={() => minimizeWindow(win.id)}
        />
      )
    }
    switch (win.id) {
      case 'mission':
        return <MissionWindow />
      case 'network':
        return <NetworkWindow />
      case 'system':
        return <SystemWindow tick={tick} />
      case 'activity':
        return <ActivityWindow />
      case 'profile':
        return <ProfileWindow />
      default:
        return null
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border border-white/10 bg-black/30 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-white/35">
          <SquareTerminal className="h-3.5 w-3.5 text-accent" />
          drag windows · double-click a title bar to maximise · min 1 session
        </div>
        <div className="flex items-center gap-2">
          <NeonButton variant="ghost" onClick={resetLayout} className="px-3 py-1.5">
            <RotateCcw className="h-3 w-3" /> reset layout
          </NeonButton>
          <NeonButton onClick={addTerminal} className="px-3 py-1.5">
            <Plus className="h-3 w-3" /> new terminal
          </NeonButton>
        </div>
      </div>

      {isDesktop ? (
        <>
          <div
            ref={canvasRef}
            className="relative h-[calc(100vh-210px)] min-h-[680px] w-full overflow-hidden border border-white/10 bg-[#04070a]/80 panel-grid"
          >
            {windows.map((win) => (
              <WorkstationWindow
                key={win.id}
                state={win}
                bounds={bounds}
                active={activeId === win.id}
                icon={
                  win.id.startsWith('term')
                    ? TerminalIcon
                    : win.id === 'mission'
                      ? Crosshair
                      : win.id === 'network'
                        ? Network
                        : win.id === 'system'
                          ? Layers
                          : win.id === 'activity'
                            ? Activity
                            : User
                }
                onFocus={focusWindow}
                onMove={moveWindow}
                onMinimize={minimizeWindow}
                onMaximize={maximizeWindow}
                onClose={win.id.startsWith('term') && terminalWindows.length > 1 ? closeWindow : undefined}
              >
                {renderContent(win)}
              </WorkstationWindow>
            ))}
          </div>
          {minimized.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border border-white/10 bg-black/30 px-3 py-2">
              <span className="text-[9px] uppercase tracking-[0.2em] text-white/30">minimised</span>
              {minimized.map((win) => (
                <button
                  key={win.id}
                  onClick={() => focusWindow(win.id)}
                  className="flex items-center gap-1 border border-white/10 px-2 py-1 text-[10px] text-white/50 hover:border-accent/40 hover:text-accent"
                >
                  <Maximize2 className="h-3 w-3" /> {win.title}
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3">
          <div className="h-[430px] border border-white/15 bg-[#050809]">
            <TerminalPane
              session={getSession('term-1')}
              bridge={bridgeRef.current}
              theme={state.settings.theme}
              fontSize={state.settings.fontSize}
              sound={state.settings.sound}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <MissionWindow />
            <ProfileWindow />
            <NetworkWindow />
            <ActivityWindow />
            <div className="sm:col-span-2">
              <SystemWindow tick={tick} />
            </div>
          </div>
          <div className="flex gap-2">
            <NeonButton onClick={addTerminal} className="flex-1 py-2">
              <Plus className="h-3 w-3" /> new session
            </NeonButton>
            <NeonButton variant="ghost" onClick={() => updateSettings({ fontSize: Math.max(11, state.settings.fontSize - 1) })}>
              A-
            </NeonButton>
            <NeonButton variant="ghost" onClick={() => updateSettings({ fontSize: Math.min(20, state.settings.fontSize + 1) })}>
              A+
            </NeonButton>
          </div>
        </div>
      )}
    </div>
  )
}

function MissionWindow() {
  const { state } = useGame()
  const views = missionViews(state.facts, state.missions)
  const active = views.find((view) => !view.completed && view.unlocked)
  if (!active) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <CheckCircle2 className="h-6 w-6 text-accent" />
        <div className="text-xs text-white/60">All protocols complete.</div>
        <Link to="/missions" className="text-[10px] uppercase tracking-wider text-accent">
          mission archive →
        </Link>
      </div>
    )
  }
  return (
    <div className="flex h-full flex-col p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[9px] uppercase tracking-[0.22em] text-accent/70">{active.mission.codename}</div>
          <div className="text-sm font-semibold text-white">{active.mission.title}</div>
        </div>
        <span className="chip shrink-0 border-cyber-cyan/30 text-cyber-cyan">{active.mission.difficulty}</span>
      </div>
      <div className="mt-2">
        <ProgressBar value={active.progress} height="h-1" />
      </div>
      <div className="mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
        {active.mission.objectives.map((objective) => {
          const done = active.done.includes(objective.id)
          return (
            <div key={objective.id} className="flex items-start gap-2 text-[11px] leading-snug">
              {done ? (
                <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
              ) : (
                <CircleDashed className="mt-0.5 h-3 w-3 shrink-0 text-white/25" />
              )}
              <span className={done ? 'text-white/35 line-through' : 'text-white/70'}>{objective.label}</span>
            </div>
          )
        })}
      </div>
      {active.nextObjective?.hint && (
        <div className="mt-1 border border-white/10 bg-black/40 px-2 py-1 font-mono text-[10px] text-cyber-cyan/80">
          $ {active.nextObjective.hint}
        </div>
      )}
      <Link to="/missions" className="mt-1 text-[9px] uppercase tracking-[0.18em] text-accent hover:underline">
        open brief →
      </Link>
    </div>
  )
}

function NetworkWindow() {
  const { state } = useGame()
  const hosts = visibleHosts(state.facts)
  const interesting = ['db-01', 'ghost-relay', 'core-01', 'c2-node']
    .map((id) => hosts.find((host) => host.id === id))
    .filter((host): host is NonNullable<typeof host> => Boolean(host))

  return (
    <div className="flex h-full flex-col p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-[10px] uppercase tracking-[0.18em] text-white/35">
          {hosts.length} discovered / 14 modelled
        </div>
        <Link to="/network" className="text-[9px] uppercase tracking-[0.18em] text-accent hover:underline">
          explorer →
        </Link>
      </div>
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
        {interesting.length === 0 ? (
          <div className="text-[11px] text-white/30">Scan a subnet in the terminal to map hosts.</div>
        ) : (
          interesting.map((host) => (
            <Link
              key={host.id}
              to="/network"
              className="flex items-center gap-2 border border-white/10 bg-black/25 px-2 py-1.5 hover:border-accent/35"
            >
              {host.type === 'database' ? (
                <Database className="h-3 w-3 text-cyber-purple" />
              ) : host.type === 'external' ? (
                <Zap className="h-3 w-3 text-rose-400" />
              ) : (
                <Server className="h-3 w-3 text-accent" />
              )}
              <span className="flex-1 truncate text-[11px] text-white/75">{host.id}</span>
              <span className="font-mono text-[9px] text-cyber-cyan/70">{host.ip}</span>
            </Link>
          ))
        )}
      </div>
      <div className="mt-2 flex items-center gap-2 border-t border-white/5 pt-2 text-[9px] text-white/30">
        <span className="h-1 w-1 animate-pulse bg-accent" /> simulated link active
      </div>
    </div>
  )
}

function SystemWindow({ tick }: { tick: number }) {
  const { state } = useGame()
  const metrics = [
    { label: 'CPU', value: 18 + ((tick * 7) % 24), tone: 'accent' as const },
    { label: 'MEM', value: 34 + ((tick * 3) % 12), tone: 'cyan' as const },
    { label: 'NET', value: 12 + ((tick * 5) % 18), tone: 'purple' as const },
    { label: 'I/O', value: 8 + ((tick * 11) % 15), tone: 'amber' as const },
  ]
  return (
    <div className="h-full overflow-y-auto p-3">
      <div className="mb-2 flex items-center justify-between text-[9px] uppercase tracking-[0.18em] text-white/30">
        <span>sandbox health</span>
        <span className="text-accent">nominal</span>
      </div>
      <div className="space-y-2">
        {metrics.map((metric) => (
          <div key={metric.label}>
            <div className="mb-0.5 flex justify-between text-[9px] text-white/40">
              <span>{metric.label}</span>
              <span>{metric.value}%</span>
            </div>
            <ProgressBar value={metric.value} height="h-1" tone={metric.tone} />
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-1 border-t border-white/5 pt-2 text-[10px] text-white/35">
        <div className="flex justify-between">
          <span>hosts</span>
          <span>{visibleHosts(state.facts).length}/14</span>
        </div>
        <div className="flex justify-between">
          <span>pipelines</span>
          <span className="text-accent">isolated</span>
        </div>
        <div className="flex justify-between">
          <span>egress</span>
          <span className="text-amber-300">blocked</span>
        </div>
      </div>
    </div>
  )
}

function ActivityWindow() {
  const { state } = useGame()
  return (
    <div className="h-full overflow-y-auto p-2.5">
      <ul className="space-y-1.5">
        {state.activity
          .slice()
          .reverse()
          .slice(0, 20)
          .map((entry) => (
            <li key={entry.id} className="flex gap-2 text-[10px] leading-snug">
              <span className="shrink-0 text-white/20">
                {new Date(entry.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
              <span
                className={
                  entry.kind === 'success'
                    ? 'text-accent'
                    : entry.kind === 'warn'
                      ? 'text-amber-300'
                      : entry.kind === 'xp'
                        ? 'text-cyber-cyan'
                        : 'text-white/45'
                }
              >
                {entry.text}
              </span>
            </li>
          ))}
      </ul>
    </div>
  )
}

function ProfileWindow() {
  const { state } = useGame()
  const rank = rankFor(state.player.xp)
  const level = levelProgress(state.player.xp)
  const unlocked = ACHIEVEMENTS.filter((achievement) => state.achievements.includes(achievement.id)).slice(-3)
  return (
    <div className="h-full overflow-y-auto p-3">
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center border border-accent/40 bg-accent/10 text-xs font-bold text-accent">
          GH
        </div>
        <div>
          <div className="text-xs font-semibold text-white/85">{state.player.handle}</div>
          <div className="text-[9px] uppercase tracking-wider text-accent/70">{rank.name}</div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <StatTile label="level" value={level.level} />
        <StatTile label="xp" value={state.player.xp} tone="text-cyber-cyan" />
      </div>
      <div className="mt-2">
        <ProgressBar value={level.pct} height="h-1" />
      </div>
      <div className="mt-2 space-y-1">
        {unlocked.map((achievement) => {
          const Icon = ACHIEVEMENT_ICONS[achievement.icon] ?? Zap
          return (
            <div key={achievement.id} className="flex items-center gap-1.5 text-[10px] text-white/50">
              <Icon className="h-3 w-3 text-accent" /> {achievement.name}
            </div>
          )
        })}
        {unlocked.length === 0 && <div className="text-[10px] text-white/25">No badges yet.</div>}
      </div>
      <Link to="/achievements" className="mt-2 inline-block text-[9px] uppercase tracking-wider text-accent">
        full profile →
      </Link>
    </div>
  )
}

export function WorkspaceStatBar() {
  const { state } = useGame()
  return (
    <div className="grid grid-cols-3 gap-2">
      <StatTile label="sessions" value={state.stats.terminalsOpened} icon={TerminalIcon} />
      <StatTile label="commands" value={state.stats.commandsRun} icon={Zap} tone="text-cyber-cyan" />
      <StatTile label="badges" value={state.achievements.length} icon={Activity} tone="text-cyber-purple" />
    </div>
  )
}
