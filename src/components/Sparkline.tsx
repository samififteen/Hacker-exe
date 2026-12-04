import { useId, useMemo } from 'react'
import { scaleLinear } from 'd3-scale'
import { curveMonotoneX, line } from 'd3-shape'

export function Sparkline({
  data,
  width = 160,
  height = 40,
  stroke = 'currentColor',
}: {
  data: number[]
  width?: number
  height?: number
  stroke?: string
}) {
  const gradientId = useId().replace(/:/g, '')
  const { path, area } = useMemo(() => {
    const safe = data.length > 1 ? data : [0, ...data, 0]
    const x = scaleLinear().domain([0, safe.length - 1]).range([2, width - 2])
    const max = Math.max(...safe, 1)
    const y = scaleLinear().domain([0, max]).range([height - 3, 3])
    const shape = line<number>()
      .x((_, index) => x(index))
      .y((value) => y(value))
      .curve(curveMonotoneX)
    const linePath = shape(safe) ?? ''
    const areaPath = `${linePath} L ${width - 2},${height} L 2,${height} Z`
    return { path: linePath, area: areaPath }
  }, [data, width, height])

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={stroke} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.35" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  )
}
