import Highcharts, { registerChart, unregisterChart } from '../highcharts'
import { useLayoutEffect, useRef } from 'react'
import type { UsageEntry } from '../api'

interface Props {
  title: string
  entries: [string, UsageEntry][]
  loading: boolean
}

export function BarChart({ title, entries, loading }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<Highcharts.Chart | null>(null)

  useLayoutEffect(() => {
    if (!containerRef.current || entries.length === 0) return

    const categories = entries.map(([title]) => title)
    const data = entries.map(([title, entry]) => ({
      y: Math.round(entry.totalUsage * 100) / 100,
      color: entry.color,
      name: title,
    }))

    if (chartRef.current) {
      chartRef.current.setTitle({ text: title })
      chartRef.current.series[0].setData(data, true)
      chartRef.current.xAxis[0].setCategories(categories)
      return
    }

    chartRef.current = Highcharts.chart(containerRef.current, {
      chart: { type: 'column', height: 500 },
      title: { text: title },
      series: [{ name: 'Total Usage', data, colorByPoint: false }],
      xAxis: {
        categories,
        labels: { rotation: -45, style: { fontSize: '12px' } },
      },
      yAxis: {
        title: { text: 'Hours' },
      },
      tooltip: {
        formatter: function () {
          const p = this as any
          return (
            `<span style="color:${p.point.color}">●</span> <b>${p.point.name}</b><br/>` +
            p.y.toFixed(2) + ' hours'
          )
        },
      },
      plotOptions: {
        column: {
          dataLabels: { enabled: true, format: '{point.y:.2f}' },
        },
      },
    })
    registerChart(chartRef.current)
    return () => {
      if (chartRef.current) {
        unregisterChart(chartRef.current)
        chartRef.current.destroy()
        chartRef.current = null
      }
    }
  }, [entries, title])

  if (entries.length === 0) {
    return (
      <div className="flex h-125 items-center justify-center text-gray-400">
        {loading ? 'Loading…' : 'No data'}
      </div>
    )
  }
  return <div ref={containerRef} />
}
