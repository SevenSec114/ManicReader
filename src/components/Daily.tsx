import { fetchDates, fetchDaily, type DailyData } from '../api'
import { GanttChart } from './GanttChart'
import { UsageSummary } from './UsageSummary'
import { ScreenshotPanel } from './ScreenshotPanel'
import { DateDialog } from './DateDialog'
import { useEffect, useState } from 'react'

function today(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function Daily() {
  const [data, setData] = useState<DailyData | null>(null)
  const [loading, setLoading] = useState(true)
  const [date, setDate] = useState(today())
  const [dates, setDates] = useState<string[]>([])
  const [hover, setHover] = useState<{ rawTitle: string; ms: number } | null>(null)

  useEffect(() => {
    fetchDates().then(setDates)
  }, [])

  useEffect(() => {
    let stale = false
    setLoading(true)
    fetchDaily(date).then((d) => {
      if (stale) return
      setData(d)
      setLoading(false)
    })
    return () => { stale = true }
  }, [date])

  return (
    <div className="flex flex-col gap-4 self-stretch">
      <DateDialog kind="single" value={date} available={dates} onChange={setDate} />
      <div className="self-stretch rounded-xl bg-white dark:bg-[#1d1d1d] p-4">
        <GanttChart data={data} loading={loading} onHover={setHover} />
      </div>
      <div className="flex gap-4 self-stretch animate-fade-in">
        <div className="min-w-[60%] max-w-[60%] flex-1 self-stretch rounded-xl bg-white dark:bg-[#1d1d1d] p-4">
          <h2 className="text-center text-lg font-semibold mb-2">Details</h2>
          <ScreenshotPanel rawTitle={hover?.rawTitle} date={date} ms={hover?.ms ?? null} />
        </div>
        <div className="flex-1 self-stretch rounded-xl bg-white dark:bg-[#1d1d1d] p-4">
          <h2 className="text-center text-lg font-semibold mb-2">Usage Summary</h2>
          <UsageSummary usage={data?.usage ?? null} />
        </div>
      </div>
    </div>
  )
}
