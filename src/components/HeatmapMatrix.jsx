// src/components/HeatmapMatrix.jsx
import React, { useMemo, useRef } from 'react'
import { Chart as ChartJS, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js'
import { MatrixController, MatrixElement } from 'chartjs-chart-matrix'
import { Chart } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, MatrixController, MatrixElement, Tooltip, Legend)

// Simple color scale low→high (cyan→red)
function colorFor(v, vmax) {
  const t = Math.max(0, Math.min(1, (v ?? 0) / (vmax || 1e-6)))
  const c1 = [14, 165, 233]
  const c2 = [239, 68, 68]
  const r = Math.round(c1[0] + t * (c2[0] - c1[0]))
  const g = Math.round(c1[1] + t * (c2[1] - c1[1]))
  const b = Math.round(c1[2] + t * (c2[2] - c1[2]))
  return `rgb(${r},${g},${b})`
}

/**
 * HeatmapMatrix
 * dataRows: number[][] where dataRows[i][c] is MAE of channel c at time i
 */
export default function HeatmapMatrix({ dataRows, channelNames }) {
  if (!dataRows || !dataRows.length || !dataRows[0]?.length) {
    return (
      <div style={{ height: 420, display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#94a3b8' }}>
        Loading heatmap data or no data available...
      </div>
    )
  }

  const rows = dataRows.length
  const cols = dataRows[0].length
  const vmax = Math.max(...dataRows.flat().map(x => (Number.isFinite(x) ? x : 0)), 0.0001)

  // Build matrix points once per rows/cols/data
  const points = useMemo(() => {
    const out = new Array(rows * cols)
    let k = 0
    for (let i = 0; i < rows; i++) {
      const row = dataRows[i]
      for (let c = 0; c < cols; c++) {
        out[k++] = { x: i, y: c, v: row[c] }
      }
    }
    return out
  }, [rows, cols, dataRows])

  // ---- Scriptable cell sizing (SAFE) ----
  const cellWidth = (ctx) => {
    const area = ctx?.chart?.chartArea
    if (!area) return 0 // first layout pass
    return Math.max(1, area.width / Math.max(rows, 1) - 1) // rows are on x
  }
  const cellHeight = (ctx) => {
    const area = ctx?.chart?.chartArea
    if (!area) return 0
    return Math.max(1, area.height / Math.max(cols, 1) - 1) // cols are on y
  }

  // Stable dataset identity prevents “canvas already in use” & flicker
  const data = useMemo(() => ({
    datasets: [{
      id: 'mae-heatmap',
      label: 'Per-channel MAE',
      data: points,
      parsing: false,
      backgroundColor: (ctx) => colorFor(ctx?.raw?.v ?? 0, vmax),
      borderWidth: 0,
      width: cellWidth,
      height: cellHeight,
      hoverBackgroundColor: (ctx) => colorFor(ctx?.raw?.v ?? 0, vmax),
    }]
  }), [points, vmax])

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    transitions: {
      active: { animation: { duration: 0 } },
      resize: { animation: { duration: 0 } }
    },
    plugins: { 
      legend: { display: false }, 
      tooltip: {
        callbacks: {
          title: (items) => {
            const i = items[0].raw.x
            const c = items[0].raw.y
            const ch = channelNames?.[c] ?? `ch${c}`
            return `t=${i}, ${ch}`
          },
          label: (item) => `MAE: ${item.raw?.v?.toFixed(4)}`
        }
      }
    },
    // x = time index, y = channel index
    scales: {
      x: {
        type: 'linear',
        position: 'top',
        ticks: { color: '#94a3b8', autoSkip: true, maxTicksLimit: 12 },
        grid: { color: 'rgba(226,232,240,0.08)' },
        min: 0,
        max: Math.max(rows - 1, 0)
      },
      y: {
        type: 'linear',
        reverse: false,
        ticks: {
          color: '#94a3b8',
          autoSkip: true,
          maxTicksLimit: 36,                // don’t show all channel labels
          callback: (v) => {
            const idx = Math.round(v)
            return channelNames?.[idx] ?? `ch${idx}`
          }
        },
        grid: { color: 'rgba(226,232,240,0.08)' },
        min: -0.5,
        max: cols - 0.5                     // make edge cells fully visible
      }
    }
  }), [rows, cols, channelNames])

  return (
    <div style={{ height: 420 }}>
      <Chart
        type="matrix"
        data={data}
        options={options}
        datasetIdKey="id"
        redraw={false}
      />
    </div>
  )
}
