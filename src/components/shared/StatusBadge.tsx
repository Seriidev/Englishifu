import { Check } from 'lucide-react'
import { palette } from '../../theme/palette'

const STATUS_STYLES: Record<string, { bg: string; text: string }> = {
  approved: { bg: '#DCFCE7', text: palette.statusGreen },
  pending: { bg: '#FFEDD5', text: palette.statusOrange },
  incomplete: { bg: '#FEE2E2', text: palette.statusRed },
  rejected: { bg: '#FEE2E2', text: palette.statusRed },
  suspended: { bg: '#FEE2E2', text: palette.statusRed },
  confirmed: { bg: '#E0E7FF', text: palette.primaryHover },
  cancelled: { bg: '#FEE2E2', text: palette.statusRed },
  busy: { bg: '#FEE2E2', text: palette.statusRed },
  away: { bg: '#FFEDD5', text: palette.statusOrange },
  interview: { bg: '#F3E8FF', text: palette.statusPurple },
}

function prettyLabel(status: string) {
  return status
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

export function StatusBadge({
  status,
  label,
}: {
  status: string
  label?: string
}) {
  const key = status.trim().toLowerCase()
  if (key === 'online' || key === 'completed') {
    return (
      <span className="vocab-learned inline-flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm font-semibold">
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
          <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
        </span>
        {label ?? prettyLabel(status)}
      </span>
    )
  }
  const style = STATUS_STYLES[key] ?? { bg: '#F1F5F9', text: '#64748B' }
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold"
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      {label ?? prettyLabel(status)}
    </span>
  )
}

export default StatusBadge
