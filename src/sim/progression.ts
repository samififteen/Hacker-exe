export interface Rank {
  name: string
  minXp: number
  tagline: string
}

export const RANKS: Rank[] = [
  { name: 'Script Kiddie', minXp: 0, tagline: 'Curious, loud, and one click from disaster.' },
  { name: 'Terminal Explorer', minXp: 250, tagline: 'You can move without breaking things. Mostly.' },
  { name: 'Junior Analyst', minXp: 800, tagline: 'You read logs before you touch anything.' },
  { name: 'Security Specialist', minXp: 1600, tagline: 'Method beats luck.' },
  { name: 'Cyber Operative', minXp: 2600, tagline: 'You think in attack paths.' },
  { name: 'Elite Hacker', minXp: 4000, tagline: 'The perimeter is a suggestion.' },
  { name: 'Ghost Protocol', minXp: 6000, tagline: 'No trace. No packet. No doubt.' },
]

export function rankFor(xp: number): Rank {
  let current = RANKS[0]
  for (const rank of RANKS) if (xp >= rank.minXp) current = rank
  return current
}

export function nextRank(xp: number): Rank | null {
  return RANKS.find((rank) => rank.minXp > xp) ?? null
}

export const XP_PER_LEVEL = 250

export function levelFor(xp: number): number {
  return 1 + Math.floor(xp / XP_PER_LEVEL)
}

export interface LevelProgress {
  level: number
  intoLevel: number
  needed: number
  pct: number
}

export function levelProgress(xp: number): LevelProgress {
  const intoLevel = xp % XP_PER_LEVEL
  return {
    level: levelFor(xp),
    intoLevel,
    needed: XP_PER_LEVEL,
    pct: Math.min(100, (intoLevel / XP_PER_LEVEL) * 100),
  }
}

export function rankProgress(xp: number): { from: number; to: number; pct: number } {
  const current = rankFor(xp)
  const next = nextRank(xp)
  if (!next) return { from: 1, to: 1, pct: 100 }
  const span = next.minXp - current.minXp
  return { from: current.minXp, to: next.minXp, pct: ((xp - current.minXp) / span) * 100 }
}
