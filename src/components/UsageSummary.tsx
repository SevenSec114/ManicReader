import { useEffect, useRef, useState } from 'react'
import type { UsageEntry } from '../api'

function fmtDuration(hours: number): string {
  const total = Math.round(hours * 3600)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// Counts up from 00:00:00 to the target duration, ease-out over 1.5s
function useCountUp(hours: number | null): string {
  const [text, setText] = useState('00:00:00')
  const frame = useRef(0)

  useEffect(() => {
    if (hours === null) return
    const start = performance.now()
    const duration = 1500
    const target = Math.round(hours * 3600)
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1)
      const eased = 1 - (1 - t) ** 3
      setText(fmtDuration((eased * target) / 3600))
      if (t < 1) frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame.current)
  }, [hours])

  return text
}

function UsageRow({ title, entry }: { title: string; entry: UsageEntry }) {
  const text = useCountUp(entry.totalUsage)
  return (
    <div className="flex items-center gap-2 py-0.5 text-sm">
      <span style={{ color: entry.color }}>■</span>
      <span className="truncate">{title}:</span>
      <span className="tabular-nums">{text}</span>
    </div>
  )
}

export function UsageSummary({ usage }: { usage: Record<string, UsageEntry> | null }) {
  if (!usage) return null
  const sorted = Object.entries(usage).sort((a, b) => b[1].totalUsage - a[1].totalUsage)
  return (
    <div>
      {sorted.map(([title, entry]) => (
        <UsageRow key={title} title={title} entry={entry} />
      ))}
    </div>
  )
}
