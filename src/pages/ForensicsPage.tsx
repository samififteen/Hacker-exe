import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSearch,
  Fingerprint,
  RefreshCw,
  ScrollText,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { useGame } from '../state/game'
import { checkFinding, createCase, severityColor } from '../sim/forensics'
import { NeonButton, Panel } from '../components/ui'
import { playError, playSuccess } from '../lib/sound'

type Filter = 'all' | 'warn' | 'critical'

export function ForensicsPage() {
  const { state, addFacts } = useGame()
  const [seed, setSeed] = useState(state.forensicsSeed)
  const incident = useMemo(() => createCase(seed), [seed])
  const [suspect, setSuspect] = useState('')
  const [eventId, setEventId] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [feedback, setFeedback] = useState<null | { suspectOk: boolean; persistenceOk: boolean }>(null)

  const solved = state.facts.includes('forensics:case-solved')
  const timelineSolved = state.facts.includes('forensics:timeline')
  const logs = incident.logs.filter((log) => filter === 'all' || log.severity === filter)

  const submit = () => {
    if (!suspect || !eventId) return
    const result = checkFinding(incident, { suspect, persistenceEventId: eventId })
    setFeedback(result)
    if (result.solved) {
      if (state.settings.sound) playSuccess()
      addFacts(['forensics:case-solved', 'forensics:timeline'])
    } else if (state.settings.sound) {
      playError()
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-[#070c10] px-4 py-3">
        <div className="flex items-center gap-3">
          <FileSearch className="h-5 w-5 text-accent" />
          <div>
            <div className="text-[10px] uppercase tracking-[0.25em] text-white/35">incident reconstruction</div>
            <div className="text-sm font-semibold text-white/85">{incident.title}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="chip border-white/10 text-white/35">seed {seed}</span>
          <NeonButton
            variant="ghost"
            onClick={() => {
              setSeed(Math.floor(Math.random() * 1_000_000_000))
              setSuspect('')
              setEventId('')
              setFeedback(null)
            }}
            className="px-3 py-1.5"
          >
            <RefreshCw className="h-3 w-3" /> new case
          </NeonButton>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
        <Panel
          title="system log stream"
          icon={ScrollText}
          right={
            <div className="flex gap-1">
              {(['all', 'warn', 'critical'] as Filter[]).map((entry) => (
                <button
                  key={entry}
                  onClick={() => setFilter(entry)}
                  className={`chip ${
                    filter === entry ? 'border-accent/50 text-accent' : 'border-white/10 text-white/35'
                  }`}
                >
                  {entry}
                </button>
              ))}
            </div>
          }
          bodyClass="p-0"
        >
          <div className="grid grid-cols-[128px_74px_86px_1fr] gap-2 border-b border-white/10 bg-black/30 px-3 py-1.5 text-[9px] uppercase tracking-[0.14em] text-white/30">
            <span>timestamp</span>
            <span>host</span>
            <span>user</span>
            <span>event</span>
          </div>
          <div className="max-h-[420px] overflow-y-auto">
            {logs.map((log) => (
              <div
                key={log.id}
                className={`grid grid-cols-[128px_74px_86px_1fr] items-start gap-2 border-b border-white/5 px-3 py-1.5 font-mono text-[10px] ${
                  log.severity === 'critical' ? 'bg-rose-500/[0.04]' : ''
                }`}
              >
                <span className="text-white/35">{log.ts.slice(5, 19)}</span>
                <span className="text-cyber-cyan/70">{log.host}</span>
                <span className="truncate text-white/45">{log.user}</span>
                <span className={`${severityColor(log.severity)} leading-relaxed`}>{log.event}</span>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between px-3 py-2 text-[9px] uppercase tracking-[0.16em] text-white/25">
            <span>{logs.length} records</span>
            <span className="flex items-center gap-3">
              <span className="text-rose-400">critical</span>
              <span className="text-amber-300">warn</span>
              <span className="text-emerald-300/70">info</span>
            </span>
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="incident brief" icon={AlertTriangle}>
            <p className="text-[11px] leading-relaxed text-white/50">{incident.brief}</p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-center">
              <div className="border border-white/10 bg-black/25 py-2">
                <div className="text-[9px] uppercase tracking-wider text-white/30">critical</div>
                <div className="text-lg font-bold text-rose-300">
                  {incident.logs.filter((log) => log.severity === 'critical').length}
                </div>
              </div>
              <div className="border border-white/10 bg-black/25 py-2">
                <div className="text-[9px] uppercase tracking-wider text-white/30">suspects</div>
                <div className="text-lg font-bold text-cyber-cyan">{incident.suspects.length}</div>
              </div>
            </div>
          </Panel>

          <Panel
            title="findings"
            icon={Fingerprint}
            right={
              solved ? (
                <span className="chip border-accent/40 text-accent">solved</span>
              ) : (
                <span className="chip border-white/10 text-white/35">open</span>
              )
            }
          >
            {solved ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-cyber-cyan">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-[11px]">
                    Source {incident.answer.suspect} · persistence confirmed
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-accent">
                  <CheckCircle2 className="h-3 w-3" />
                  Timeline reconstructed {timelineSolved ? '· objective complete' : ''}
                </div>
                <p className="border border-accent/20 bg-accent/[0.04] p-2 text-[10px] leading-relaxed text-white/50">
                  {incident.explanation}
                </p>
                <ul className="space-y-1 text-[10px] text-white/40">
                  {incident.triage.map((step) => (
                    <li key={step} className="flex gap-2">
                      <span className="mt-1.5 h-1 w-1 shrink-0 bg-accent" /> {step}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <>
                <div className="label mb-1">1. source of the intrusion</div>
                <div className="flex flex-wrap gap-1">
                  {incident.suspects.map((ip) => (
                    <button
                      key={ip}
                      onClick={() => setSuspect(ip)}
                      className={`chip font-mono ${
                        suspect === ip ? 'border-accent/60 bg-accent/10 text-accent' : 'border-white/10 text-white/40'
                      }`}
                    >
                      {ip}
                    </button>
                  ))}
                </div>

                <div className="label mb-1 mt-4">2. event that established persistence</div>
                <div className="space-y-1">
                  {incident.options.map((option) => (
                    <button
                      key={option.id}
                      onClick={() => setEventId(option.id)}
                      className={`block w-full border px-2 py-1.5 text-left text-[10px] leading-snug ${
                        eventId === option.id
                          ? 'border-cyber-cyan/50 bg-cyber-cyan/[0.06] text-cyber-cyan'
                          : 'border-white/10 text-white/45 hover:border-white/25'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                <NeonButton onClick={submit} disabled={!suspect || !eventId} className="mt-3 w-full py-2">
                  submit findings
                </NeonButton>

                {feedback && !feedback.suspectOk && (
                  <div className="mt-2 flex items-start gap-1 text-[10px] text-rose-300">
                    <XCircle className="mt-0.5 h-3 w-3 shrink-0" /> The source is not that address. Correlate the
                    failed logins with the accepted one.
                  </div>
                )}
                {feedback && feedback.suspectOk && !feedback.persistenceOk && (
                  <div className="mt-2 flex items-start gap-1 text-[10px] text-amber-300">
                    <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> Correct source, wrong persistence event.
                    Look for account creation, not the exfiltration.
                  </div>
                )}
              </>
            )}
          </Panel>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_0.7fr]">
        <Panel title="reconstructed timeline" icon={Clock} right={<span className="text-[10px] text-white/30">ordered by timestamp</span>}>
          <div className="relative space-y-2 border-l border-white/10 pl-4">
            {incident.timeline.map((event) => (
              <div key={event.id} className="relative">
                <span
                  className={`absolute -left-[21px] top-1.5 h-1.5 w-1.5 rounded-full ${
                    event.severity === 'critical'
                      ? 'bg-rose-400'
                      : event.severity === 'warn'
                        ? 'bg-amber-300'
                        : 'bg-white/25'
                  }`}
                />
                <div className="font-mono text-[9px] text-white/30">{event.ts}</div>
                <div className={`text-[10px] leading-snug ${severityColor(event.severity)}`}>{event.label}</div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="analyst guidance" icon={ShieldAlert}>
          <ul className="space-y-2 text-[11px] leading-relaxed text-white/45">
            <li>· A burst of failures followed by a success is a pivot, not noise.</li>
            <li>· Account creation immediately after is persistence.</li>
            <li>· Outbound TLS right after persistence is likely exfiltration.</li>
            <li>· Reconstruct the order first; attribute second.</li>
            <li>· Everything on this page is generated fiction from seed {seed}.</li>
          </ul>
          <div className="mt-3 border border-white/10 bg-black/30 p-2 font-mono text-[9px] text-white/30">
            case={incident.id} · records={incident.logs.length} · deterministic seed
          </div>
        </Panel>
      </div>
    </div>
  )
}
