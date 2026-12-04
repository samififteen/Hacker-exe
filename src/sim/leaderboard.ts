import type { GameState } from '../lib/types'
import { rankFor } from './progression'

export interface LeaderboardRow {
  handle: string
  xp: number
  rank: string
  missions: number
  you?: boolean
}

const RIVALS = [
  { handle: 'n0_signal', xp: 6120, missions: 5 },
  { handle: 'kestrel', xp: 4380, missions: 5 },
  { handle: 'v0idwalker', xp: 3210, missions: 4 },
  { handle: 'pixel_wraith', xp: 2410, missions: 3 },
  { handle: 'hexmoth', xp: 1680, missions: 3 },
  { handle: 'nullbyte', xp: 940, missions: 2 },
  { handle: 'tailspin', xp: 410, missions: 1 },
  { handle: 'lurker_0x00', xp: 120, missions: 0 },
]

export function leaderboard(state: GameState): LeaderboardRow[] {
  const missions = Object.values(state.missions).filter((m) => m.completed).length
  const rows: LeaderboardRow[] = RIVALS.map((rival) => ({
    handle: rival.handle,
    xp: rival.xp,
    rank: rankFor(rival.xp).name,
    missions: rival.missions,
  }))
  rows.push({
    handle: state.player.handle,
    xp: state.player.xp,
    rank: rankFor(state.player.xp).name,
    missions,
    you: true,
  })
  return rows.sort((a, b) => b.xp - a.xp)
}

export function playerPosition(state: GameState): number {
  return leaderboard(state).findIndex((row) => row.you) + 1
}
