import express from 'express'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { fileURLToPath } from 'node:url'
import { getDates, getDaily, getPeriod } from './db.js'

const SCREENSHOT_DIR = path.join(os.homedir(), '.config', 'manictime', 'Screenshots')
const ROOT = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.join(ROOT, '..', 'dist')
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const TIME_RE = /^\d{2}:\d{2}(:\d{2})?$/

const app = express()

app.get('/api/dates', (_req, res) => {
  res.json(getDates())
})

app.get('/api/daily', (req, res) => {
  const date = String(req.query.date ?? '')
  if (!DATE_RE.test(date)) {
    res.status(400).json({ error: 'invalid date' })
    return
  }
  res.json(getDaily(date))
})

app.get('/api/period', (req, res) => {
  const start = String(req.query.start ?? '')
  const end = String(req.query.end ?? '')
  if (!DATE_RE.test(start) || !DATE_RE.test(end)) {
    res.status(400).json({ error: 'invalid range' })
    return
  }
  res.json(getPeriod(start, end))
})

app.get('/api/screenshot', (req, res) => {
  const date = String(req.query.date ?? '')
  const time = String(req.query.time ?? '')
  if (!DATE_RE.test(date) || !TIME_RE.test(time)) {
    res.json({ found: false, detail: 'invalid params' })
    return
  }
  const dir = path.join(SCREENSHOT_DIR, date)
  // File names look like "2026-12-05_00-00-40_09-00_1902_1037_475648_0.jpg"
  let candidates: string[]
  try {
    candidates = fs.readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isFile() && e.name.endsWith('.jpg'))
      .map((e) => e.name)
      .filter((name) => name.startsWith(`${date}_`))
  } catch {
    candidates = []
  }
  if (candidates.length === 0) {
    res.json({ found: false, detail: `no screenshot for ${date} ${time}` })
    return
  }

  // Pick the screenshot whose timestamp is closest to the requested time
  const [th, tm, ts] = time.split(':').map(Number)
  const targetMs = ((th * 60 + tm) * 60 + (ts ?? 0)) * 1000
  const nearest = candidates
    .map((name) => {
      const [h, m, s] = name.split('_')[1].split('-').map(Number)
      const ms = ((h * 60 + m) * 60 + s) * 1000
      return { name, diff: Math.abs(ms - targetMs) }
    })
    .reduce((a, b) => (a.diff <= b.diff ? a : b)).name
  res.json({ found: true, url: `/api/screenshot/file?date=${date}&name=${encodeURIComponent(nearest)}` })
})

app.get('/api/screenshot/file', (req, res) => {
  const date = String(req.query.date ?? '')
  const name = String(req.query.name ?? '')
  if (!DATE_RE.test(date) || !name.endsWith('.jpg') || name.includes('/') || name.includes('..')) {
    res.status(400).json({ error: 'invalid params' })
    return
  }
  res.type('image/jpeg')
  res.sendFile(name, { root: path.join(SCREENSHOT_DIR, date) })
})

if (fs.existsSync(DIST)) {
  app.use(express.static(DIST))
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      res.sendFile(path.join(DIST, 'index.html'))
    } else {
      next()
    }
  })
}

app.use((err: any, _req: any, res: any, next: any) => {
  console.error('request failed:', err?.message ?? err)
  if (res.headersSent) return next(err)
  res.status(500).json({ error: 'internal' })
})

app.listen(8125, () => console.log('ManicRead server on http://127.0.0.1:8125'))
