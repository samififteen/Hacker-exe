import type { GameState } from '../lib/types'
import { RANKS, rankFor } from './progression'

export interface Achievement {
  id: string
  name: string
  description: string
  icon: string
  xp: number
  secret?: boolean
  check: (state: GameState) => boolean
}

const has = (state: GameState, fact: string) => state.facts.includes(fact)
const completed = (state: GameState, id: string) => Boolean(state.missions[id]?.completed)

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-contact',
    name: 'First Contact',
    description: 'Run your first command in the simulated terminal.',
    icon: 'terminal',
    xp: 25,
    check: (s) => s.stats.commandsRun > 0,
  },
  {
    id: 'cartographer',
    name: 'Cartographer',
    description: 'Scan a fictional subnet and map its hosts.',
    icon: 'network',
    xp: 40,
    check: (s) => s.facts.some((f) => f.startsWith('scan:')),
  },
  {
    id: 'cipher-initiate',
    name: 'Cipher Initiate',
    description: 'Solve any puzzle in the cryptography lab.',
    icon: 'key',
    xp: 50,
    check: (s) => s.solvedPuzzles.length >= 1,
  },
  {
    id: 'decoder',
    name: 'Decoder Ring',
    description: 'Solve five puzzles across missions and practice.',
    icon: 'binary',
    xp: 120,
    check: (s) => s.solvedPuzzles.length >= 5,
  },
  {
    id: 'archivist',
    name: 'Archivist',
    description: 'Open the sealed archive and read the ghost memo.',
    icon: 'archive',
    xp: 80,
    check: (s) => has(s, 'decrypt:/var/vault/archive.enc'),
  },
  {
    id: 'ghost-in-the-wire',
    name: 'Ghost in the Wire',
    description: 'Trace the external ghost relay to its source.',
    icon: 'radio',
    xp: 90,
    check: (s) => has(s, 'trace:172.31.9.13'),
  },
  {
    id: 'forensic-eye',
    name: 'Forensic Eye',
    description: 'Reconstruct a generated incident timeline correctly.',
    icon: 'search',
    xp: 120,
    check: (s) => has(s, 'forensics:case-solved'),
  },
  {
    id: 'protocol-zero',
    name: 'Protocol Zero',
    description: 'Complete your first mission.',
    icon: 'shield',
    xp: 60,
    check: (s) => Object.values(s.missions).some((m) => m.completed),
  },
  {
    id: 'five-protocols',
    name: 'Five Protocols',
    description: 'Complete every mission in the campaign.',
    icon: 'trophy',
    xp: 300,
    check: (s) => ['m1', 'm2', 'm3', 'm4', 'm5'].every((id) => completed(s, id)),
  },
  {
    id: 'night-owl',
    name: 'Night Owl',
    description: 'Run fifty simulated commands on the workstation.',
    icon: 'moon',
    xp: 100,
    check: (s) => s.stats.commandsRun >= 50,
  },
  {
    id: 'hidden-file',
    name: 'Some Things Are Meant To Be Found',
    description: 'Read the hidden ghost key with ls -a.',
    icon: 'eye',
    xp: 75,
    secret: true,
    check: (s) => has(s, 'read:/home/ghost/.ghost.key'),
  },
  {
    id: 'ghost-protocol',
    name: 'Ghost Protocol',
    description: 'Reach the highest rank in the simulation.',
    icon: 'ghost',
    xp: 250,
    secret: true,
    check: (s) => rankFor(s.player.xp).name === RANKS[RANKS.length - 1].name,
  },
]

export const ACHIEVEMENT_MAP: Record<string, Achievement> = Object.fromEntries(
  ACHIEVEMENTS.map((achievement) => [achievement.id, achievement]),
)

export function unlockedAchievements(state: GameState): Achievement[] {
  return ACHIEVEMENTS.filter((achievement) => state.achievements.includes(achievement.id))
}

export function achievementScore(state: GameState): number {
  return unlockedAchievements(state).reduce((sum, achievement) => sum + achievement.xp, 0)
}
