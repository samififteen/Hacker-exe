import { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  Crosshair,
  Flag,
  Lightbulb,
  Lock,
  Send,
  ShieldCheck,
  Terminal,
} from 'lucide-react'
import { useGame } from '../state/game'
import { MISSIONS, checkReport, missionView } from '../sim/missions'
import { DifficultyChip, NeonButton, Panel, ProgressBar } from '../components/ui'
import { playError, playSuccess } from '../lib/sound'

export function MissionsPage() {
  const { state, addFact } = useGame()
  const [selectedId, setSelectedId] = useState<string>(() => {
    const next = MISSIONS.find((mission) => !state.missions[mission.id]?.completed)
    return next?.id ?? 'm1'
  })
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [feedback, setFeedback] = useState<Record<string, { ok: boolean; message: string }>>({})
  const [showHints, setShowHints] = useState(false)

  const views = useMemo(() => MISSIONS.map((mission) => missionView(mission, state.facts, state.missions)), [state.facts, state.missions])
  const selected = views.find((view) => view.mission.id === selectedId) ?? views[0]
  const mission = selected.mission

  useEffect(() => {
    if (!selected.unlocked) {
      const fallback = views.find((view) => view.unlocked && !view.completed) ?? views[0]
      setSelectedId(fallback.mission.id)
    }
  }, [selected.unlocked, views])

  const reportReady = mission.objectives
    .filter((objective) => objective.id !== 'report')
    .every((objective) => objective.requires.every((fact) => state.facts.includes(fact)))

  const submitReport = () => {
    const answer = answers[mission.id] ?? ''
    if (!checkReport(mission, answer)) {
      if (state.settings.sound) playError()
      setFeedback((current) => ({
        ...current,
        [mission.id]: { ok: false, message: 'Report rejected. That answer does not match the evidence.' },
      }))
      return
    }
    if (state.settings.sound) playSuccess()
    addFact(`report:${mission.id}`)
    setFeedback((current) => ({
      ...current,
      [mission.id]: { ok: true, message: 'Report accepted. Protocol closure recorded.' },
    }))
    setAnswers((current) => ({ ...current, [mission.id]: '' }))
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-4 lg:grid-cols-[360px_1fr]">
      <div className="space-y-2">
        <div className="flex items-center justify-between border border-white/10 bg-black/30 px-3 py-2">
          <span className="text-[10px] uppercase tracking-[0.2em] text-white/35">protocol chain</span>
          <span className="text-[10px] text-accent">
            {views.filter((view) => view.completed).length}/5 complete
          </span>
        </div>
        {views.map((view) => {
          const active = view.mission.id === mission.id
          return (
            <button
              key={view.mission.id}
              onClick={() => {
                setSelectedId(view.mission.id)
                setShowHints(false)
              }}
              disabled={!view.unlocked}
              className={`group w-full border p-3 text-left transition-colors ${
                active
                  ? 'border-accent/50 bg-accent/[0.06]'
                  : view.unlocked
                    ? 'border-white/10 bg-[#070c10] hover:border-accent/30'
                    : 'border-white/5 bg-black/20 opacity-55'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[9px] uppercase tracking-[0.22em] text-white/30">
                    {String(view.mission.order).padStart(2, '0')} · {view.mission.codename}
                  </div>
                  <div className={`mt-1 truncate text-sm font-semibold ${active ? 'text-accent' : 'text-white/80'}`}>
                    {view.mission.title}
                  </div>
                </div>
                {view.completed ? (
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-accent" />
                ) : view.unlocked ? (
                  <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-white/30" />
                ) : (
                  <Lock className="mt-1 h-3.5 w-3.5 shrink-0 text-white/25" />
                )}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <DifficultyChip difficulty={view.mission.difficulty} />
                <span className="text-[9px] text-white/30">
                  {view.done.length}/{view.mission.objectives.length}
                </span>
              </div>
              <div className="mt-2">
                <ProgressBar value={view.progress} height="h-0.5" tone={view.completed ? 'accent' : 'cyan'} />
              </div>
              {!view.unlocked && (
                <div className="mt-2 text-[9px] uppercase tracking-wider text-white/25">
                  locked · finish the previous protocol
                </div>
              )}
            </button>
          )
        })}
      </div>

      <motion.div key={mission.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <Panel
          title={
            <span className="flex items-center gap-2">
              <Crosshair className="h-3.5 w-3.5" /> {mission.codename}
            </span>
          }
          right={
            <>
              <DifficultyChip difficulty={mission.difficulty} />
              {selected.completed ? (
                <span className="chip border-accent/40 text-accent">complete</span>
              ) : (
                <span className="chip border-cyber-cyan/30 text-cyber-cyan">active</span>
              )}
            </>
          }
          bodyClass="p-0"
        >
          <div className="border-b border-white/5 p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-2xl font-semibold text-white">{mission.title}</h2>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-white/45">{mission.brief}</p>
              </div>
              <div className="border border-white/10 bg-black/30 px-3 py-2 text-center">
                <div className="text-[9px] uppercase tracking-wider text-white/30">reward</div>
                <div className="text-lg font-bold text-accent">{mission.completionXp} XP</div>
              </div>
            </div>
            <p className="mt-4 border-l-2 border-accent/40 pl-3 text-xs leading-relaxed text-white/55">
              {mission.story}
            </p>
            {selected.unlocked && (
              <div className="mt-4">
                <div className="mb-1 flex justify-between text-[10px] uppercase tracking-wider text-white/35">
                  <span>objectives</span>
                  <span>{Math.round(selected.progress)}%</span>
                </div>
                <ProgressBar value={selected.progress} />
              </div>
            )}
          </div>

          <div className="grid gap-0 md:grid-cols-[1.15fr_0.85fr]">
            <div className="border-b border-white/5 p-5 md:border-b-0 md:border-r">
              <div className="mb-3 flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/35">
                <Flag className="h-3.5 w-3.5 text-accent" /> checklist
              </div>
              <ul className="space-y-2">
                {mission.objectives.map((objective) => {
                  const done = selected.done.includes(objective.id)
                  const isReport = objective.id === 'report'
                  const blocked = isReport && !reportReady && !done
                  return (
                    <li
                      key={objective.id}
                      className={`flex items-start gap-2 border px-3 py-2 ${
                        done
                          ? 'border-accent/20 bg-accent/[0.04]'
                          : blocked
                            ? 'border-white/5 bg-black/20 opacity-60'
                            : 'border-white/10 bg-black/20'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      ) : (
                        <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-white/25" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className={`text-xs ${done ? 'text-white/45 line-through' : 'text-white/80'}`}>
                          {objective.label}
                        </div>
                        {objective.hint && (
                          <div className="mt-1 flex items-center gap-1 font-mono text-[10px] text-cyber-cyan/70">
                            <Terminal className="h-3 w-3" /> {objective.hint}
                          </div>
                        )}
                      </div>
                      <span className="shrink-0 text-[9px] text-accent/60">+{objective.xp}</span>
                    </li>
                  )
                })}
              </ul>

              <div className="mt-4">
                <button
                  onClick={() => setShowHints((value) => !value)}
                  className="flex w-full items-center justify-between border border-white/10 px-3 py-2 text-[10px] uppercase tracking-[0.18em] text-white/45 hover:border-accent/30 hover:text-accent"
                >
                  <span className="flex items-center gap-2">
                    <Lightbulb className="h-3.5 w-3.5" /> analyst hints
                  </span>
                  <ChevronRight className={`h-3 w-3 transition-transform ${showHints ? 'rotate-90' : ''}`} />
                </button>
                {showHints && (
                  <ul className="mt-2 space-y-1.5 border border-white/10 bg-black/25 p-3 text-[11px] text-white/50">
                    {mission.hints.map((hint) => (
                      <li key={hint} className="flex gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 bg-accent" />
                        {hint}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="p-5">
              <div className="mb-3 flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/35">
                <ShieldCheck className="h-3.5 w-3.5 text-cyber-cyan" /> mission report
              </div>
              {!selected.unlocked ? (
                <div className="border border-dashed border-white/10 px-4 py-6 text-center text-xs text-white/30">
                  This protocol is locked until the previous one is closed.
                </div>
              ) : (
                <>
                  <p className="text-xs leading-relaxed text-white/60">{mission.report.question}</p>
                  <p className="mt-2 text-[10px] text-white/30">Hint: {mission.report.hint}</p>
                  <div className="mt-3 flex gap-2">
                    <input
                      className="input-field"
                      placeholder="evidence-backed answer"
                      value={answers[mission.id] ?? ''}
                      onChange={(event) =>
                        setAnswers((current) => ({ ...current, [mission.id]: event.target.value }))
                      }
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && reportReady && !selected.completed) submitReport()
                      }}
                      disabled={selected.completed || !reportReady}
                      aria-label="Mission report answer"
                    />
                    <NeonButton
                      onClick={submitReport}
                      disabled={selected.completed || !reportReady || !(answers[mission.id] ?? '').trim()}
                    >
                      <Send className="h-3.5 w-3.5" />
                    </NeonButton>
                  </div>
                  {!reportReady && !selected.completed && (
                    <div className="mt-2 text-[10px] uppercase tracking-wider text-white/30">
                      complete the remaining objectives before filing the report.
                    </div>
                  )}
                  {selected.completed && (
                    <div className="mt-3 flex items-start gap-2 border border-accent/30 bg-accent/[0.06] p-3 text-[11px] text-accent">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      Report filed. Protocol complete — +{mission.completionXp} bonus XP awarded.
                    </div>
                  )}
                  {feedback[mission.id] && !selected.completed && (
                    <div
                      className={`mt-3 border p-3 text-[11px] ${
                        feedback[mission.id].ok
                          ? 'border-accent/30 bg-accent/[0.06] text-accent'
                          : 'border-rose-500/30 bg-rose-500/[0.06] text-rose-300'
                      }`}
                    >
                      {feedback[mission.id].message}
                    </div>
                  )}
                  <div className="mt-4 border border-white/10 bg-black/25 p-3">
                    <div className="text-[9px] uppercase tracking-[0.2em] text-white/30">field discipline</div>
                    <ul className="mt-2 space-y-1 text-[10px] text-white/40">
                      <li>· conclusions must cite a discovered fact</li>
                      <li>· the loudest log line is rarely the breach</li>
                      <li>· fictional credentials only — never reuse real ones</li>
                    </ul>
                  </div>
                </>
              )}
            </div>
          </div>
        </Panel>
      </motion.div>
    </div>
  )
}
