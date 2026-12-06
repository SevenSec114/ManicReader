import { DatabaseSync, type SQLOutputValue } from 'node:sqlite'
import os from 'node:os'
import path from 'node:path'

const DB_PATH = path.join(os.homedir(), '.config', 'manictime', 'ManicTimeReports.db')

// Narrow a column to string, tolerating null from node:sqlite
type Row = Record<string, SQLOutputValue>

function str(v: SQLOutputValue | undefined): string {
  return typeof v === 'string' ? v : String(v ?? '')
}

function num(v: SQLOutputValue | undefined): number {
  return typeof v === 'number' ? v : Number(v ?? 0)
}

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

function open(): DatabaseSync {
  return new DatabaseSync(DB_PATH, { readOnly: true })
}

function colorMap(db: DatabaseSync): Map<number, string> {
  const map = new Map<number, string>()
  for (const row of db.prepare('SELECT CommonId, Color FROM Ar_CommonGroup').all() as Row[]) {
    map.set(num(row.CommonId), '#' + str(row.Color))
  }
  return map
}

export function getDates(): string[] {
  const db = open()
  const rows = db.prepare(`
    SELECT DISTINCT substr(StartLocalTime, 1, 10) AS date
    FROM Ar_Activity
    WHERE CommonGroupId IS NOT NULL AND EndLocalTime IS NOT NULL
    ORDER BY date
  `).all() as Row[]
  db.close()
  return rows.map((r) => str(r.date))
}

export function getDaily(date: string): {
  date: string
  segments: Segment[]
  usage: Record<string, UsageEntry>
  utcOffset: number
} {
  const db = open()
  const commonMap = new Map<number, string>()
  for (const row of db.prepare('SELECT CommonId, Name FROM Ar_CommonGroup').all() as Row[]) {
    commonMap.set(num(row.CommonId), str(row.Name))
  }
  const colors = colorMap(db)

  const segments: Segment[] = []
  const usage = new Map<string, UsageEntry>()
  let utcOffset = 0

  // Idle/lock segments: groups named 'Away' or 'Session lock' without a common group
  const special = db.prepare(`
    SELECT GroupId, Name, Color FROM Ar_Group WHERE Name IN ('Away', 'Session lock')
  `).all() as Row[]
  if (special.length > 0) {
    const names = new Map(special.map((r) => [num(r.GroupId), str(r.Name)]))
    const specialColors = new Map(special.map((r) => [num(r.GroupId), '#' + str(r.Color)]))
    const placeholders = special.map(() => '?').join(',')
    const rows = db.prepare(`
      SELECT GroupId, StartLocalTime, EndLocalTime
      FROM Ar_Activity
      WHERE GroupId IN (${placeholders}) AND StartLocalTime LIKE ?
        AND EndLocalTime IS NOT NULL AND CommonGroupId IS NULL
    `).all(...names.keys(), `${date}%`) as Row[]
    for (const row of rows) {
      const t1 = new Date(str(row.StartLocalTime).replace(' ', 'T'))
      const t2 = new Date(str(row.EndLocalTime).replace(' ', 'T'))
      if (t2 > t1) {
        segments.push({
          title: names.get(num(row.GroupId))!,
          startMs: t1.getTime(),
          endMs: t2.getTime(),
          rawTitle: '',
          color: specialColors.get(num(row.GroupId))!,
        })
      }
    }
  }

  const rows = db.prepare(`
    SELECT CommonGroupId, StartLocalTime, EndLocalTime, StartUtcTime, Name
    FROM Ar_Activity
    WHERE CommonGroupId IS NOT NULL AND StartLocalTime LIKE ? AND EndLocalTime IS NOT NULL
  `).all(`${date}%`) as Row[]

  for (const row of rows) {
    const title = commonMap.get(num(row.CommonGroupId)) ?? '(unknown window)'
    const color = colors.get(num(row.CommonGroupId)) ?? '#000000'
    const t1 = new Date(str(row.StartLocalTime).replace(' ', 'T'))
    const t2 = new Date(str(row.EndLocalTime).replace(' ', 'T'))
    const utcT1 = new Date(str(row.StartUtcTime).replace(' ', 'T'))
    utcOffset = (t1.getTime() - utcT1.getTime()) / 3600000
    let duration = 0
    if (t2 > t1) {
      segments.push({
        title,
        startMs: t1.getTime(),
        endMs: t2.getTime(),
        rawTitle: str(row.Name),
        color,
      })
      duration = (t2.getTime() - t1.getTime()) / 3600000 // hours
    }
    const entry = usage.get(title)
    if (entry) {
      entry.totalUsage += duration
    } else {
      usage.set(title, { totalUsage: duration, color })
    }
  }
  db.close()

  // Merge adjacent segments with the same title that are contiguous in time
  segments.sort((a, b) => a.startMs - b.startMs)
  const merged: Segment[] = []
  for (const seg of segments) {
    const last = merged[merged.length - 1]
    if (last && seg.title === last.title && seg.startMs === last.endMs) {
      last.endMs = seg.endMs
    } else {
      merged.push(seg)
    }
  }

  return { date, segments: merged, usage: Object.fromEntries(usage), utcOffset: Math.trunc(utcOffset) }
}

export function getPeriod(start: string, end: string): {
  start: string
  end: string
  usage: Record<string, UsageEntry>
} {
  const db = open()
  const commonMap = new Map<number, string>()
  for (const row of db.prepare('SELECT CommonId, Name FROM Ar_CommonGroup').all() as Row[]) {
    commonMap.set(num(row.CommonId), str(row.Name))
  }
  const colors = colorMap(db)
  const rows = db.prepare(`
    SELECT CommonGroupId, StartLocalTime, EndLocalTime
    FROM Ar_Activity
    WHERE CommonGroupId IS NOT NULL
      AND EndLocalTime IS NOT NULL
      AND StartLocalTime BETWEEN ? AND ?
  `).all(`${start} 00:00:00`, `${end} 23:59:59`) as Row[]
  db.close()

  const usage = new Map<string, UsageEntry>()
  for (const row of rows) {
    const title = commonMap.get(num(row.CommonGroupId)) ?? '(unknown window)'
    const color = colors.get(num(row.CommonGroupId)) ?? '#000000'
    const t1 = new Date(str(row.StartLocalTime).replace(' ', 'T'))
    const t2 = new Date(str(row.EndLocalTime).replace(' ', 'T'))
    const duration = t2 > t1 ? (t2.getTime() - t1.getTime()) / 3600000 : 0
    const entry = usage.get(title)
    if (entry) {
      entry.totalUsage += duration
    } else {
      usage.set(title, { totalUsage: duration, color })
    }
  }

  return { start, end, usage: Object.fromEntries(usage) }
}
