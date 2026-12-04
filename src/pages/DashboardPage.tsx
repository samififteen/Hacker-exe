import { Link } from 'react-router-dom'
import {
  Activity,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  Crosshair,
  Cpu,
  FlaskConical,
  Lock,
  Terminal,
  Trophy,
  Zap,
} from 'lucide-react'
import { useGame } from '../state/game'
import { missionViews } from '../sim/missions'
import { RANKS, levelProgress, nextRank, rankFor, rankProgress } from '../sim/progression'
import { ACHIEVEMENTS } from '../sim/achievements'
import { leaderboard, playerPosition } from '../sim/leaderboard'
import { Panel, ProgressBar, StatTile, ACHIEVEMENT_ICONS } from '../components/ui'
import { Sparkline } from '../components/Sparkline'

const KIND_STYLES: Record<string, string> = {
  info: 'text-white/45',
  success: 'text-accent',
  warn: 'text-amber-300',
  xp: 'text-cyber-cyan',
}

export function DashboardPage() {
  const { state } = useGame()
  const views = missionViews(state.facts, state.missions)
  const rank = rankFor(state.player.xp)
  const next = nextRank(state.player.xp)
  const level = levelProgress(state.player.xp)
  const rankPct = rankProgress(state.player.xp).pct
  const completed = views.filter((view) => view.completed).length
  const active = views.find((view) => !view.completed && view.unlocked)
  const nextObjective = active?.nextObjective
  const position = playerPosition(state)
  const unlocked = ACHIEVEMENTS.filter((achievement) => state.achievements.includes(achievement.id))

  const commandTrend = state.activity.slice(-14).map((entry, index) => index + (entry.kind === 'success' ? 3 : 1))
  const trend = commandTrend.length > 1 ? commandTrend : [1, 2, 2, 4, 3, 5, 4, 6, 5, 7]

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <Panel
          title="operator profile"
          icon={Cpu}
          right={<span className="chip border-accent/30 text-accent">{rank.name}</span>}
          bodyClass="p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <div className="text-[10px] uppercase tracking-[0.24em] text-white/35">handle</div>
              <div className="mt-1 text-3xl font-bold text-white">
                {state.player.handle}
                <span className="ml-1 animate-blink text-accent">_</span>
              </div>
              <div className="mt-2 max-w-sm text-xs italic text-white/40">“{rank.tagline}”</div>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="border border-white/10 bg-black/30 px-3 py-2">
                <div className="text-[9px] uppercase tracking-wider text-white/35">level</div>
                <div className="text-xl font-bold text-accent">{level.level}</div>
              </div>
              <div className="border border-white/10 bg-black/30 px-3 py-2">
                <div className="text-[9px] uppercase tracking-wider text-white/35">xp</div>
                <div className="text-xl font-bold text-cyber-cyan">{state.player.xp}</div>
              </div>
              <div className="border border-white/10 bg-black/30 px-3 py-2">
                <div className="text-[9px] uppercase tracking-wider text-white/35">rank</div>
                <div className="text-xl font-bold text-cyber-purple">{position}</div>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-3">
            <div>
              <div className="mb-1 flex justify-between text-[10px] uppercase tracking-wider text-white/35">
                <span>level {level.level} progress</span>
                <span>
                  {level.intoLevel} / {level.needed} XP
                </span>
              </div>
              <ProgressBar value={level.pct} />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-[10px] uppercase tracking-wider text-white/35">
                <span>rank progress</span>
                <span>{next ? `${next.minXp - state.player.xp} XP to ${next.name}` : 'apex reached'}</span>
              </div>
              <ProgressBar value={rankPct} tone="cyan" />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {RANKS.map((entry) => (
              <span
                key={entry.name}
                className={`chip ${
                  state.player.xp >= entry.minXp
                    ? 'border-accent/40 text-accent'
                    : 'border-white/10 text-white/25'
                }`}
              >
                {entry.name}
              </span>
            ))}
          </div>
        </Panel>

        <Panel
          title={active ? 'next objective' : 'campaign'}
          icon={Crosshair}
          right={<span className="text-[10px] text-white/35">{completed}/5 complete</span>}
          bodyClass="p-5"
        >
          {active ? (
            <>
              <div className="text-[10px] uppercase tracking-[0.22em] text-white/35">
                {active.mission.codename} · mission {active.mission.order}
              </div>
              <h2 className="mt-1 text-xl font-semibold text-white">{active.mission.title}</h2>
              <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-white/45">{active.mission.brief}</p>
              <div className="mt-4 border border-accent/20 bg-accent/[0.04] p-3">
                <div className="text-[9px] uppercase tracking-[0.2em] text-accent/70">current objective</div>
                <div className="mt-1 text-sm text-white/85">{nextObjective?.label ?? 'Ready for report'}</div>
                {nextObjective?.hint && (
                  <code className="mt-2 block text-[10px] text-cyber-cyan/80">$ {nextObjective.hint}</code>
                )}
              </div>
              <div className="mt-4">
                <ProgressBar value={active.progress} />
                <div className="mt-1 flex justify-between text-[10px] text-white/30">
                  <span>{active.done.length} objectives done</span>
                  <span>{active.objectivesLeft} remaining</span>
                </div>
              </div>
              <Link
                to="/missions"
                className="mt-4 inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.18em] text-accent hover:underline"
              >
                open mission control <ChevronRight className="h-3 w-3" />
              </Link>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 className="h-8 w-8 text-accent" />
              <div className="mt-3 text-sm text-white/80">All protocols complete.</div>
              <div className="mt-1 text-xs text-white/35">Practise ciphers or replay the labs for XP.</div>
              <Link to="/crypto" className="mt-3 text-[10px] uppercase tracking-[0.18em] text-accent">
                cipher lab →
              </Link>
            </div>
          )}
        </Panel>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatTile label="commands" value={state.stats.commandsRun} icon={Terminal} hint="simulated only" />
        <StatTile
          label="missions"
          value={`${completed}/5`}
          icon={Crosshair}
          hint="protocols closed"
          tone="text-cyber-cyan"
        />
        <StatTile
          label="puzzles"
          value={state.stats.puzzlesSolved}
          icon={FlaskConical}
          hint="ciphers decoded"
          tone="text-cyber-purple"
        />
        <StatTile
          label="achievements"
          value={`${unlocked.length}/${ACHIEVEMENTS.length}`}
          icon={Trophy}
          hint="badges collected"
          tone="text-cyber-amber"
        />
        <StatTile label="leaderboard" value={`#${position}`} icon={Zap} hint="fictional rivals" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <Panel
          title="mission progress"
          icon={Crosshair}
          right={<Link to="/missions" className="text-accent hover:underline">all missions</Link>}
          bodyClass="divide-y divide-white/5"
        >
          {views.map((view) => (
            <div key={view.mission.id} className="flex items-center gap-3 px-4 py-3">
              <div className="w-8 shrink-0 text-center">
                {view.completed ? (
                  <CheckCircle2 className="mx-auto h-4 w-4 text-accent" />
                ) : view.unlocked ? (
                  <CircleDashed className="mx-auto h-4 w-4 text-cyber-cyan" />
                ) : (
                  <Lock className="mx-auto h-3.5 w-3.5 text-white/20" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className={`truncate text-xs ${view.unlocked ? 'text-white/85' : 'text-white/35'}`}>
                    {view.mission.title}
                  </span>
                  <span className="shrink-0 text-[9px] uppercase tracking-wider text-white/30">
                    {view.mission.difficulty}
                  </span>
                </div>
                <div className="mt-1.5">
                  <ProgressBar value={view.progress} height="h-1" tone={view.completed ? 'accent' : 'cyan'} />
                </div>
              </div>
              <div className="w-8 shrink-0 text-right text-[10px] text-white/35">{Math.round(view.progress)}%</div>
            </div>
          ))}
        </Panel>

        <div className="space-y-4">
          <Panel
            title="activity log"
            icon={Activity}
            right={<span className="text-[10px] text-white/30">{state.activity.length} events</span>}
            bodyClass="max-h-[240px] overflow-y-auto p-3"
          >
            <ul className="space-y-2">
              {state.activity
                .slice()
                .reverse()
                .slice(0, 12)
                .map((entry) => (
                  <li key={entry.id} className="flex gap-2 text-[11px] leading-relaxed">
                    <span className="shrink-0 text-white/20">
                      {new Date(entry.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <span className={KIND_STYLES[entry.kind]}>{entry.text}</span>
                  </li>
                ))}
            </ul>
          </Panel>

          <Panel title="session signal" icon={Activity} right={<span className="text-[10px] text-white/30">local</span>}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-2xl font-bold text-accent">{state.stats.commandsRun}</div>
                <div className="text-[10px] uppercase tracking-wider text-white/35">commands this save</div>
              </div>
              <Sparkline data={trend} stroke="text-accent" />
            </div>
            <div className="mt-3 border-t border-white/5 pt-2 text-[10px] text-white/30">
              leaderboard #{position} · {leaderboard(state).length} operators
            </div>
          </Panel>
        </div>
      </div>

      <Panel
        title="recent achievements"
        icon={Trophy}
        right={<Link to="/achievements" className="text-accent hover:underline">rankings</Link>}
        bodyClass="p-4"
      >
        {unlocked.length === 0 ? (
          <div className="text-xs text-white/35">
            No badges yet. Run a command in the terminal or crack the first cipher to start earning XP.
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {unlocked.slice(-8).map((achievement) => {
              const Icon = ACHIEVEMENT_ICONS[achievement.icon] ?? Trophy
              return (
                <div
                  key={achievement.id}
                  className="flex items-center gap-2 border border-accent/25 bg-accent/[0.05] px-3 py-2"
                >
                  <Icon className="h-4 w-4 text-accent" />
                  <div>
                    <div className="text-[11px] text-white/85">{achievement.name}</div>
                    <div className="text-[9px] text-white/30">+{achievement.xp} XP</div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Panel>
    </div>
  )
}
