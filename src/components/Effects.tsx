export function EffectsOverlay() {
  return (
    <>
      <div className="scanlines vignette pointer-events-none fixed inset-0 z-[90]" aria-hidden="true" />
      <div className="scanbeam pointer-events-none" aria-hidden="true" />
    </>
  )
}

export function GridBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="panel-grid pointer-events-none fixed inset-0 z-0 opacity-70"
      style={{
        maskImage: 'radial-gradient(ellipse at 50% 35%, black 20%, transparent 75%)',
        WebkitMaskImage: 'radial-gradient(ellipse at 50% 35%, black 20%, transparent 75%)',
      }}
    />
  )
}
