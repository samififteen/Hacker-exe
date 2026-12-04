export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert'

export type ThemeId = 'green' | 'amber' | 'cyan' | 'purple' | 'ice'

export interface Player {
  handle: string
  createdAt: number
  xp: number
}

export interface MissionProgress {
  completed: boolean
  completedAt?: number
}

export interface Settings {
  sound: boolean
  effects: boolean
  crt: boolean
  theme: ThemeId
  fontSize: number
}

export type ActivityKind = 'info' | 'success' | 'warn' | 'xp'

export interface ActivityEntry {
  id: string
  kind: ActivityKind
  text: string
  at: number
}

export interface GameStats {
  commandsRun: number
  puzzlesSolved: number
  terminalsOpened: number
}

export interface GameState {
  version: number
  player: Player
  facts: string[]
  missions: Record<string, MissionProgress>
  achievements: string[]
  solvedPuzzles: string[]
  settings: Settings
  activity: ActivityEntry[]
  stats: GameStats
  forensicsSeed: number
}
