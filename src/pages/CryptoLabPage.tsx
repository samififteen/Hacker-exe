import { useMemo, useState } from 'react'
import {
  ArrowLeftRight,
  Binary,
  Check,
  Copy,
  FlaskConical,
  Hash,
  KeyRound,
  Lightbulb,
  LockKeyhole,
  RefreshCw,
  ShieldQuestion,
} from 'lucide-react'
import { useGame } from '../state/game'
import {
  MISSION_PUZZLES,
  checkAnswer,
  identifyHash,
  passwordStrength,
  randomChallenge,
  transform,
  type CipherMode,
  type Challenge,
} from '../sim/crypto'
import { NeonButton, Panel, ProgressBar } from '../components/ui'
import { playError, playSuccess } from '../lib/sound'

type Tab = 'tools' | 'missions' | 'practice'

const METHODS = [
  { id: 'caesar', label: 'Caesar', key: 'Shift', placeholder: '4' },
  { id: 'vigenere', label: 'Vigenère', key: 'Key', placeholder: 'ghost' },
  { id: 'base64', label: 'Base64', key: '', placeholder: '' },
  { id: 'binary', label: 'Binary', key: '', placeholder: '' },
  { id: 'hex', label: 'Hex', key: '', placeholder: '' },
] as const

type MethodId = (typeof METHODS)[number]['id']

export function CryptoLabPage() {
  const { state, solvePuzzle, solvePractice } = useGame()
  const [tab, setTab] = useState<Tab>('tools')

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-[#070c10] px-4 py-3">
        <div className="flex items-center gap-3">
          <FlaskConical className="h-5 w-5 text-accent" />
          <div>
            <div className="text-[10px] uppercase tracking-[0.25em] text-white/35">encodings, ciphers & hashes</div>
            <div className="text-sm font-semibold text-white/85">Cipher Lab</div>
          </div>
        </div>
        <div className="flex gap-1">
          {(['tools', 'missions', 'practice'] as Tab[]).map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={`chip ${
                tab === item ? 'border-accent/50 bg-accent/10 text-accent' : 'border-white/10 text-white/40'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {tab === 'tools' && <ToolsTab />}
      {tab === 'missions' && <MissionTab />}
      {tab === 'practice' && <PracticeTab />}

      <div className="border border-white/10 bg-[#070c10] p-4 text-[11px] leading-relaxed text-white/40">
        <div className="mb-2 flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-cyber-cyan">
          <ShieldQuestion className="h-3.5 w-3.5" /> know the difference
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <span className="text-white/70">Encodings</span> (base64, hex, binary) are reversible by anyone. They
            preserve data, not secrecy.
          </div>
          <div>
            <span className="text-white/70">Hashes</span> are one-way fingerprints. You verify, you do not decode.
            Length hints at the algorithm.
          </div>
          <div>
            <span className="text-white/70">Ciphers/encryption</span> need a key. The classical ciphers here are
            puzzles; real systems use authenticated encryption.
          </div>
        </div>
      </div>
    </div>
  )
}

function ToolsTab() {
  const [method, setMethod] = useState<MethodId>('caesar')
  const [mode, setMode] = useState<CipherMode>('decode')
  const [input, setInput] = useState('RIFYPE-7')
  const [key, setKey] = useState('4')
  const [copied, setCopied] = useState(false)
  const [hashInput, setHashInput] = useState('9f2c71a413be00da5d44e10788b32219')
  const [password, setPassword] = useState('correct horse battery staple')

  const activeMethod = METHODS.find((entry) => entry.id === method) ?? METHODS[0]
  const result = useMemo(() => transform(method, mode, input, key), [method, mode, input, key])
  const hashGuess = useMemo(() => identifyHash(hashInput), [hashInput])
  const strength = useMemo(() => passwordStrength(password), [password])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.output)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1200)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
      <Panel title="codec workbench" icon={ArrowLeftRight}>
        <div className="flex flex-wrap gap-1.5">
          {METHODS.map((entry) => (
            <button
              key={entry.id}
              onClick={() => {
                setMethod(entry.id)
                setKey(entry.id === 'caesar' ? '4' : entry.id === 'vigenere' ? 'ghost' : '')
              }}
              className={`chip ${
                method === entry.id ? 'border-accent/50 bg-accent/10 text-accent' : 'border-white/10 text-white/45'
              }`}
            >
              {entry.label}
            </button>
          ))}
          <div className="ml-auto flex gap-1">
            {(['encode', 'decode'] as CipherMode[]).map((entry) => (
              <button
                key={entry}
                onClick={() => setMode(entry)}
                className={`chip ${
                  mode === entry ? 'border-cyber-cyan/50 bg-cyber-cyan/10 text-cyber-cyan' : 'border-white/10 text-white/40'
                }`}
              >
                {entry}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_140px]">
          <div>
            <div className="label mb-1">input</div>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              rows={4}
              className="input-field resize-none font-mono"
              spellCheck={false}
              aria-label="Codec input"
            />
          </div>
          <div>
            <div className="label mb-1">{activeMethod.key || 'no key'}</div>
            <input
              value={key}
              onChange={(event) => setKey(event.target.value)}
              placeholder={activeMethod.placeholder}
              disabled={!activeMethod.key}
              className="input-field font-mono disabled:opacity-30"
              aria-label="Cipher key or shift"
            />
            <div className="mt-3 text-[9px] leading-relaxed text-white/25">
              {method === 'caesar' && 'Shift each letter by a fixed amount.'}
              {method === 'vigenere' && 'Repeats the keyword across the message.'}
              {method === 'base64' && '3 bytes → 4 printable chars.'}
              {method === 'binary' && '8 bits per ASCII byte.'}
              {method === 'hex' && '2 hex digits per byte.'}
            </div>
          </div>
        </div>

        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="label">output</span>
            <button onClick={copy} className="flex items-center gap-1 text-[10px] text-white/40 hover:text-accent">
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} {copied ? 'copied' : 'copy'}
            </button>
          </div>
          <textarea
            readOnly
            value={result.error ? '' : result.output}
            rows={4}
            className="input-field resize-none font-mono text-accent"
            spellCheck={false}
            aria-label="Codec output"
          />
          {result.error && <div className="mt-1 text-[10px] text-rose-300">{result.error}</div>}
        </div>

        <div className="mt-3 border border-white/10 bg-black/25 p-2 text-[10px] text-white/35">
          Tip: the M1 recovery phrase is a Caesar cipher. The M5 passphrase is Vigenère with key{' '}
          <span className="text-cyber-cyan">ghost</span>.
        </div>
      </Panel>

      <div className="space-y-4">
        <Panel title="hash identifier" icon={Hash}>
          <input
            value={hashInput}
            onChange={(event) => setHashInput(event.target.value)}
            className="input-field font-mono"
            spellCheck={false}
            aria-label="Hash to identify"
          />
          <div className="mt-3 border border-white/10 bg-black/25 p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-accent">{hashGuess.name}</span>
              <span className="chip border-white/15 text-white/40">{hashGuess.confidence} confidence</span>
            </div>
            <p className="mt-1 text-[10px] leading-relaxed text-white/40">{hashGuess.note}</p>
            <div className="mt-2 font-mono text-[9px] text-white/25">
              {hashInput.trim().length} characters · {hashInput.trim().length * 4} bits
            </div>
          </div>
        </Panel>

        <Panel title="password strength" icon={LockKeyhole}>
          <input
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="input-field font-mono"
            aria-label="Password to analyse"
          />
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[10px] uppercase tracking-wider text-white/35">
              <span>{strength.label}</span>
              <span>{strength.entropy} bits estimated</span>
            </div>
            <ProgressBar
              value={(strength.score / 5) * 100}
              tone={strength.score >= 4 ? 'accent' : strength.score >= 3 ? 'cyan' : 'amber'}
            />
          </div>
          <ul className="mt-2 space-y-1 text-[10px] text-white/40">
            {strength.suggestions.map((suggestion) => (
              <li key={suggestion} className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 bg-accent" /> {suggestion}
              </li>
            ))}
          </ul>
          <div className="mt-2 text-[9px] text-white/25">
            Estimation is local and heuristic. Nothing is sent anywhere.
          </div>
        </Panel>
      </div>
    </div>
  )
}

function MissionTab() {
  const { state, solvePuzzle } = useGame()
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [feedback, setFeedback] = useState<Record<string, boolean>>({})

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {MISSION_PUZZLES.map((puzzle) => {
        const solved = state.solvedPuzzles.includes(puzzle.id)
        return (
          <Panel
            key={puzzle.id}
            title={
              <span className="flex items-center gap-2">
                <KeyRound className="h-3.5 w-3.5" /> {puzzle.title}
              </span>
            }
            right={
              <span className={`chip ${solved ? 'border-accent/40 text-accent' : 'border-white/15 text-white/35'}`}>
                {solved ? 'solved' : puzzle.missionId.toUpperCase()}
              </span>
            }
          >
            <p className="text-[11px] leading-relaxed text-white/50">{puzzle.prompt}</p>
            <div className="mt-3">
              <div className="label mb-1">payload</div>
              <div className="break-all border border-cyber-cyan/20 bg-cyber-cyan/[0.04] p-2 font-mono text-[11px] text-cyber-cyan">
                {puzzle.encoded}
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1">
              <span className="chip border-white/10 text-white/35">{puzzle.kind}</span>
              <span className="chip border-white/10 text-white/35">+{puzzle.xp} XP</span>
            </div>

            {solved ? (
              <div className="mt-3 border border-accent/25 bg-accent/[0.05] p-2 text-[10px] leading-relaxed text-accent/90">
                <div className="flex items-center gap-1 font-semibold">
                  <Check className="h-3 w-3" /> {puzzle.answer}
                </div>
                <p className="mt-1 text-white/45">{puzzle.explanation}</p>
              </div>
            ) : (
              <>
                <div className="mt-3 flex gap-2">
                  <input
                    value={answers[puzzle.id] ?? ''}
                    onChange={(event) => setAnswers((current) => ({ ...current, [puzzle.id]: event.target.value }))}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        const ok = checkAnswer(puzzle.answer, answers[puzzle.id] ?? '')
                        setFeedback((current) => ({ ...current, [puzzle.id]: ok }))
                        if (ok) solvePuzzle(puzzle)
                        else if (state.settings.sound) playError()
                      }
                    }}
                    placeholder="recovered plaintext"
                    className="input-field font-mono"
                    aria-label={`Answer for ${puzzle.title}`}
                  />
                  <NeonButton
                    onClick={() => {
                      const ok = checkAnswer(puzzle.answer, answers[puzzle.id] ?? '')
                      setFeedback((current) => ({ ...current, [puzzle.id]: ok }))
                      if (ok) {
                        if (state.settings.sound) playSuccess()
                        solvePuzzle(puzzle)
                      } else if (state.settings.sound) {
                        playError()
                      }
                    }}
                  >
                    check
                  </NeonButton>
                </div>
                {feedback[puzzle.id] === false && (
                  <div className="mt-2 text-[10px] text-rose-300">Not quite. {puzzle.hint}</div>
                )}
                <div className="mt-2 flex items-start gap-1 text-[10px] text-white/30">
                  <Lightbulb className="mt-0.5 h-3 w-3 shrink-0" /> {puzzle.hint}
                </div>
              </>
            )}
          </Panel>
        )
      })}
    </div>
  )
}

function PracticeTab() {
  const { state, solvePractice } = useGame()
  const [challenge, setChallenge] = useState<Challenge>(() => randomChallenge())
  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState<null | boolean>(null)
  const solved = state.solvedPuzzles.includes(challenge.id)

  const next = () => {
    setChallenge(randomChallenge())
    setAnswer('')
    setFeedback(null)
  }

  const check = () => {
    const ok = checkAnswer(challenge.answer, answer)
    setFeedback(ok)
    if (ok) {
      if (state.settings.sound) playSuccess()
      solvePractice(challenge.id, 30)
    } else if (state.settings.sound) {
      playError()
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
      <Panel
        title="randomised challenge"
        icon={Binary}
        right={<span className="chip border-cyber-purple/30 text-cyber-purple">{challenge.kind}</span>}
      >
        <h3 className="text-sm font-semibold text-white/85">{challenge.title}</h3>
        <p className="mt-1 text-[11px] text-white/50">{challenge.prompt}</p>
        <div className="mt-3 break-all border border-cyber-cyan/20 bg-cyber-cyan/[0.04] p-3 font-mono text-[12px] text-cyber-cyan">
          {challenge.encoded}
        </div>
        {challenge.options && (
          <div className="mt-2 flex flex-wrap gap-1">
            {challenge.options.map((option) => (
              <button
                key={option}
                onClick={() => setAnswer(option)}
                className={`chip ${
                  answer === option ? 'border-accent/50 text-accent' : 'border-white/10 text-white/40'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        )}
        <div className="mt-3 flex gap-2">
          <input
            value={answer}
            onChange={(event) => setAnswer(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') check()
            }}
            placeholder="your answer"
            className="input-field font-mono"
            aria-label="Practice challenge answer"
          />
          <NeonButton onClick={check} disabled={solved || !answer.trim()}>
            verify
          </NeonButton>
          <NeonButton variant="ghost" onClick={next} title="New challenge">
            <RefreshCw className="h-3.5 w-3.5" />
          </NeonButton>
        </div>
        {feedback === false && <div className="mt-2 text-[10px] text-rose-300">Incorrect. {challenge.hint}</div>}
        {(feedback === true || solved) && (
          <div className="mt-3 border border-accent/25 bg-accent/[0.05] p-3 text-[10px] leading-relaxed text-white/55">
            <div className="flex items-center gap-1 text-accent">
              <Check className="h-3 w-3" /> correct — {challenge.answer}
            </div>
            <p className="mt-1">{challenge.explanation}</p>
          </div>
        )}
        <div className="mt-3 text-[9px] text-white/25">
          Practise freely. Each first-time solve is worth 30 XP; repeats are not counted.
        </div>
      </Panel>

      <div className="space-y-4">
        <Panel title="method notes" icon={FlaskConical}>
          <dl className="space-y-2 text-[10px] leading-relaxed text-white/45">
            <div>
              <dt className="text-white/70">Caesar</dt>
              <dd>Fixed alphabet shift. Break it by trying 25 shifts or by frequency analysis.</dd>
            </div>
            <div>
              <dt className="text-white/70">Vigenère</dt>
              <dd>Repeating keyword shift. Stronger than Caesar, still broken by Kasiski and computation.</dd>
            </div>
            <div>
              <dt className="text-white/70">Base64 / hex / binary</dt>
              <dd>Reversible representations. Never a security control, often a finding.</dd>
            </div>
            <div>
              <dt className="text-white/70">Hashes</dt>
              <dd>One-way. MD5/SHA-1 are broken for collision resistance; length identifies likely algorithms.</dd>
            </div>
          </dl>
        </Panel>
        <Panel title="lab progress" icon={KeyRound}>
          <div className="flex items-end justify-between">
            <div className="text-2xl font-bold text-accent">{state.stats.puzzlesSolved}</div>
            <span className="text-[10px] text-white/35">puzzles solved</span>
          </div>
          <div className="mt-2">
            <ProgressBar value={Math.min(100, state.stats.puzzlesSolved * 10)} />
          </div>
          <div className="mt-2 text-[9px] text-white/25">Every solve feeds mission objectives and XP.</div>
        </Panel>
      </div>
    </div>
  )
}
