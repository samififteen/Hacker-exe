import { pick, randInt } from '../lib/random'

export type Severity = 'info' | 'warn' | 'critical'

export interface ForensicLog {
  id: string
  ts: string
  host: string
  user: string
  event: string
  severity: Severity
}

export interface TimelineEvent {
  id: string
  ts: string
  label: string
  severity: Severity
}

export interface CaseOption {
  id: string
  label: string
}

export interface ForensicCase {
  id: string
  seed: number
  title: string
  brief: string
  logs: ForensicLog[]
  timeline: TimelineEvent[]
  suspects: string[]
  options: CaseOption[]
  answer: {
    suspect: string
    persistenceEventId: string
  }
  explanation: string
  triage: string[]
}

const HOST_POOL = [
  { host: 'srv-01', ip: '10.0.4.99' },
  { host: 'ws-12', ip: '10.0.4.77' },
  { host: 'db-01', ip: '10.0.4.180' },
]
const ATTACKER_POOL = ['10.0.4.99', '10.0.4.77', '10.0.4.180', '10.0.4.201']
const USER_POOL = ['admin', 'root', 'backup', 'svc-deploy']
const PERSIST_USERS = ['svc-maint', 'svc-sync', 'systemd-helper']
const HOURS = [2, 3, 4]

function iso(day: string, hour: number, minute: number, second: number): string {
  return `2026-11-${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}Z`
}

export function createCase(seed: number): ForensicCase {
  const rng = mulberry32Local(seed)
  const host = pick(rng, HOST_POOL)
  const attacker = pick(rng, ATTACKER_POOL.filter((ip) => ip !== host.ip) as string[])
  const targetUser = pick(rng, USER_POOL)
  const persistenceUser = pick(rng, PERSIST_USERS)
  const hour = pick(rng, HOURS)
  const day = '29'
  const failedAttempts = randInt(rng, 4, 7)

  const logs: ForensicLog[] = []
  const push = (entry: Omit<ForensicLog, 'id'>) => {
    logs.push({ ...entry, id: `log-${logs.length + 1}` })
  }

  push({
    ts: iso('28', 22, 14, 3),
    host: 'srv-01',
    user: 'analyst',
    event: 'Accepted publickey login from 10.0.4.21',
    severity: 'info',
  })
  push({
    ts: iso('28', 22, 41, 55),
    host: 'srv-01',
    user: 'analyst',
    event: 'systemctl status nginx — service healthy',
    severity: 'info',
  })
  push({
    ts: iso('28', 23, 58, 12),
    host: 'ws-07',
    user: 'analyst',
    event: 'SMB session closed normally',
    severity: 'info',
  })

  const bruteStart = randInt(rng, 2, 9)
  for (let i = 0; i < failedAttempts; i += 1) {
    push({
      ts: iso(day, hour, 14, bruteStart + i * 3),
      host: host.host,
      user: targetUser,
      event: `Failed password for ${targetUser} from ${attacker} port ${44000 + i * 7}`,
      severity: 'warn',
    })
  }

  push({
    ts: iso(day, hour, 15, 2),
    host: host.host,
    user: targetUser,
    event: `Accepted password for ${targetUser} from ${attacker} port 44118`,
    severity: 'critical',
  })

  const persistenceTs = iso(day, hour, 16, 44)
  push({
    ts: persistenceTs,
    host: host.host,
    user: 'root',
    event: `useradd: new account ${persistenceUser} UID=1042 shell=/bin/bash`,
    severity: 'critical',
  })

  push({
    ts: iso(day, hour, 17, 21),
    host: host.host,
    user: targetUser,
    event: `sudo: ${targetUser} changed ownership of /var/backups to ${persistenceUser}`,
    severity: 'warn',
  })

  push({
    ts: iso(day, hour, 21, 8),
    host: host.host,
    user: persistenceUser,
    event: 'Outbound TLS session to 172.31.9.13:443 (1.8 MiB)',
    severity: 'critical',
  })

  push({
    ts: iso(day, hour + 2, 2, 11),
    host: host.host,
    user: 'CRON',
    event: `/usr/local/bin/.cache-sync executed by ${persistenceUser}`,
    severity: 'warn',
  })

  push({
    ts: iso(day, 8, 12, 4),
    host: 'srv-01',
    user: 'analyst',
    event: 'Accepted publickey login from 10.0.4.21',
    severity: 'info',
  })
  push({
    ts: iso(day, 9, 2, 33),
    host: 'db-01',
    user: 'postgres',
    event: 'Routine vacuum completed',
    severity: 'info',
  })

  const critical = logs.filter((log) => log.severity === 'critical')
  const options: CaseOption[] = critical.map((log) => ({ id: log.id, label: `${log.ts} — ${log.event}` }))

  return {
    id: `case-${seed.toString(36)}`,
    seed,
    title: `Incident ${String(seed % 10000).padStart(4, '0')} // ${host.host}`,
    brief: `A set of authentication and persistence events was recorded against ${host.host}. Identify the source of the intrusion and the exact event that established persistence.`,
    logs,
    timeline: logs
      .slice()
      .sort((a, b) => a.ts.localeCompare(b.ts))
      .map((log) => ({ id: log.id, ts: log.ts, label: log.event, severity: log.severity })),
    suspects: [...new Set([attacker, ...ATTACKER_POOL.filter((ip) => ip !== attacker)])].map((ip) => ip),
    options,
    answer: { suspect: attacker, persistenceEventId: critical.find((log) => log.event.includes('useradd'))?.id ?? critical[0]?.id },
    explanation: `The failed logins from ${attacker} are the noise that hides a successful password login at ${hour}:15. The very next critical action — creating ${persistenceUser} with a shell — is the persistence step. From there the account exfiltrates data to an external relay. The lesson: the successful login after a burst of failures is the pivot, and account creation right after it is the footprint.`,
    triage: [
      `Correlate source ${attacker} across sshd, sudo and audit logs.`,
      `Treat the new account ${persistenceUser} as compromised persistence.`,
      'Check outbound flows immediately after the successful login.',
      'Do not trust only the loudest log line — the critical event is the quiet one.',
    ],
  }
}

function mulberry32Local(seed: number): () => number {
  let a = seed >>> 0
  return function next() {
    a += 0x6d2b79f5
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface FindingCheck {
  suspectOk: boolean
  persistenceOk: boolean
  solved: boolean
}

export function checkFinding(
  incident: ForensicCase,
  finding: { suspect: string; persistenceEventId: string },
): FindingCheck {
  const suspectOk = incident.answer.suspect === finding.suspect
  const persistenceOk = incident.answer.persistenceEventId === finding.persistenceEventId
  return { suspectOk, persistenceOk, solved: suspectOk && persistenceOk }
}

export function severityColor(severity: Severity): string {
  if (severity === 'critical') return 'text-rose-400'
  if (severity === 'warn') return 'text-amber-300'
  return 'text-emerald-300/70'
}
