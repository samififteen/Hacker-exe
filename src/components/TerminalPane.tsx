import { useEffect, useRef } from 'react'
import { Terminal as XTerm } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import '@xterm/xterm/css/xterm.css'
import type { TerminalBridge, TerminalSession, Tone } from '../sim/terminal'
import type { ThemeId } from '../lib/types'
import { playEnter, playKey } from '../lib/sound'

const ANSI: Record<Tone, number> = {
  green: 46,
  cyan: 51,
  purple: 141,
  red: 203,
  yellow: 220,
  dim: 244,
  white: 255,
}

const ACCENTS: Record<ThemeId, string> = {
  green: '#39ff14',
  amber: '#fbbf24',
  cyan: '#22d3ee',
  purple: '#c084fc',
  ice: '#94d2ff',
}

interface Props {
  session: TerminalSession
  bridge: TerminalBridge
  theme: ThemeId
  fontSize: number
  sound: boolean
  onExit?: () => void
}

export function TerminalPane({ session, bridge, theme, fontSize, sound, onExit }: Props) {
  const hostRef = useRef<HTMLDivElement>(null)
  const termRef = useRef<XTerm | null>(null)
  const fitRef = useRef<FitAddon | null>(null)
  const bridgeRef = useRef(bridge)
  const soundRef = useRef(sound)
  const exitRef = useRef(onExit)

  useEffect(() => {
    bridgeRef.current = bridge
  }, [bridge])

  useEffect(() => {
    soundRef.current = sound
  }, [sound])

  useEffect(() => {
    exitRef.current = onExit
  }, [onExit])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const term = new XTerm({
      cursorBlink: true,
      cursorStyle: 'bar',
      fontFamily: '"JetBrains Mono", "IBM Plex Mono", ui-monospace, monospace',
      fontSize,
      lineHeight: 1.2,
      letterSpacing: 0,
      scrollback: 3000,
      allowTransparency: true,
      convertEol: false,
      theme: {
        background: '#05080900',
        foreground: '#d7f7e6',
        cursor: ACCENTS[theme],
        selectionBackground: `${ACCENTS[theme]}44`,
        black: '#040608',
        brightBlack: '#4b5a55',
        green: ACCENTS[theme],
        brightGreen: ACCENTS[theme],
        cyan: '#22d3ee',
        yellow: '#fbbf24',
        red: '#fb7185',
        white: '#e8fff4',
      },
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.open(host)
    termRef.current = term
    fitRef.current = fit

    const prompt = () => `\x1b[38;5;${ANSI.green}m${session.prompt()}\x1b[0m`
    const colorize = (text: string, tone: Tone = 'white') => `\x1b[38;5;${ANSI[tone]}m${text}\x1b[0m`

    let buffer = ''
    let cursor = 0
    let historyIndex = -1
    let ended = false
    let disposed = false

    const writeLines = (lines: { text: string; tone?: Tone }[]) => {
      for (const line of lines) {
        if (line.text === '') {
          term.write('\r\n')
          continue
        }
        line.text.split('\n').forEach((part) => {
          term.write(`${colorize(part, line.tone ?? 'white')}\r\n`)
        })
      }
    }

    const render = () => {
      term.write('\r\x1b[2K')
      term.write(prompt())
      term.write(buffer)
      if (cursor < buffer.length) term.write(`\x1b[${buffer.length - cursor}D`)
    }

    const newPrompt = () => {
      if (ended) return
      term.write('\r\n')
      writeLines([])
      buffer = ''
      cursor = 0
      historyIndex = -1
      render()
      term.focus()
    }

    const showBanner = () => {
      term.writeln(colorize('HACKER.EXE // simulated shell v3.14', 'green'))
      term.writeln(colorize('All commands run against an internal fictional environment.', 'dim'))
      term.writeln(colorize('Type `help` for the allowlisted registry. Tab completes, ↑/↓ walks history.', 'dim'))
      term.writeln('')
    }

    const submit = () => {
      term.write('\r\n')
      if (buffer.trim()) {
        session.bridge = bridgeRef.current
        if (soundRef.current) playEnter()
        const result = session.execute(buffer)
        if (result.clear) {
          term.clear()
          term.write('\x1b[H')
        } else {
          writeLines(result.lines)
        }
        if (result.exit) {
          ended = true
          exitRef.current?.()
          return
        }
      }
      buffer = ''
      cursor = 0
      historyIndex = -1
      render()
      term.focus()
    }

    const dispose = term.onData((data) => {
      if (ended) return
      if (data === '\r') {
        submit()
        return
      }
      if (data === '\u007f') {
        if (cursor > 0) {
          buffer = buffer.slice(0, cursor - 1) + buffer.slice(cursor)
          cursor -= 1
          render()
        }
        return
      }
      if (data === '\t') {
        session.bridge = bridgeRef.current
        const completion = session.completeLine(buffer)
        if (completion.candidates.length > 1 && completion.line === buffer) {
          term.write('\r\n')
          term.writeln(colorize(completion.candidates.join('   '), 'dim'))
          render()
        } else {
          buffer = completion.line
          cursor = buffer.length
          render()
        }
        return
      }
      if (data === '\u0003') {
        term.write('^C\r\n')
        buffer = ''
        cursor = 0
        render()
        return
      }
      if (data === '\u000c') {
        term.clear()
        term.write('\x1b[H')
        render()
        return
      }
      if (data === '\u001b[A' || data === '\u001b[B') {
        const history = session.history
        if (history.length === 0) return
        if (data === '\u001b[A') historyIndex = historyIndex < 0 ? history.length - 1 : Math.max(0, historyIndex - 1)
        else historyIndex = Math.min(history.length, historyIndex + 1)
        buffer = historyIndex >= history.length ? '' : history[historyIndex]
        cursor = buffer.length
        render()
        return
      }
      if (data === '\u001b[C') {
        if (cursor < buffer.length) {
          cursor += 1
          term.write('\x1b[C')
        }
        return
      }
      if (data === '\u001b[D') {
        if (cursor > 0) {
          cursor -= 1
          term.write('\x1b[D')
        }
        return
      }
      if (data === '\u001b[H' || data === '\u0001') {
        cursor = 0
        render()
        return
      }
      if (data === '\u001b[F' || data === '\u0005') {
        cursor = buffer.length
        render()
        return
      }
      if (data.startsWith('\u001b')) return
      const printable = data.replace(/[\u0000-\u001f\u007f]/g, '')
      if (!printable) return
      if (soundRef.current) playKey()
      buffer = buffer.slice(0, cursor) + printable + buffer.slice(cursor)
      cursor += printable.length
      render()
    })

    const focusHandler = () => term.focus()
    host.addEventListener('pointerdown', focusHandler)

    const resize = () => {
      if (disposed || !term.element) return
      // xterm throws if it is fitted before its viewport has measurable size.
      if (host.clientWidth < 20 || host.clientHeight < 20) return
      try {
        fit.fit()
      } catch {
        /* container may be hidden while minimised */
      }
    }
    const raf = requestAnimationFrame(() => {
      resize()
      showBanner()
      render()
      if (document.activeElement === document.body) term.focus()
    })
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    window.addEventListener('resize', resize)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('resize', resize)
      host.removeEventListener('pointerdown', focusHandler)
      dispose.dispose()
      term.dispose()
      termRef.current = null
      fitRef.current = null
    }
    // The terminal instance lives for the lifetime of the session window.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session])

  useEffect(() => {
    const term = termRef.current
    if (!term) return
    term.options.fontSize = fontSize
    term.options.theme = {
      ...term.options.theme,
      cursor: ACCENTS[theme],
      selectionBackground: `${ACCENTS[theme]}44`,
      green: ACCENTS[theme],
      brightGreen: ACCENTS[theme],
    }
    try {
      fitRef.current?.fit()
    } catch {
      /* ignore */
    }
  }, [fontSize, theme])

  return <div ref={hostRef} className="h-full w-full overflow-hidden bg-[#050809]" data-testid="terminal-pane" />
}
