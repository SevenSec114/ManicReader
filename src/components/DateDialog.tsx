import { useEffect, useMemo, useRef, useState } from 'react'

export interface DateRange {
  from: string
  to: string
}

interface Props {
  kind: 'single'
  value: string
  available: string[]
  onChange: (value: string) => void
}
interface RangeProps {
  kind: 'range'
  value: DateRange
  available: string[]
  onChange: (value: DateRange) => void
}

export type DateDialogProps = Props | RangeProps

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December']

function toStr(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function parse(s: string): [number, number, number] {
  const [y, m, d] = s.split('-').map(Number)
  return [y, m - 1, d]
}

function todayStr(): string {
  return toStr(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())
}

// Returns 6x7 grid of day numbers for a month, null for blank cells
function monthGrid(y: number, m: number): (number | null)[][] {
  const first = new Date(y, m, 1)
  const daysInMonth = new Date(y, m + 1, 0).getDate()
  const lead = (first.getDay() + 6) % 7 // Monday-first
  const cells: (number | null)[] = Array(lead).fill(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)
  const rows: (number | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7))
  return rows
}

function Calendar({ mode, selected, anchor, end, picking, min, max, onPick, onHover }: {
  mode: 'single' | 'range'
  selected: string | null
  anchor: string
  end: string
  picking: boolean
  min?: string
  max?: string
  onPick: (date: string) => void
  onHover: (date: string) => void
}) {
  const today = todayStr()
  const [cursor, setCursor] = useState(() => {
    const base = selected || anchor || today
    const [y, m] = parse(base)
    return { y, m }
  })

  const grid = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor])

  const nav = (delta: number) => {
    setCursor(({ y, m }) => {
      const d = new Date(y, m + delta, 1)
      return { y: d.getFullYear(), m: d.getMonth() }
    })
  }

  const navYear = (delta: number) => {
    setCursor((c) => ({ ...c, y: c.y + delta }))
  }

  return (
    <div className="w-64 select-none">
      <div className="mb-2 flex items-center justify-around">
        <div className="flex items-center gap-2">
          <button onClick={() => nav(-1)} className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
            <svg className="block" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <span className='text-sm font-medium'>{MONTHS[cursor.m]}</span>
          <button onClick={() => nav(1)} className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
            <svg className="block" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navYear(-1)} className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
            <svg className="block" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <span className="text-sm font-medium">{cursor.y}</span>
          <button onClick={() => navYear(1)} className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700">
            <svg className="block" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center text-xs text-gray-400">
        {WEEKDAYS.map((w) => <div key={w} className="py-1">{w}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-y-0.5 text-center text-sm" onMouseLeave={() => onHover('')}>
        {grid.flat().map((d, i) => {
          if (d === null) return <div key={i} />
          const date = toStr(cursor.y, cursor.m, d)
          const disabled = Boolean((min && date < min) || (max && date > max))
          const isToday = date === today
          const inRange = mode === 'range' && Boolean(anchor && end && date > anchor && date < end)
          const isSelected = mode === 'single'
            ? date === selected
            : (anchor && date === anchor) || (end && date === end)
          const inBand = mode === 'range' && Boolean(anchor && end && date >= anchor && date <= end)
          return (
            <button
              key={i}
              disabled={disabled}
              className={[
                'relative aspect-square',
                disabled ? 'text-gray-300 dark:text-gray-600' : '',
              ].join(' ')}
            >
              {inBand && !disabled && (
                <span
                  className={[
                    'absolute inset-y-1 bg-[#3874c8]/15 dark:bg-[#3874c8]/30',
                    date === anchor ? 'left-1/2' : 'left-0',
                    date === end ? 'right-1/2' : 'right-0',
                  ].join(' ')}
                />
              )}
              <span
                role="button"
                tabIndex={-1}
                onClick={() => onPick(date)}
                onMouseEnter={() => onHover(date)}
                className={[
                  'relative mx-auto flex aspect-square w-[calc(100%-0.5rem)] items-center justify-center rounded-full',
                  disabled || picking ? ''
                    : mode === 'single'
                      ? 'hover:bg-gray-100 dark:hover:bg-gray-700'
                      : 'hover:outline-2 hover:outline-dashed hover:outline-[#3874c8] hover:bg-gray-100 dark:hover:bg-gray-700',
                  isSelected
                    ? 'bg-[#3874c8] font-medium text-white'
                    : inRange
                      ? 'text-[#3874c8]'
                      : '',
                  !isSelected && isToday ? 'ring-1 ring-[#3874c8]' : '',
                ].join(' ')}
              >
                {d}
              </span>
            </button>
          )
        })}
      </div>
      <div className="mt-2 flex justify-between text-xs">
        <button
          onClick={() => setCursor(() => { const [y, m] = parse(today); return { y, m } })}
          className="rounded px-2 py-1 text-[#3874c8] hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          Today
        </button>
      </div>
    </div>
  )
}

export function DateDialog({ kind, value, available, onChange }: DateDialogProps) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [range, setRange] = useState<DateRange | null>(null)
  const [hover, setHover] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  // Selection state only exists in range mode; single mode stays empty
  const picking = kind === 'range' && Boolean(range?.from) && !range?.to
  const from = kind === 'range' ? (range?.from ?? '') : ''
  const rawTo = kind === 'range' ? (range?.to ?? '') : ''
  const to = picking && hover && from ? hover : rawTo
  const anchor = from && to ? (from <= to ? from : to) : from
  const end = from && to ? (from <= to ? to : from) : ''

  useEffect(() => {
    if (!open) return
    if (kind === 'single') setSelected(value as string)
    else setRange(value as DateRange)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onClick = (e: MouseEvent) => !rootRef.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onClick)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onClick)
    }
  }, [open])

  const pick = (date: string) => {
    if (kind === 'single') {
      setSelected(date)
      onChange(date)
      setOpen(false)
      return
    }
    // Range: click start, hover previews the span, click end to commit
    if (!range || !range.from || range.to) {
      setRange({ from: date, to: '' })
      return
    }
    const next = date < range.from
      ? { from: date, to: range.from }
      : { from: range.from, to: date }
    setRange(next)
    onChange(next)
    setOpen(false)
  }

  const label = kind === 'single' ? value : `${value.from} ~ ${value.to}`

  const min = available[0]
  const max = available[available.length - 1]

  return (
    <div ref={rootRef} className="relative self-start">
      <button
        onClick={() => setOpen((v) => !v)}
        title="Select a date"
        className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm shadow-sm cursor-pointer hover:bg-gray-50 dark:border-gray-600 dark:bg-[#2b2b2b] dark:hover:bg-[#333]"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
        {label}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 rounded-xl border border-gray-200 bg-white p-3 shadow-xl dark:border-gray-700 dark:bg-[#2b2b2b]">
          <Calendar
            mode={kind}
            selected={selected}
            anchor={anchor}
            end={end}
            picking={picking}
            min={kind === 'single' ? min : undefined}
            max={kind === 'single' ? max : undefined}
            onPick={pick}
            onHover={kind === 'range' ? setHover : () => { }}
          />
        </div>
      )}
    </div>
  )
}
