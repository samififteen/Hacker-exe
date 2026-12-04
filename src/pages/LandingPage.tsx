import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Binary,
  Crosshair,
  Fingerprint,
  Network,
  ScrollText,
  ShieldCheck,
  Terminal as TerminalIcon,
  Waves,
} from 'lucide-react'
import { CoreScene } from '../components/CoreScene'
import { EffectsOverlay, GridBackdrop } from '../components/Effects'
import { MISSIONS } from '../sim/missions'
import { DifficultyChip, NeonButton } from '../components/ui'
import { useGame } from '../state/game'
import { rankFor } from '../sim/progression'

const BOOT_LINES = [
  '[ 0.0001 ] initialising fictional kernel...',
  '[ 0.0027 ] mounting simulated filesystem /dev/sim0',
  '[ 0.0114 ] net-model: 14 fictional hosts loaded',
  '[ 0.0190 ] cipher-engine: caesar, vigenere, base64, binary, hex',
  '[ 0.0233 ] egress: blocked by design',
  '[ 0.0301 ] operator profile: ghost (fictional)',
  '[ 0.0344 ] welcome to hacker.exe',
]

const FEATURES = [
  {
    icon: TerminalIcon,
    title: 'Real command engine',
    body: 'An allowlisted interpreter with its own parser, virtual filesystem, simulated hosts, history and tab completion. Every command has actual behaviour.',
  },
  {
    icon: Network,
    title: 'Fictional topology',
    body: 'Routers, firewalls, databases, sensors and hidden relays. Scan subnets, follow services and reveal nodes only when the case demands it.',
  },
  {
    icon: Binary,
    title: 'Cipher workshop',
    body: 'Caesar, Vigenère, base64, binary, hex, hash identification and password-strength analysis — all reversible where they should be.',
  },
  {
    icon: ScrollText,
    title: 'Forensic reasoning',
    body: 'Generated incidents with consistent timestamps, suspects and timelines. Reconstruct what happened instead of guessing.',
  },
  {
    icon: Crosshair,
    title: 'Five missions, one chain',
    body: 'From a forgotten server to the phantom protocol. Objectives unlock only when the evidence supports them.',
  },
  {
    icon: Fingerprint,
    title: 'Career progression',
    body: 'Ranks from Script Kiddie to Ghost Protocol, XP for objectives, hidden achievements and a leaderboard of fictional rivals.',
  },
]

export function LandingPage() {
  const { state } = useGame()
  const [bootLines, setBootLines] = useState(1)
  const [ready, setReady] = useState(false)
  const rank = rankFor(state.player.xp)

  useEffect(() => {
    if (bootLines >= BOOT_LINES.length) {
      const timer = setTimeout(() => setReady(true), 300)
      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => setBootLines((value) => value + 1), 240)
    return () => clearTimeout(timer)
  }, [bootLines])

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink-950 text-white/80">
      <GridBackdrop />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_at_top,rgb(var(--accent)/0.12),transparent_65%)]" />
      <EffectsOverlay />

      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2">
          <span className="text-xl font-bold text-accent glow">{'>_'}</span>
          <span className="text-sm font-semibold uppercase tracking-[0.3em] text-white/85">hacker.exe</span>
        </div>
        <div className="flex items-center gap-4 text-[10px] uppercase tracking-[0.2em] text-white/40">
          <span className="hidden sm:inline">build 3.14.7 // simulation</span>
          <Link to="/dashboard" className="border border-accent/40 px-3 py-1.5 text-accent hover:bg-accent/10">
            enter
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-5 pb-20">
        <section className="grid min-h-[560px] items-center gap-8 py-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mb-5 inline-flex items-center gap-2 border border-accent/30 bg-accent/5 px-3 py-1 text-[10px] uppercase tracking-[0.22em] text-accent"
            >
              <span className="h-1.5 w-1.5 animate-pulse bg-accent" />
              self-contained intrusion simulation
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="max-w-2xl text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl"
            >
              Hack the <span className="text-accent glow">simulation</span>.
              <br />
              Learn the <span className="text-cyber-cyan">reasoning</span>.
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.25 }}
              className="mt-5 max-w-xl text-sm leading-relaxed text-white/50"
            >
              A cinematic cyberpunk workstation with a real command interpreter, fictional networks,
              cryptography puzzles and forensic incidents. Nothing here touches a real system — the challenge
              is entirely in your head.
            </motion.p>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link to="/dashboard">
                <NeonButton className="px-6 py-3 text-xs">
                  Start simulation <ArrowRight className="h-3.5 w-3.5" />
                </NeonButton>
              </Link>
              <Link to="/workspace">
                <NeonButton variant="ghost" className="px-5 py-3 text-xs">
                  Open terminal
                </NeonButton>
              </Link>
              {state.player.xp > 0 && (
                <span className="text-[10px] uppercase tracking-[0.18em] text-white/35">
                  saved progress · {rank.name} · {state.player.xp} XP
                </span>
              )}
            </motion.div>

            <div className="mt-9 max-w-lg border border-white/10 bg-black/40 p-3 font-mono text-[11px] leading-relaxed">
              {BOOT_LINES.slice(0, bootLines).map((line, index) => (
                <div key={line} className={index === BOOT_LINES.length - 1 ? 'text-accent' : 'text-white/40'}>
                  {line}
                </div>
              ))}
              {!ready && <span className="inline-block h-3 w-2 animate-blink bg-accent align-middle" />}
              {ready && (
                <div className="mt-2 text-cyber-cyan">
                  ghost@hacker.exe:~$ <span className="animate-blink text-accent">▌</span>
                </div>
              )}
            </div>
          </div>

          <div className="relative hidden h-[480px] lg:block">
            <CoreScene className="h-full w-full" />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="animate-pulseRing h-40 w-40 rounded-full border border-accent/20" />
            </div>
            <div className="absolute bottom-6 left-0 right-0 grid grid-cols-3 gap-2 text-center">
              {[
                ['05', 'missions'],
                ['14', 'fictional hosts'],
                ['∞', 'wrong turns'],
              ].map(([value, label]) => (
                <div key={label} className="border border-white/10 bg-black/50 py-2">
                  <div className="text-lg font-bold text-accent">{value}</div>
                  <div className="text-[9px] uppercase tracking-[0.18em] text-white/35">{label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.45, delay: index * 0.05 }}
              className="group border border-white/10 bg-[#070c10]/80 p-5 transition-colors hover:border-accent/35"
            >
              <feature.icon className="mb-3 h-5 w-5 text-accent" />
              <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-white/85">{feature.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-white/45">{feature.body}</p>
            </motion.div>
          ))}
        </section>

        <section className="mt-16">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-[0.28em] text-accent/70">campaign preview</div>
              <h2 className="mt-2 text-2xl font-semibold text-white">Five protocols. One chain of evidence.</h2>
            </div>
            <Link to="/missions" className="text-[10px] uppercase tracking-[0.2em] text-white/40 hover:text-accent">
              mission control →
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
            {MISSIONS.map((mission) => (
              <Link
                key={mission.id}
                to="/missions"
                className="group relative overflow-hidden border border-white/10 bg-[#060b0f] p-4 transition-colors hover:border-accent/40"
              >
                <div className="text-[9px] uppercase tracking-[0.22em] text-white/30">
                  {String(mission.order).padStart(2, '0')} // {mission.codename}
                </div>
                <div className="mt-2 text-sm font-semibold leading-snug text-white/90">{mission.title}</div>
                <div className="mt-3">
                  <DifficultyChip difficulty={mission.difficulty} />
                </div>
                <div
                  className="mt-4 h-0.5 w-full opacity-60 transition-opacity group-hover:opacity-100"
                  style={{ background: mission.accent }}
                />
                <p className="mt-3 line-clamp-3 text-[11px] leading-relaxed text-white/40">{mission.brief}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-16 grid gap-6 border border-white/10 bg-[#060b0f]/80 p-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.28em] text-cyber-cyan">
              <ShieldCheck className="h-4 w-4" /> simulation boundaries
            </div>
            <h2 className="mt-3 text-xl font-semibold text-white">The only safe target is a fictional one.</h2>
            <ul className="mt-4 grid gap-2 text-xs text-white/45 sm:grid-cols-2">
              {[
                'No host OS commands are ever executed.',
                'No public IP address is scanned or contacted.',
                'No real credentials are collected.',
                'Uploaded scripts are never run.',
                'All hosts, IPs and logs are in-model fiction.',
                'Every command is validated by an allowlist.',
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-1 h-1 w-1 shrink-0 bg-accent" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="border border-white/10 bg-black/40 p-4">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-white/35">
              <Waves className="h-4 w-4 text-accent" /> terminal preview
            </div>
            <pre className="mt-3 overflow-x-auto font-mono text-[10px] leading-relaxed text-white/50">
{`$ scan 10.0.4.0/24
10.0.4.15   db-01   database   Legacy PostgreSQL
$ inspect db-01
  auth: password required
$ connect db-01 --password ****
connected — simulated session
$ analyze beacon
verdict: covert channel`}
            </pre>
            <div className="mt-4">
              <Link to="/workspace">
                <NeonButton variant="ghost" className="w-full py-2.5">
                  Take the terminal for a spin
                </NeonButton>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/5 py-6 text-center text-[9px] uppercase tracking-[0.24em] text-white/25">
        hacker.exe · entertainment & education · all targets fictional
      </footer>
    </div>
  )
}
