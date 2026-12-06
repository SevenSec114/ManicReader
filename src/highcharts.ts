import Highcharts from 'highcharts'
import 'highcharts/modules/xrange'

const charts = new Set<Highcharts.Chart>()

export function registerChart(chart: Highcharts.Chart) {
  charts.add(chart)
}

export function unregisterChart(chart: Highcharts.Chart) {
  charts.delete(chart)
}

export function refreshChartTheme() {
  const opts = themeOptions()
  Highcharts.setOptions(opts)
  charts.forEach((chart) => {
    chart.update(opts, false, false, false)
    chart.redraw(false)
  })
}

function themeOptions() {
  const dark = document.documentElement.classList.contains('dark')
  const text = dark ? '#ffffff' : '#333333'
  const muted = dark ? '#9e9e9e' : '#666666'
  return {
    chart: {
      backgroundColor: 'transparent',
      plotBorderColor: dark ? '#404040' : '#cccccc',
      style: { color: text },
    },
    title: { style: { color: text } },
    subtitle: { style: { color: muted } },
    credits: { enabled: false },
    xAxis: {
      lineColor: dark ? '#6b6b6b' : '#333333',
      tickColor: dark ? '#6b6b6b' : '#333333',
      gridLineColor: dark ? '#333333' : '#e6e6e6',
      labels: { style: { color: text } },
      title: { style: { color: muted } },
    },
    yAxis: {
      lineColor: dark ? '#6b6b6b' : '#333333',
      tickColor: dark ? '#6b6b6b' : '#333333',
      gridLineColor: dark ? '#333333' : '#e6e6e6',
      labels: { style: { color: text } },
      title: { style: { color: muted } },
    },
    legend: {
      itemStyle: { color: text },
      itemHoverStyle: { color: dark ? '#ffffff' : '#000000' },
    },
    tooltip: {
      backgroundColor: dark ? 'rgba(43, 43, 43, 0.95)' : 'rgba(255, 255, 255, 0.85)',
      borderColor: dark ? 'rgba(255, 255, 255, 0.28)' : '#666666',
      style: { color: text },
    },
    navigator: {
      maskFill: dark ? 'rgba(56, 116, 200, 0.15)' : 'rgba(56, 116, 200, 0.2)',
    },
    plotOptions: {
      series: {
        dataLabels: { style: { color: text, textOutline: '4px contrast' } },
      },
      column: {
        dataLabels: { style: { color: text, textOutline: '4px contrast' } },
      },
    },
  }
}

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refreshChartTheme)
refreshChartTheme()

export default Highcharts
