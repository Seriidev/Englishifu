import type { RadarAxis } from '../../../scoring/testAnalysis'
import { MAX_BAND } from '../../../scoring/testAnalysis'

interface SkillRadarChartProps {
  axes: RadarAxis[]
}

const LEVELS = 7
const CX = 160
const CY = 152
const RADIUS = 102

function vertex(index: number, count: number, radius: number) {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count
  return {
    x: CX + radius * Math.cos(angle),
    y: CY + radius * Math.sin(angle),
  }
}

function polygon(points: { x: number; y: number }[]) {
  return points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
}

/** 0 at the center is red, 1 at the outer edge is green. */
function scoreColor(ratio: number): string {
  const t = Math.max(0, Math.min(1, ratio))
  return `hsl(${Math.round(t * 125)} 78% 46%)`
}

export default function SkillRadarChart({ axes }: SkillRadarChartProps) {
  const n = axes.length || 5
  const grids = Array.from({ length: LEVELS }, (_, i) =>
    Array.from({ length: n }, (__, j) =>
      vertex(j, n, ((i + 1) / LEVELS) * RADIUS),
    ),
  )
  const spokes = Array.from({ length: n }, (_, i) => vertex(i, n, RADIUS))
  const hasData = axes.some((axis) => axis.value > 0)
  const ratios = axes.map(
    (axis) => Math.max(0, Math.min(MAX_BAND, axis.value)) / MAX_BAND,
  )
  const data = ratios.map((ratio, i) => vertex(i, n, ratio * RADIUS))
  const colors = ratios.map(scoreColor)
  const labels = axes.map((axis, i) => {
    const p = vertex(i, n, RADIUS + 22)
    return { ...p, label: axis.label }
  })

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white px-1 py-3 shadow-sm sm:px-2">
      <svg
        viewBox="-16 -8 352 328"
        className="mx-auto h-auto w-full max-w-[320px] text-slate-900"
        role="img"
        aria-label="Skill pentagram"
      >
        {grids.map((pts, i) => (
          <polygon
            key={`grid-${i}`}
            points={polygon(pts)}
            className="skill-radar-grid fill-none stroke-slate-200"
            strokeWidth={i === LEVELS - 1 ? 1.25 : 1}
          />
        ))}
        {spokes.map((p, i) => (
          <line
            key={`spoke-${i}`}
            x1={CX}
            y1={CY}
            x2={p.x}
            y2={p.y}
            className="skill-radar-grid stroke-slate-200"
            strokeWidth={1}
          />
        ))}
        {hasData ? (
          <>
            <defs>
              {data.map((point, i) => {
                const next = data[(i + 1) % data.length]
                return (
                  <linearGradient
                    key={`edge-${i}`}
                    id={`skill-edge-${i}`}
                    x1={point.x}
                    y1={point.y}
                    x2={next?.x ?? point.x}
                    y2={next?.y ?? point.y}
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor={colors[i]} />
                    <stop offset="100%" stopColor={colors[(i + 1) % colors.length]} />
                  </linearGradient>
                )
              })}
            </defs>
            <polygon
              points={polygon(data)}
              fill="rgba(148, 163, 184, 0.16)"
              stroke="none"
            />
            {data.map((point, i) => {
              const next = data[(i + 1) % data.length]
              if (!next) return null
              return (
                <line
                  key={`edge-line-${i}`}
                  x1={point.x}
                  y1={point.y}
                  x2={next.x}
                  y2={next.y}
                  stroke={`url(#skill-edge-${i})`}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                />
              )
            })}
            {data.map((point, i) => (
              <circle
                key={`dot-${i}`}
                cx={point.x}
                cy={point.y}
                r={5}
                fill={colors[i]}
                stroke="white"
                strokeWidth={1.5}
              />
            ))}
          </>
        ) : null}
        {labels.map((item) => (
          <text
            key={item.label}
            x={item.x}
            y={item.y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="skill-radar-label"
            fill="currentColor"
            fontSize="12"
            fontWeight="600"
          >
            {item.label}
          </text>
        ))}
      </svg>
    </div>
  )
}
