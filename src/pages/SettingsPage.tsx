import { useState } from 'react'
import {
  Accessibility,
  Download,
  MonitorSmartphone,
  Palette,
  RotateCcw,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react'
import { useGame } from '../state/game'
import type { ThemeId } from '../lib/types'
import { NeonButton, Panel } from '../components/ui'
import { playEnter, playMission, playSuccess } from '../lib/sound'

const THEMES: { id: ThemeId; label: string; swatch: string; description: string }[] = [
  { id: 'green', label: 'Neon Green', swatch: '#39ff14', description: 'the default terminal glow' },
  { id: 'amber', label: 'Amber CRT', swatch: '#fbbf24', description: 'archive terminal, late-night warmth' },
  { id: 'cyan', label: 'Ice Cyan', swatch: '#22d3ee', description: 'signal analysis and cold storage' },
  { id: 'purple', label: 'Ghost Purple', swatch: '#c084fc', description: 'covert channel aesthetics' },
  { id: 'ice', label: 'Pale Ice', swatch: '#94d2ff', description: 'low-glare, high-contrast' },
]

function Toggle({
  label,
  description,
  value,
  onChange,
}: {
  label: string
  description: string
  value: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-4 border border-white/10 bg-black/20 p-3">
      <div>
        <div className="text-xs text-white/80">{label}</div>
        <div className="mt-0.5 text-[10px] leading-relaxed text-white/35">{description}</div>
      </div>
      <button
        role="switch"
        aria-checked={value}
        aria-label={label}
        onClick={() => onChange(!value)}
        className={`relative h-6 w-11 shrink-0 border transition-colors ${
          value ? 'border-accent/60 bg-accent/20' : 'border-white/15 bg-black/40'
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 transition-all ${
            value ? 'left-[22px] bg-accent' : 'left-0.5 bg-white/25'
          }`}
        />
      </button>
    </div>
  )
}

export function SettingsPage() {
  const { state, updateSettings, resetProgress, exportSave } = useGame()
  const [confirmReset, setConfirmReset] = useState(false)
  const [copied, setCopied] = useState(false)

  const download = () => {
    const blob = new Blob([exportSave()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `hacker-exe-save-${Date.now()}.json`
    anchor.click()
    URL.revokeObjectURL(url)
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(exportSave())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <Panel title="visual theme" icon={Palette}>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {THEMES.map((theme) => (
            <button
              key={theme.id}
              onClick={() => updateSettings({ theme: theme.id })}
              className={`flex items-center gap-3 border p-3 text-left ${
                state.settings.theme === theme.id
                  ? 'border-accent/60 bg-accent/[0.07]'
                  : 'border-white/10 hover:border-white/25'
              }`}
            >
              <span
                className="h-8 w-8 shrink-0 border border-white/20"
                style={{ background: theme.swatch, boxShadow: `0 0 16px ${theme.swatch}55` }}
              />
              <span className="min-w-0">
                <span className="block text-xs text-white/85">{theme.label}</span>
                <span className="block truncate text-[9px] text-white/30">{theme.description}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-white/25">
          Themes also apply to the terminal, charts and window chrome. Try the hidden `theme` command in the shell.
        </p>
      </Panel>

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="audio" icon={state.settings.sound ? Volume2 : VolumeX}>
          <div className="space-y-2">
            <Toggle
              label="Sound effects"
              description="Synthesised typing clicks, command chimes and mission stings. No external audio files."
              value={state.settings.sound}
              onChange={(value) => updateSettings({ sound: value })}
            />
            <div className="flex gap-2">
              <NeonButton variant="ghost" onClick={playEnter} disabled={!state.settings.sound}>
                key sound
              </NeonButton>
              <NeonButton variant="ghost" onClick={playSuccess} disabled={!state.settings.sound}>
                success
              </NeonButton>
              <NeonButton variant="ghost" onClick={playMission} disabled={!state.settings.sound}>
                mission
              </NeonButton>
            </div>
            <p className="text-[9px] leading-relaxed text-white/25">
              Audio is generated locally with WebAudio. The global toggle in the header works from any page.
            </p>
          </div>
        </Panel>

        <Panel title="visual effects & accessibility" icon={Accessibility}>
          <div className="space-y-2">
            <Toggle
              label="Motion & animations"
              description="Disables scanlines, glitch motion, pulsing indicators and transitions for performance or comfort."
              value={state.settings.effects}
              onChange={(value) => updateSettings({ effects: value })}
            />
            <Toggle
              label="CRT overlay"
              description="Scanline texture and vignette on top of the workstation."
              value={state.settings.crt}
              onChange={(value) => updateSettings({ crt: value })}
            />
            <div className="border border-white/10 bg-black/20 p-3">
              <div className="flex items-center justify-between text-xs text-white/80">
                <span>Terminal font size</span>
                <span className="text-accent">{state.settings.fontSize}px</span>
              </div>
              <input
                type="range"
                min={11}
                max={20}
                step={1}
                value={state.settings.fontSize}
                onChange={(event) => updateSettings({ fontSize: Number(event.target.value) })}
                className="mt-2 w-full accent-[rgb(var(--accent))]"
                aria-label="Terminal font size"
              />
            </div>
          </div>
        </Panel>
      </div>

      <Panel title="save data" icon={Download}>
        <div className="flex flex-wrap items-center gap-2">
          <NeonButton variant="ghost" onClick={download}>
            <Download className="h-3.5 w-3.5" /> download JSON
          </NeonButton>
          <NeonButton variant="ghost" onClick={copy}>
            {copied ? 'copied' : 'copy save'}
          </NeonButton>
          <span className="text-[10px] text-white/30">
            Progress is stored in this browser under `hacker.exe.save.v1`.
          </span>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <div className="border border-white/10 bg-black/25 p-3">
            <div className="text-[9px] uppercase tracking-wider text-white/30">facts</div>
            <div className="text-lg text-accent">{state.facts.length}</div>
          </div>
          <div className="border border-white/10 bg-black/25 p-3">
            <div className="text-[9px] uppercase tracking-wider text-white/30">achievements</div>
            <div className="text-lg text-cyber-cyan">{state.achievements.length}</div>
          </div>
          <div className="border border-white/10 bg-black/25 p-3">
            <div className="text-[9px] uppercase tracking-wider text-white/30">total XP</div>
            <div className="text-lg text-cyber-purple">{state.player.xp}</div>
          </div>
        </div>
      </Panel>

      <Panel title="danger zone" icon={RotateCcw}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs text-white/75">Reset all progress</div>
            <div className="mt-1 text-[10px] text-white/35">
              Clears XP, facts, missions, achievements and the generated case. Theme settings are kept.
            </div>
          </div>
          {confirmReset ? (
            <div className="flex gap-2">
              <NeonButton
                variant="danger"
                onClick={() => {
                  resetProgress()
                  setConfirmReset(false)
                }}
              >
                confirm reset
              </NeonButton>
              <NeonButton variant="ghost" onClick={() => setConfirmReset(false)}>
                cancel
              </NeonButton>
            </div>
          ) : (
            <NeonButton variant="danger" onClick={() => setConfirmReset(true)}>
              reset progress
            </NeonButton>
          )}
        </div>
      </Panel>

      <Panel title="about this simulation" icon={MonitorSmartphone}>
        <div className="grid gap-3 text-[11px] leading-relaxed text-white/45 md:grid-cols-2">
          <p>
            Hacker.exe is a self-contained entertainment and education simulation. The terminal, file system,
            network, cipher engine and forensic cases are all local models. No command is executed by the host OS,
            no socket is opened, and no real credential is ever requested.
          </p>
          <p>
            Progress is client-side and private by default. The included FastAPI service is optional for running
            the same progression model against PostgreSQL with JWT sessions in a deployment environment.
          </p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[9px] uppercase tracking-[0.16em] text-white/25">
          <Waves className="h-3 w-3 text-accent" /> hacker.exe v1.0 · fictional targets only
        </div>
      </Panel>
    </div>
  )
}
