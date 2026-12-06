import { useEffect, useRef, useState } from 'react'

interface Props {
  rawTitle: string | undefined
  date: string
  ms: number | null
}

interface ScreenshotResponse {
  found: boolean
  url?: string
  detail?: string
}

function fmtParam(ms: number): string {
  const d = new Date(ms)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

export function ScreenshotPanel({ rawTitle, date, ms }: Props) {
  const [title, setTitle] = useState<string | null>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [detail, setDetail] = useState<string | null>(null)
  // string = image URL, false = missing; key is the lookup URL
  const cache = useRef(new Map<string, string | false>())
  const reqId = useRef(0)

  useEffect(() => {
    if (!rawTitle || ms === null) return
    const id = ++reqId.current
    setTitle(rawTitle)
    const url = `/api/screenshot?date=${date}&time=${fmtParam(ms)}`
    const cached = cache.current.get(url)
    if (cached !== undefined) {
      setSrc(cached || null)
      setDetail(cached === false ? 'No screenshot at this time' : null)
      return
    }
    fetch(url)
      .then((res): Promise<ScreenshotResponse> => res.json())
      .then((data) => {
        if (id !== reqId.current) return
        if (!data.found || !data.url) {
          cache.current.set(url, false)
          setSrc(null)
          setDetail(data.detail ?? 'No screenshot at this time')
          return
        }
        cache.current.set(url, data.url)
        setSrc(data.url)
        setDetail(null)
      })
      .catch(() => {
        if (id !== reqId.current) return
        cache.current.set(url, false)
        setSrc(null)
        setDetail('Failed to load screenshot')
      })
  }, [rawTitle, date, ms])

  return (
    <div className="flex h-96 flex-col">
      <div className="mb-1 text-base font-medium">{title}</div>
      {src ? (
        <img src={src} loading="lazy" className="min-h-0 flex-1 rounded object-contain" />
      ) : (
        <div className="flex min-h-0 flex-1 items-center justify-center rounded text-sm text-gray-400">
          {detail ?? ''}
        </div>
      )}
    </div>
  )
}
