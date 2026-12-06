import Highcharts, { registerChart, unregisterChart } from '../highcharts'
import { useLayoutEffect, useRef } from 'react'
import type { DailyData } from '../api'

interface Props {
  data: DailyData | null
  loading: boolean
  onHover: (hover: { rawTitle: string; ms: number } | null) => void
}

export function GanttChart({ data, loading, onHover }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<Highcharts.Chart | null>(null)
  const hoverRef = useRef(onHover)
  hoverRef.current = onHover
  const hoveredRef = useRef<{ rawTitle: string; x: number; x2: number } | null>(null)

  useLayoutEffect(() => {
    if (!containerRef.current || !data) return
    const pointData = data.segments.map((seg) => ({
      x: seg.startMs,
      x2: seg.endMs,
      y: 0,
      name: seg.title,
      color: seg.color,
      rawTitle: seg.rawTitle,
    }))

    if (chartRef.current) {
      // Rebuild from scratch to make the chart animates in from zero on date change
      chartRef.current.destroy()
    }

    chartRef.current = Highcharts.chart(containerRef.current, {
      chart: { type: 'xrange', zoomType: 'x', height: 160 },
      title: { text: `${data.date} timeline` },
      xAxis: {
        type: 'datetime',
        title: { text: 'time' },
        labels: { format: '{value:%H:%M}' },
      },
      yAxis: {
        categories: [''],
        reversed: true,
        tickInterval: 1,
        title: { text: undefined },
        labels: { enabled: false },
        gridLineWidth: 0,
      },
      tooltip: {
        useHTML: true,
        formatter: function () {
          const p = this as any
          return (
            `<b>${p.point.name}</b><br>` +
            Highcharts.dateFormat('%H:%M:%S', p.point.x) +
            ' → ' +
            Highcharts.dateFormat('%H:%M:%S', p.point.x2)
          )
        },
        positioner: function (labelWidth, labelHeight, point) {
          return {
            x: point.plotX + (this.chart as Highcharts.Chart).plotLeft - labelWidth / 2,
            y: point.plotY + (this.chart as Highcharts.Chart).plotTop - labelHeight,
          }
        },
      },
      plotOptions: {
        series: {
          point: {
            events: {
              mouseOver: function () {
                const p = this as any
                hoveredRef.current = { rawTitle: p.options.rawTitle || p.name, x: p.x, x2: p.x2 }
                hoverRef.current({ rawTitle: p.options.rawTitle || p.name, ms: p.x })
              },
              mouseOut: function () {
                hoveredRef.current = null
                hoverRef.current(null)
              },
            },
          },
        },
      },
      legend: { enabled: false },
      series: [{ name: 'activities', data: pointData as any }],
      navigator: { enabled: true },
      scrollbar: { enabled: true },
      rangeSelector: { enabled: true },
    })
    registerChart(chartRef.current)
    return () => {
      if (chartRef.current) {
        unregisterChart(chartRef.current)
        chartRef.current.destroy()
        chartRef.current = null
      }
    }
  }, [data])

  if (!data) {
    return (
      <div className="flex h-40 items-center justify-center text-gray-400">
        {loading ? 'Loading…' : 'No data'}
      </div>
    )
  }
  return (
    <div
      ref={containerRef}
      onMouseMove={(e) => {
        const hovered = hoveredRef.current
        const chart = chartRef.current
        if (!hovered || !chart) return
        const rect = e.currentTarget.getBoundingClientRect()
        const ms = chart.xAxis[0].toValue(e.clientX - rect.left, false)
        hoverRef.current({ rawTitle: hovered.rawTitle, ms: Math.min(Math.max(ms, hovered.x), hovered.x2) })
      }}
    />
  )
}
