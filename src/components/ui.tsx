import type { ButtonHTMLAttributes, ReactNode } from 'react'
import {
  Activity,
  Archive,
  Binary,
  Boxes,
  Cpu,
  Eye,
  Ghost,
  KeyRound,
  Moon,
  Network,
  Radio,
  Search,
  ShieldCheck,
  Terminal,
  Trophy,
  type LucideIcon,
} from 'lucide-react'

export function Panel({
  title,
  right,
  children,
  className = '',
  bodyClass = 'p-4',
  icon: Icon,
}: {
  title?: ReactNode
  right?: ReactNode
  children: ReactNode
  className?: string
  bodyClass?: string
  icon?: LucideIcon
}) {
  return (
    <section className={`panel ${className}`}>
      {(title || right) && (
        <header className="panel-header">
          <span className="flex min-w-0 items-center gap-2">
            {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate">{title}</span>
          </span>
          {right && <span className="flex shrink-0 items-center gap-2">{right}</span>}
        </header>
      )}
      <div className={bodyClass}>{children}</div>
    </section>
  )
}

type ButtonVariant = 'primary' | 'ghost' | 'danger'

export function NeonButton({
  children,
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  const variants: Record<ButtonVariant, string> = {
    primary: 'neon-btn-primary',
    ghost: 'neon-btn-ghost',
    danger: 'border-rose-500/40 text-rose-300 hover:bg-rose-500/10',
  }
  return (
    <button className={`neon-btn ${variants[variant]} ${className}`} {...props}>
      {children}
    </button>
  )
}

export function ProgressBar({
  value,
  className = '',
  tone = 'accent',
  height = 'h-1.5',
}: {
  value: number
  className?: string
  tone?: 'accent' | 'cyan' | 'purple' | 'amber'
  height?: string
}) {
  const tones: Record<string, string> = {
    accent: 'bg-accent',
    cyan: 'bg-cyber-cyan',
    purple: 'bg-cyber-purple',
    amber: 'bg-cyber-amber',
  }
  return (
    <div className={`w-full overflow-hidden bg-white/10 ${height} ${className}`}>
      <div
        className={`${height} ${tones[tone]} transition-[width] duration-500`}
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, boxShadow: '0 0 12px currentColor' }}
      />
    </div>
  )
}

export function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'text-accent',
}: {
  label: string
  value: ReactNode
  hint?: string
  icon?: LucideIcon
  tone?: string
}) {
  return (
    <div className="border border-white/10 bg-black/25 p-3">
      <div className="flex items-center justify-between">
        <span className="label">{label}</span>
        {Icon && <Icon className={`h-3.5 w-3.5 ${tone}`} />}
      </div>
      <div className={`mt-2 text-xl font-semibold ${tone}`}>{value}</div>
      {hint && <div className="mt-1 text-[10px] text-white/35">{hint}</div>}
    </div>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 border border-dashed border-white/10 py-10 text-center text-xs text-white/35">
      {children}
    </div>
  )
}

export const ACHIEVEMENT_ICONS: Record<string, LucideIcon> = {
  terminal: Terminal,
  network: Network,
  key: KeyRound,
  binary: Binary,
  archive: Archive,
  radio: Radio,
  search: Search,
  shield: ShieldCheck,
  trophy: Trophy,
  moon: Moon,
  eye: Eye,
  ghost: Ghost,
  cpu: Cpu,
  boxes: Boxes,
  activity: Activity,
}

export function DifficultyChip({ difficulty }: { difficulty: string }) {
  const map: Record<string, string> = {
    Beginner: 'border-emerald-400/40 text-emerald-300',
    Intermediate: 'border-cyan-400/40 text-cyan-300',
    Advanced: 'border-amber-400/40 text-amber-300',
    Expert: 'border-rose-400/40 text-rose-300',
  }
  return <span className={`chip ${map[difficulty] ?? 'border-white/20 text-white/60'}`}>{difficulty}</span>
}
