import { uid } from '../lib/random'
import type { ActivityKind, GameState } from '../lib/types'
import { ACHIEVEMENTS, ACHIEVEMENT_MAP } from './achievements'
import { MISSIONS } from './missions'
import type { MissionPuzzle } from './crypto'

export const SAVE_VERSION = 1

export function defaultState(forensicsSeed = Math.floor(Math.random() * 1_000_000_000)): GameState {
  return {
    version: SAVE_VERSION,
    player: { handle: 'ghost', createdAt: Date.now(), xp: 0 },
    facts: [],
    missions: {},
    achievements: [],
    solvedPuzzles: [],
    settings: { sound: true, effects: true, crt: true, theme: 'green', fontSize: 14 },
    activity: [
      {
        id: uid('act'),
        kind: 'info',
        text: 'Simulation booted. Awaiting operator.',
        at: Date.now(),
      },
    ],
    stats: { commandsRun: 0, puzzlesSolved: 0, terminalsOpened: 1 },
    forensicsSeed,
  }
}

export interface AdvanceResult {
  state: GameState
  xpGained: number
  objectives: string[]
  completedMissions: string[]
  unlockedAchievements: string[]
}

function activityEntry(kind: ActivityKind, text: string) {
  return { id: uid('act'), kind, text, at: Date.now() }
}

/**
 * Adds facts, then resolves objective XP, mission completion and achievements
 * to a fixed point. Pure: returns a brand new state.
 */
export function advance(state: GameState, incoming: string[]): AdvanceResult {
  let facts = Array.from(new Set([...state.facts, ...incoming]))
  const missions = { ...state.missions }
  const achievements = [...state.achievements]
  const solvedPuzzles = [...state.solvedPuzzles]
  const activity = [...state.activity]
  const objectives: string[] = []
  const completedMissions: string[] = []
  const unlockedAchievements: string[] = []
  let xp = state.player.xp
  let stats = { ...state.stats }

  const awarded = new Set<string>()
  for (const mission of MISSIONS) {
    for (const objective of mission.objectives) {
      if (objective.requires.every((fact) => state.facts.includes(fact))) {
        awarded.add(`${mission.id}:${objective.id}`)
      }
    }
  }

  if (incoming.some((fact) => !state.facts.includes(fact))) {
    stats = { ...stats }
  }

  let changed = true
  let guard = 0
  while (changed && guard < 8) {
    guard += 1
    changed = false

    for (const mission of MISSIONS) {
      for (const objective of mission.objectives) {
        const key = `${mission.id}:${objective.id}`
        if (awarded.has(key)) continue
        if (!objective.requires.every((fact) => facts.includes(fact))) continue
        awarded.add(key)
        xp += objective.xp
        objectives.push(key)
        activity.push(activityEntry('xp', `+${objective.xp} XP · ${mission.codename}: ${objective.label}`))
        changed = true
      }

      const complete = mission.objectives.every((objective) =>
        objective.requires.every((fact) => facts.includes(fact)),
      )
      if (complete && !missions[mission.id]?.completed) {
        missions[mission.id] = { completed: true, completedAt: Date.now() }
        xp += mission.completionXp
        completedMissions.push(mission.id)
        activity.push(
          activityEntry('success', `MISSION COMPLETE · ${mission.title} (+${mission.completionXp} XP)`),
        )
        const fact = `mission:${mission.id}:complete`
        if (!facts.includes(fact)) facts = [...facts, fact]
        changed = true
      }
    }
  }

  let candidate: GameState = {
    ...state,
    facts,
    missions,
    achievements,
    solvedPuzzles,
    activity,
    stats,
    player: { ...state.player, xp },
  }

  let achievementChanged = true
  let achievementGuard = 0
  while (achievementChanged && achievementGuard < 8) {
    achievementGuard += 1
    achievementChanged = false
    for (const achievement of ACHIEVEMENTS) {
      if (achievements.includes(achievement.id)) continue
      if (!achievement.check(candidate)) continue
      achievements.push(achievement.id)
      unlockedAchievements.push(achievement.id)
      xp += achievement.xp
      activity.push(activityEntry('success', `ACHIEVEMENT · ${achievement.name} (+${achievement.xp} XP)`))
      candidate = { ...candidate, player: { ...candidate.player, xp } }
      achievementChanged = true
    }
  }

  const next: GameState = {
    ...candidate,
    achievements,
    player: { ...candidate.player, xp },
    activity: activity.slice(-80),
  }

  return {
    state: next,
    xpGained: xp - state.player.xp,
    objectives,
    completedMissions,
    unlockedAchievements,
  }
}

export function recordCommand(state: GameState): GameState {
  const bumped: GameState = {
    ...state,
    stats: { ...state.stats, commandsRun: state.stats.commandsRun + 1 },
  }
  return advance(bumped, []).state
}

export function recordTerminalOpened(state: GameState): GameState {
  const bumped: GameState = {
    ...state,
    stats: { ...state.stats, terminalsOpened: state.stats.terminalsOpened + 1 },
  }
  return advance(bumped, []).state
}

export function solvePuzzle(state: GameState, puzzle: MissionPuzzle, via = 'lab'): GameState {
  if (state.solvedPuzzles.includes(puzzle.id)) return state
  const withPuzzle: GameState = {
    ...state,
    solvedPuzzles: [...state.solvedPuzzles, puzzle.id],
    stats: { ...state.stats, puzzlesSolved: state.stats.puzzlesSolved + 1 },
    player: { ...state.player, xp: state.player.xp + puzzle.xp },
    activity: [
      ...state.activity,
      activityEntry('success', `PUZZLE SOLVED · ${puzzle.title} (${via}, +${puzzle.xp} XP)`),
    ],
  }
  return advance(withPuzzle, [puzzle.fact]).state
}

export function markPuzzleSolved(state: GameState, challengeId: string, xp = 30): GameState {
  if (state.solvedPuzzles.includes(challengeId)) return state
  const withPuzzle: GameState = {
    ...state,
    solvedPuzzles: [...state.solvedPuzzles, challengeId],
    stats: { ...state.stats, puzzlesSolved: state.stats.puzzlesSolved + 1 },
    player: { ...state.player, xp: state.player.xp + xp },
    activity: [...state.activity, activityEntry('success', `PRACTICE SOLVED · ${challengeId} (+${xp} XP)`)],
  }
  return advance(withPuzzle, []).state
}

export function achievementById(id: string) {
  return ACHIEVEMENT_MAP[id]
}

export function mergeSave(raw: unknown): GameState {
  const base = defaultState()
  if (!raw || typeof raw !== 'object') return base
  const candidate = raw as Partial<GameState>
  return {
    ...base,
    ...candidate,
    player: { ...base.player, ...(candidate.player ?? {}) },
    settings: { ...base.settings, ...(candidate.settings ?? {}) },
    stats: { ...base.stats, ...(candidate.stats ?? {}) },
    facts: Array.isArray(candidate.facts) ? candidate.facts : base.facts,
    achievements: Array.isArray(candidate.achievements) ? candidate.achievements : base.achievements,
    solvedPuzzles: Array.isArray(candidate.solvedPuzzles) ? candidate.solvedPuzzles : base.solvedPuzzles,
    missions: candidate.missions ?? base.missions,
    activity: Array.isArray(candidate.activity) ? candidate.activity.slice(-80) : base.activity,
    version: SAVE_VERSION,
  }
}
