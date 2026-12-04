import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { GameState, Settings, ThemeId } from '../lib/types'
import {
  advance,
  defaultState,
  mergeSave,
  recordCommand,
  recordTerminalOpened,
  solvePuzzle as solvePuzzleState,
  markPuzzleSolved,
} from '../sim/engine'
import type { MissionPuzzle } from '../sim/crypto'
import { playUnlock, setSoundEnabled } from '../lib/sound'

const STORAGE_KEY = 'hacker.exe.save.v1'

function loadState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    return mergeSave(JSON.parse(raw))
  } catch {
    return defaultState()
  }
}

interface GameContextValue {
  state: GameState
  addFact: (fact: string) => void
  addFacts: (facts: string[]) => void
  runCommand: () => void
  solvePuzzle: (puzzle: MissionPuzzle) => void
  solvePractice: (challengeId: string, xp?: number) => void
  openTerminal: () => void
  updateSettings: (patch: Partial<Settings>) => void
  setTheme: (theme: ThemeId) => void
  resetProgress: () => void
  exportSave: () => string
}

const GameContext = createContext<GameContextValue | null>(null)

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(loadState)
  const stateRef = useRef(state)
  stateRef.current = state
  const knownAchievements = useRef<Set<string>>(new Set(state.achievements))

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage can be unavailable (private mode). The simulation still runs.
    }
  }, [state])

  useEffect(() => {
    setSoundEnabled(state.settings.sound)
  }, [state.settings.sound])

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('theme-green', 'theme-amber', 'theme-cyan', 'theme-purple', 'theme-ice')
    root.classList.add(`theme-${state.settings.theme}`)
    root.classList.toggle('no-effects', !state.settings.effects)
    root.classList.toggle('no-crt', !state.settings.crt)
    root.style.setProperty('--term-size', `${state.settings.fontSize}px`)
  }, [state.settings.theme, state.settings.effects, state.settings.crt, state.settings.fontSize])

  useEffect(() => {
    if (!state.settings.sound) return
    const newOnes = state.achievements.filter((id) => !knownAchievements.current.has(id))
    if (newOnes.length > 0) playUnlock()
    knownAchievements.current = new Set(state.achievements)
  }, [state.achievements, state.settings.sound])

  const addFacts = useCallback((facts: string[]) => {
    if (facts.length === 0) return
    setState((current) => advance(current, facts).state)
  }, [])

  const addFact = useCallback(
    (fact: string) => {
      setState((current) => advance(current, [fact]).state)
    },
    [],
  )

  const runCommand = useCallback(() => {
    setState((current) => recordCommand(current))
  }, [])

  const solvePuzzle = useCallback((puzzle: MissionPuzzle) => {
    setState((current) => solvePuzzleState(current, puzzle))
  }, [])

  const solvePractice = useCallback((challengeId: string, xp = 30) => {
    setState((current) => markPuzzleSolved(current, challengeId, xp))
  }, [])

  const openTerminal = useCallback(() => {
    setState((current) => recordTerminalOpened(current))
  }, [])

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((current) => ({
      ...current,
      settings: { ...current.settings, ...patch },
    }))
  }, [])

  const setTheme = useCallback((theme: string) => {
    const valid: ThemeId[] = ['green', 'amber', 'cyan', 'purple', 'ice']
    if (!valid.includes(theme as ThemeId)) return
    setState((current) => ({
      ...current,
      settings: { ...current.settings, theme: theme as ThemeId },
    }))
  }, [])

  const resetProgress = useCallback(() => {
    const fresh = defaultState()
    setState((current) => ({ ...fresh, settings: current.settings }))
    knownAchievements.current = new Set()
  }, [])

  const exportSave = useCallback(() => JSON.stringify(stateRef.current, null, 2), [])

  const value = useMemo<GameContextValue>(
    () => ({
      state,
      addFact,
      addFacts,
      runCommand,
      solvePuzzle,
      solvePractice,
      openTerminal,
      updateSettings,
      setTheme,
      resetProgress,
      exportSave,
    }),
    [state, addFact, addFacts, runCommand, solvePuzzle, solvePractice, openTerminal, updateSettings, setTheme, resetProgress, exportSave],
  )

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>
}

export function useGame(): GameContextValue {
  const context = useContext(GameContext)
  if (!context) throw new Error('useGame must be used inside GameProvider')
  return context
}
