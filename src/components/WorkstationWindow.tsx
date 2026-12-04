import { Minus, Maximize2, Minimize2, X, GripVertical } from 'lucide-react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export interface WinRect {
  x: number
  y: number
  w: number
  h: number
}

export interface WinState {
  id: string
  title: string
  subtitle?: string
  rect: WinRect
  z: number
  minimized: boolean
  maximized: boolean
}

interface Props {
  state: WinState
  bounds: { w: number; h: number }
  active: boolean
  icon?: LucideIcon
  minW?: number
  minH?: number
  onFocus: (id: string) => void
  onMove: (id: string, rect: WinRect) => void
  onMinimize: (id: string) => void
  onMaximize: (id: string) => void
  onClose?: (id: string) => void
  children: ReactNode
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max))

export function WorkstationWindow({
  state,
  bounds,
  active,
  icon: Icon,
  minW = 320,
  minH = 200,
  onFocus,
  onMove,
  onMinimize,
  onMaximize,
  onClose,
  children,
}: Props) {
  if (state.minimized) return null

  const rect = state.maximized
    ? { x: 0, y: 0, w: bounds.w, h: bounds.h }
    : {
        x: clamp(state.rect.x, 0, Math.max(0, bounds.w - 120)),
        y: clamp(state.rect.y, 0, Math.max(0, bounds.h - 40)),
        w: Math.min(state.rect.w, bounds.w),
        h: Math.min(state.rect.h, bounds.h),
      }

  const startDrag = (event: ReactPointerEvent) => {
    if (state.maximized) return
    if ((event.target as HTMLElement).closest('[data-window-action]')) return
    event.preventDefault()
    onFocus(state.id)
    const originX = event.clientX
    const originY = event.clientY
    const start = { ...state.rect }
    const move = (ev: PointerEvent) => {
      onMove(state.id, {
        ...start,
        x: clamp(start.x + ev.clientX - originX, 0, Math.max(0, bounds.w - 140)),
        y: clamp(start.y + ev.clientY - originY, 0, Math.max(0, bounds.h - 46)),
      })
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const startResize = (event: ReactPointerEvent) => {
    if (state.maximized) return
    event.preventDefault()
    event.stopPropagation()
    onFocus(state.id)
    const originX = event.clientX
    const originY = event.clientY
    const start = { ...state.rect }
    const move = (ev: PointerEvent) => {
      onMove(state.id, {
        ...start,
        w: clamp(start.w + ev.clientX - originX, minW, Math.max(minW, bounds.w - start.x)),
        h: clamp(start.h + ev.clientY - originY, minH, Math.max(minH, bounds.h - start.y)),
      })
    }
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  return (
    <div
      className={`absolute flex flex-col border bg-[#060a0e]/95 shadow-panel backdrop-blur-sm ${
        active ? 'border-accent/45' : 'border-white/12'
      }`}
      style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h, zIndex: state.z }}
      onPointerDown={() => onFocus(state.id)}
      data-window={state.id}
      role="dialog"
      aria-label={state.title}
    >
      <header
        className={`flex h-9 shrink-0 cursor-move select-none items-center justify-between gap-2 border-b px-2.5 ${
          active ? 'border-accent/25 bg-accent/[0.06]' : 'border-white/10 bg-white/[0.02]'
        }`}
        onPointerDown={startDrag}
        onDoubleClick={() => onMaximize(state.id)}
      >
        <div className="flex min-w-0 items-center gap-2">
          <GripVertical className="h-3 w-3 shrink-0 text-white/25" />
          {Icon && <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-accent' : 'text-white/40'}`} />}
          <span className="truncate text-[10px] uppercase tracking-[0.16em] text-white/70">{state.title}</span>
          {state.subtitle && (
            <span className="hidden truncate text-[10px] text-white/30 sm:inline">{state.subtitle}</span>
          )}
        </div>
        <div className="flex shrink-0 items-center">
          <button
            data-window-action
            onClick={() => onMinimize(state.id)}
            className="p-1.5 text-white/40 hover:text-accent"
            aria-label={`Minimise ${state.title}`}
            title="Minimise"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            data-window-action
            onClick={() => onMaximize(state.id)}
            className="p-1.5 text-white/40 hover:text-accent"
            aria-label={state.maximized ? `Restore ${state.title}` : `Maximise ${state.title}`}
            title={state.maximized ? 'Restore' : 'Maximise'}
          >
            {state.maximized ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          {onClose && (
            <button
              data-window-action
              onClick={() => onClose(state.id)}
              className="p-1.5 text-white/40 hover:text-rose-400"
              aria-label={`Close ${state.title}`}
              title="Close session"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </header>
      <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>
      {!state.maximized && (
        <div
          onPointerDown={startResize}
          className="absolute bottom-0 right-0 z-10 h-4 w-4 cursor-nwse-resize"
          aria-hidden="true"
        >
          <svg viewBox="0 0 16 16" className="h-full w-full text-accent/40">
            <path d="M15 15H8L15 8V15Z" fill="currentColor" opacity="0.4" />
            <path d="M15 11L11 15" stroke="currentColor" strokeWidth="1" />
          </svg>
        </div>
      )}
    </div>
  )
}
