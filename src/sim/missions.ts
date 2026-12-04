import type { Difficulty } from '../lib/types'

export interface Objective {
  id: string
  label: string
  requires: string[]
  xp: number
  hint?: string
}

export interface MissionReport {
  question: string
  answer: string
  hint: string
}

export interface Mission {
  id: string
  order: number
  title: string
  codename: string
  difficulty: Difficulty
  brief: string
  story: string
  objectives: Objective[]
  completionXp: number
  hints: string[]
  report: MissionReport
  accent: string
}

export const MISSIONS: Mission[] = [
  {
    id: 'm1',
    order: 1,
    title: 'The Forgotten Server',
    codename: 'COLD BOOT',
    difficulty: 'Beginner',
    brief: 'A fictional company lost the keys to its own test server. Map the perimeter, find the legacy node and get back in.',
    story:
      'Northwind Labs decommissioned a test environment and then forgot it was still routing. Their analyst noticed the DB still answers on 10.0.4.0/24 but the recovery phrase is locked behind an old cipher. You have the simulation, the logs, and a terminal. No real packets leave this machine.',
    objectives: [
      { id: 'scan', label: 'Map the perimeter subnet 10.0.4.0/24', requires: ['scan:10.0.4.0/24'], xp: 25, hint: 'scan 10.0.4.0/24' },
      { id: 'inspect', label: 'Inspect the legacy database db-01', requires: ['inspect:db-01'], xp: 25, hint: 'inspect db-01' },
      { id: 'cipher', label: 'Recover the recovery phrase in the Cipher Lab', requires: ['puzzle:m1-password'], xp: 50 },
      { id: 'connect', label: 'Authenticate to db-01', requires: ['connect:db-01'], xp: 50, hint: 'connect db-01 --password <phrase>' },
      { id: 'report', label: 'Submit the mission report', requires: ['report:m1'], xp: 100 },
    ],
    completionXp: 150,
    hints: [
      'Start with `scan 10.0.4.0/24`.',
      'Read /home/ghost/notes.txt and /etc/recovery.notice.',
      'The recovery phrase is a Caesar shift 4 cipher in the Cipher Lab.',
    ],
    report: {
      question: 'Which service port is exposed on db-01 and used by the forgotten application?',
      answer: '5432',
      hint: 'The inspect output lists it next to postgresql.',
    },
    accent: '#39ff14',
  },
  {
    id: 'm2',
    order: 2,
    title: 'The Encrypted Archive',
    codename: 'SEALED ROOM',
    difficulty: 'Beginner',
    brief: 'An encrypted archive sits inside the simulated filesystem. Find it, read its metadata, break the envelope.',
    story:
      'Inside the vault is a memo nobody meant to keep. The key is not stolen — it was encoded and left next to the lock. Recover it, decrypt the archive, and learn why encoding is not encryption.',
    objectives: [
      { id: 'index', label: 'Read the vault manifest', requires: ['read:/var/vault/README.md'], xp: 25, hint: 'cat /var/vault/README.md' },
      { id: 'metadata', label: 'Analyze archive.enc metadata', requires: ['analyze:/var/vault/archive.enc'], xp: 25, hint: 'analyze /var/vault/archive.enc' },
      { id: 'key', label: 'Decode the base64 key envelope', requires: ['puzzle:m2-key'], xp: 50 },
      { id: 'decrypt', label: 'Decrypt the archive', requires: ['decrypt:/var/vault/archive.enc'], xp: 75, hint: 'decrypt /var/vault/archive.enc <key>' },
      { id: 'report', label: 'Submit the mission report', requires: ['report:m2'], xp: 100 },
    ],
    completionXp: 180,
    hints: [
      'Look in /var/vault. `ls /var/vault` then `cat /var/vault/README.md`.',
      'base64 is a reversible encoding. The Cipher Lab decodes it instantly.',
      'The key appears in key.b64 — decode, then use the decrypt command.',
    ],
    report: {
      question: 'Which external IP is the ghost relay beaconing to? (from the recovered memo)',
      answer: '172.31.9.13',
      hint: 'Re-read the memo printed by the decrypt command.',
    },
    accent: '#22d3ee',
  },
  {
    id: 'm3',
    order: 3,
    title: 'Operation Ghost Signal',
    codename: 'DEAD AIR',
    difficulty: 'Intermediate',
    brief: 'A signal is hiding in the sensor mesh. Separate it from the noise, trace it, and write it up.',
    story:
      'The sensor mesh emits a documented heartbeat. Something else emits almost the same packet — but with jitter, a different SNI and an eastward flow. Find the relay, trace the exit, and identify what makes it anomalous.',
    objectives: [
      { id: 'scan', label: 'Scan the sensor mesh 10.0.9.0/24', requires: ['scan:10.0.9.0/24'], xp: 25, hint: 'scan 10.0.9.0/24' },
      { id: 'logs', label: 'Review the network logs', requires: ['logs:net'], xp: 25, hint: 'logs --net' },
      { id: 'beacon', label: 'Analyze the beacon pattern', requires: ['analyze:beacon'], xp: 50, hint: 'analyze beacon' },
      { id: 'trace', label: 'Trace the signal to 172.31.9.13', requires: ['trace:172.31.9.13'], xp: 75, hint: 'trace 172.31.9.13' },
      { id: 'relay', label: 'Inspect the ghost relay', requires: ['inspect:ghost-relay'], xp: 25 },
      { id: 'report', label: 'Submit the mission report', requires: ['report:m3'], xp: 100 },
    ],
    completionXp: 220,
    hints: [
      'Compare `logs --net` with the sensor heartbeat. Jitter is the tell.',
      '`analyze beacon` names the port and the destination.',
      'Tracing requires the mesh scan first. Then `trace 172.31.9.13`.',
    ],
    report: {
      question: 'Which TCP port does the ghost beacon use?',
      answer: '8443',
      hint: 'It appears in the net log and in the relay service list.',
    },
    accent: '#a855f7',
  },
  {
    id: 'm4',
    order: 4,
    title: 'Digital Forensics',
    codename: 'COLD TRAIL',
    difficulty: 'Advanced',
    brief: 'Reconstruct a fictional breach. Read the logs, order the timeline and name the source.',
    story:
      'The auth logs show a night nobody wants to talk about. The Forensics Lab generates a consistent incident from a seed: timestamps, failed logins, a persistence step. Your job is to sort signal from noise and submit the correct source and event.',
    objectives: [
      { id: 'logs', label: 'Read the authentication log', requires: ['logs:auth'], xp: 25, hint: 'logs --auth' },
      { id: 'case', label: 'Solve the generated incident in the Forensics Lab', requires: ['forensics:case-solved'], xp: 100 },
      { id: 'timeline', label: 'Reconstruct the event timeline', requires: ['forensics:timeline'], xp: 50 },
      { id: 'report', label: 'Submit the incident report', requires: ['report:m4'], xp: 100 },
    ],
    completionXp: 280,
    hints: [
      'Open the Forensics Lab and study the anomaly severity column.',
      'The earliest critical event is the breach, not the noisy brute force.',
      'Order events by timestamp before you commit to a narrative.',
    ],
    report: {
      question: 'Which internal IP appears as the source of the repeated failed root logins in /var/log/auth.log?',
      answer: '10.0.4.99',
      hint: 'Scroll the 03:14 entries in the auth log.',
    },
    accent: '#fbbf24',
  },
  {
    id: 'm5',
    order: 5,
    title: 'The Final Protocol',
    codename: 'GHOST PROTOCOL',
    difficulty: 'Expert',
    brief: 'Every thread leads to the mirror core. Bring recon, crypto, signal analysis and forensics together.',
    story:
      'The mirror core kept what the perimeter forgot: the archive key, the relay records, the phantom passphrase. Reach 10.0.0.0/24, authenticate to core-01, decrypt the final vault, and close the case without touching anything real.',
    objectives: [
      { id: 'legacy', label: 'Complete all four prior protocols', requires: ['mission:m1:complete', 'mission:m2:complete', 'mission:m3:complete', 'mission:m4:complete'], xp: 50 },
      { id: 'scan', label: 'Map the mirror core subnet 10.0.0.0/24', requires: ['scan:10.0.0.0/24'], xp: 25, hint: 'scan 10.0.0.0/24' },
      { id: 'inspect', label: 'Inspect the mirror core core-01', requires: ['inspect:core-01'], xp: 50 },
      { id: 'cipher', label: 'Decode the phantom Vigenère passphrase', requires: ['puzzle:m5-passphrase'], xp: 120 },
      { id: 'vault', label: 'Decrypt /ghost/final.vault', requires: ['decrypt:/ghost/final.vault'], xp: 75, hint: 'decrypt /ghost/final.vault <passphrase>' },
      { id: 'report', label: 'Submit the final report', requires: ['report:m5'], xp: 150 },
    ],
    completionXp: 500,
    hints: [
      'The mirror core appears once the forensics case is closed.',
      'The Vigenère key is "ghost". Decode it in the Cipher Lab.',
      'The final vault wants the passphrase, not a hash.',
    ],
    report: {
      question: 'What is the hostname of the mirror core machine?',
      answer: 'core-01',
      hint: 'It is the host with the phantom-core service.',
    },
    accent: '#fb7185',
  },
]

export const MISSION_MAP: Record<string, Mission> = Object.fromEntries(MISSIONS.map((m) => [m.id, m]))

export const MISSION_IDS = MISSIONS.map((mission) => mission.id)

export function getMission(id: string): Mission | undefined {
  return MISSION_MAP[id]
}

export function objectiveDone(objective: Objective, facts: readonly string[]): boolean {
  return objective.requires.every((fact) => facts.includes(fact))
}

export function completedObjectives(mission: Mission, facts: readonly string[]): string[] {
  return mission.objectives.filter((objective) => objectiveDone(objective, facts)).map((o) => o.id)
}

export function allObjectivesDone(mission: Mission, facts: readonly string[]): boolean {
  return mission.objectives.every((objective) => objectiveDone(objective, facts))
}

export interface MissionView {
  mission: Mission
  unlocked: boolean
  completed: boolean
  done: string[]
  progress: number
  objectivesLeft: number
  nextObjective: Objective | null
}

export function missionView(
  mission: Mission,
  facts: readonly string[],
  completedMissions: Record<string, { completed: boolean }>,
): MissionView {
  const done = completedObjectives(mission, facts)
  const previous = MISSIONS.filter((m) => m.order < mission.order)
  const unlocked = mission.order === 1 || previous.every((m) => completedMissions[m.id]?.completed)
  return {
    mission,
    unlocked,
    completed: Boolean(completedMissions[mission.id]?.completed),
    done,
    progress: (done.length / mission.objectives.length) * 100,
    objectivesLeft: mission.objectives.length - done.length,
    nextObjective: mission.objectives.find((objective) => !objectiveDone(objective, facts)) ?? null,
  }
}

export function missionViews(
  facts: readonly string[],
  completedMissions: Record<string, { completed: boolean }>,
): MissionView[] {
  return MISSIONS.map((mission) => missionView(mission, facts, completedMissions))
}

export function checkReport(mission: Mission, input: string): boolean {
  return mission.report.answer.trim().toLowerCase() === input.trim().toLowerCase()
}
