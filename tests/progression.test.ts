import { describe, expect, it } from 'vitest'
import { advance, defaultState, markPuzzleSolved, recordCommand, solvePuzzle } from '../src/sim/engine'
import { levelFor, levelProgress, rankFor, RANKS } from '../src/sim/progression'
import { MISSION_PUZZLES } from '../src/sim/crypto'
import { MISSIONS, checkReport, missionView } from '../src/sim/missions'

const M1_FACTS = ['scan:10.0.4.0/24', 'inspect:db-01', 'puzzle:m1-password', 'connect:db-01', 'report:m1']

describe('ranks and levels', () => {
  it('maps XP to ranks at documented thresholds', () => {
    expect(rankFor(0).name).toBe('Script Kiddie')
    expect(rankFor(250).name).toBe('Terminal Explorer')
    expect(rankFor(1600).name).toBe('Security Specialist')
    expect(rankFor(999999).name).toBe('Ghost Protocol')
    expect(RANKS).toHaveLength(7)
  })

  it('advances levels every 250 XP', () => {
    expect(levelFor(0)).toBe(1)
    expect(levelFor(249)).toBe(1)
    expect(levelFor(250)).toBe(2)
    expect(levelProgress(260).intoLevel).toBe(10)
  })
})

describe('progression engine', () => {
  it('awards the first command achievement exactly once', () => {
    const state = recordCommand(defaultState(1))
    expect(state.stats.commandsRun).toBe(1)
    expect(state.achievements).toContain('first-contact')
    const again = recordCommand(state)
    expect(again.achievements.filter((id) => id === 'first-contact')).toHaveLength(1)
    expect(again.player.xp).toBe(state.player.xp)
  })

  it('completes mission one once all evidence exists', () => {
    let state = defaultState(2)
    const scan = advance(state, ['scan:10.0.4.0/24'])
    expect(scan.state.missions.m1).toBeUndefined()
    expect(scan.objectives).toContain('m1:scan')

    state = advance(state, M1_FACTS).state
    expect(state.missions.m1?.completed).toBe(true)
    expect(state.facts).toContain('mission:m1:complete')
    expect(state.achievements).toContain('cartographer')
    expect(state.achievements).toContain('protocol-zero')

    // Re-advancing does not double-pay mission completion.
    const xpAfter = state.player.xp
    const replayed = advance(state, []).state
    expect(replayed.player.xp).toBe(xpAfter)
  })

  it('awards puzzle XP and facts only on the first solve', () => {
    const puzzle = MISSION_PUZZLES[0]
    const base = defaultState(3)
    const solved = solvePuzzle(base, puzzle)
    expect(solved.solvedPuzzles).toContain(puzzle.id)
    expect(solved.facts).toContain(puzzle.fact)
    expect(solved.player.xp).toBeGreaterThan(base.player.xp)
    expect(solved.achievements).toContain('cipher-initiate')

    const repeated = solvePuzzle(solved, puzzle)
    expect(repeated).toBe(solved)
  })

  it('counts practice solves for achievements', () => {
    let state = defaultState(4)
    for (let index = 0; index < 5; index += 1) state = markPuzzleSolved(state, `practice-${index}`, 30)
    expect(state.stats.puzzlesSolved).toBe(5)
    expect(state.achievements).toContain('decoder')
  })

  it('unlocks mission five only after the chain', () => {
    const m5 = MISSIONS.find((mission) => mission.id === 'm5')!
    const locked = missionView(m5, [], {})
    expect(locked.unlocked).toBe(false)

    const completed = { m1: { completed: true }, m2: { completed: true }, m3: { completed: true }, m4: { completed: true } }
    const unlocked = missionView(m5, [], completed)
    expect(unlocked.unlocked).toBe(true)

    const facts = ['mission:m1:complete', 'mission:m2:complete', 'mission:m3:complete', 'mission:m4:complete']
    const partial = advance(defaultState(5), facts).state
    expect(partial.missions.m5?.completed).toBeFalsy()

    const complete = advance(partial, [
      'scan:10.0.0.0/24',
      'inspect:core-01',
      'puzzle:m5-passphrase',
      'decrypt:/ghost/final.vault',
      'report:m5',
    ]).state
    expect(complete.missions.m5?.completed).toBe(true)
    expect(complete.facts).toContain('mission:m5:complete')
  })

  it('validates report answers case-insensitively', () => {
    const m1 = MISSIONS[0]
    expect(checkReport(m1, '5432')).toBe(true)
    expect(checkReport(m1, ' 5432 ')).toBe(true)
    expect(checkReport(m1, '22')).toBe(false)
  })

  it('merges unknown or partial saves safely', () => {
    const saved = defaultState(9)
    expect(saved.version).toBe(1)
    expect(saved.settings.sound).toBe(true)
    expect(saved.facts).toEqual([])
  })
})
