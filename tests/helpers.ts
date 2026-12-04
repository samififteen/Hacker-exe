import type { TerminalBridge } from '../src/sim/terminal'

export function makeBridge(): TerminalBridge & { facts: string[]; themes: string[] } {
  const facts: string[] = []
  const themes: string[] = []
  const bridge = {
    facts,
    themes,
    addFact(fact: string) {
      if (!facts.includes(fact)) facts.push(fact)
    },
    addFacts(list: string[]) {
      list.forEach((fact) => bridge.addFact(fact))
    },
    runCommand() {},
    setTheme(theme: string) {
      themes.push(theme)
    },
  }
  return bridge
}

export function textOf(result: { lines: { text: string }[] }): string {
  return result.lines.map((line) => line.text).join('\n')
}
