import { fetchDates, fetchPeriod, type PeriodData } from '../api'
import { useEffect, useMemo, useState } from 'react'
import { DateDialog } from './DateDialog'
import { BarChart } from './BarChart'
import type { UsageEntry } from '../api'

function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function monthStart(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

export function Period() {
  const [range, setRange] = useState({ from: monthStart(), to: today() })
  const [data, setData] = useState<PeriodData | null>(null)
  const [loading, setLoading] = useState(true)
  const [dates, setDates] = useState<string[]>([])

  useEffect(() => {
    fetchDates().then(setDates)
  }, [])

  useEffect(() => {
    let stale = false
    setLoading(true)
    fetchPeriod(range.from, range.to).then((d) => {
      if (stale) return
      setData(d)
      setLoading(false)
    })
    return () => { stale = true }
  }, [range])

  const entries = useMemo<[string, UsageEntry][]>(
    () => data
      ? Object.entries(data.usage).sort((a, b) => b[1].totalUsage - a[1].totalUsage).slice(0, 10)
      : [],
    [data],
  )

  return (
    <div className="flex flex-col gap-4 self-stretch">
      <DateDialog kind="range" value={range} available={dates} onChange={setRange} />
      <div className="self-stretch rounded-xl bg-white p-4 dark:bg-[#1d1d1d]">
        <BarChart title={`${range.from} to ${range.to} Usage Statistics`} entries={entries} loading={loading} />
      </div>
    </div>
  )
}
