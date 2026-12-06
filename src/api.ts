export interface Segment {
  title: string
  startMs: number
  endMs: number
  rawTitle: string
  color: string
}

export interface UsageEntry {
  totalUsage: number
  color: string
}

export interface DailyData {
  date: string
  segments: Segment[]
  usage: Record<string, UsageEntry>
  utcOffset: number
}

export interface PeriodData {
  start: string
  end: string
  usage: Record<string, UsageEntry>
}

async function getJSON<T>(path: string): Promise<T> {
  const res = await fetch(path)
  if (!res.ok) throw new Error(`${path}: ${res.status}`)
  return res.json()
}

export const fetchDates = () => getJSON<string[]>('/api/dates')
export const fetchDaily = (date: string) => getJSON<DailyData>(`/api/daily?date=${date}`)
export const fetchPeriod = (start: string, end: string) =>
  getJSON<PeriodData>(`/api/period?start=${start}&end=${end}`)
