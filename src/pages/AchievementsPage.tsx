import { Crown, Lock, Medal, Star, Trophy } from 'lucide-react'
import { useGame } from '../state/game'
import { ACHIEVEMENTS } from '../sim/achievements'
import { leaderboard, playerPosition } from '../sim/leaderboard'
import { RANKS, levelProgress, rankFor } from '../sim/progression'
import { ACHIEVEMENT_ICONS, Panel, ProgressBar, StatTile } from '../components/ui'

export function AchievementsPage() {
  const { state } = useGame()
  const rows = leaderboard(state)
  const unlocked = new Set(state.achievements)
  const position = playerPosition(state)
  const level = levelProgress(state.player.xp)
  const rank = rankFor(state.player.xp)
  const levelIndex = RANKS.findIndex((entry) => entry.name === rank.name)

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="rank" value={rank.name} icon={Crown} hint={`leaderboard #${position}`} />
        <StatTile label="total xp" value={state.player.xp} icon={Star} tone="text-cyber-cyan" hint={`level ${level.level}`} />
        <StatTile
          label="badges"
          value={`${unlocked.size}/${ACHIEVEMENTS.length}`}
          icon={Medal}
          tone="text-cyber-purple"
          hint="across all categories"
        />
        <StatTile
          label="career"
          value={`${state.missions.m1?.completed ? Object.values(state.missions).filter((m) => m.completed).length : 0}/5`}
          icon={Trophy}
          tone="text-cyber-amber"
          hint="protocols completed"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
        <Panel title="achievement matrix" icon={Trophy} right={<span className="text-[10px] text-white/30">secrets stay hidden until found</span>}>
          <div className="grid gap-2 sm:grid-cols-2">
            {ACHIEVEMENTS.map((achievement) => {
              const isUnlocked = unlocked.has(achievement.id)
              const Icon = ACHIEVEMENT_ICONS[achievement.icon] ?? Trophy
              const hidden = achievement.secret && !isUnlocked
              return (
                <div
                  key={achievement.id}
                  className={`flex items-start gap-3 border p-3 ${
                    isUnlocked
                      ? 'border-accent/30 bg-accent/[0.05]'
                      : 'border-white/10 bg-black/20 opacity-70'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center border ${
                      isUnlocked ? 'border-accent/40 text-accent' : 'border-white/10 text-white/25'
                    }`}
                  >
                    {hidden ? <Lock className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`truncate text-xs font-semibold ${isUnlocked ? 'text-white/90' : 'text-white/40'}`}>
                        {hidden ? 'Classified' : achievement.name}
                      </span>
                      <span className={`shrink-0 text-[9px] ${isUnlocked ? 'text-accent' : 'text-white/25'}`}>
                        +{achievement.xp} XP
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] leading-relaxed text-white/35">
                      {hidden ? 'A hidden achievement. Keep exploring the workstation.' : achievement.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="career progression" icon={Crown}>
            <div className="text-sm font-semibold text-accent">{rank.name}</div>
            <div className="text-[10px] italic text-white/35">“{rank.tagline}”</div>
            <div className="mt-3">
              <ProgressBar value={level.pct} />
              <div className="mt-1 flex justify-between text-[9px] text-white/30">
                <span>level {level.level}</span>
                <span>{state.player.xp} XP</span>
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              {RANKS.map((entry, index) => (
                <div key={entry.name} className="flex items-center gap-2 text-[10px]">
                  <span
                    className={`h-1.5 w-1.5 ${
                      index <= levelIndex ? 'bg-accent' : 'bg-white/15'
                    }`}
                  />
                  <span className={index <= levelIndex ? 'text-white/70' : 'text-white/25'}>{entry.name}</span>
                  <span className="ml-auto text-white/20">{entry.minXp} XP</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="operator statistics" icon={Star}>
            <dl className="grid grid-cols-2 gap-2 text-[10px]">
              {[
                ['commands run', state.stats.commandsRun],
                ['terminals opened', state.stats.terminalsOpened],
                ['puzzles solved', state.stats.puzzlesSolved],
                ['facts discovered', state.facts.length],
                ['missions complete', Object.values(state.missions).filter((m) => m.completed).length],
                ['saved locally', 'yes'],
              ].map(([label, value]) => (
                <div key={String(label)} className="border border-white/10 bg-black/25 p-2">
                  <dt className="text-[9px] uppercase tracking-wider text-white/30">{label}</dt>
                  <dd className="mt-1 text-sm text-white/75">{value}</dd>
                </div>
              ))}
            </dl>
          </Panel>
        </div>
      </div>

      <Panel title="leaderboard // fictional operators" icon={Trophy} bodyClass="p-0">
        <div className="grid grid-cols-[48px_1fr_100px_120px_80px] gap-2 border-b border-white/10 px-3 py-2 text-[9px] uppercase tracking-[0.14em] text-white/30">
          <span>#</span>
          <span>operator</span>
          <span>xp</span>
          <span className="hidden sm:block">rank</span>
          <span>missions</span>
        </div>
        {rows.map((row, index) => (
          <div
            key={row.handle}
            className={`grid grid-cols-[48px_1fr_100px_120px_80px] items-center gap-2 border-b border-white/5 px-3 py-2 text-[11px] ${
              row.you ? 'bg-accent/[0.06]' : ''
            }`}
          >
            <span className={row.you ? 'text-accent' : 'text-white/35'}>
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className={`flex items-center gap-2 ${row.you ? 'text-accent' : 'text-white/70'}`}>
              {row.you && <span className="chip border-accent/40 text-accent">you</span>}
              {row.handle}
            </span>
            <span className={row.you ? 'text-accent' : 'text-white/50'}>{row.xp}</span>
            <span className="hidden truncate text-white/35 sm:block">{row.rank}</span>
            <span className="text-white/35">{row.missions}/5</span>
          </div>
        ))}
        <div className="px-3 py-2 text-[9px] text-white/25">
          Rivals are pre-seeded fiction for atmosphere. Only your own score is earned.
        </div>
      </Panel>
    </div>
  )
}
