
import React from 'react'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

export default function AggregateMAEChart({ labels, agg, threshold, critical, severe }) {
  const data = {
    labels,
    datasets: [
      {
        label: 'Aggregated MAE',
        data: agg,
        borderWidth: 3,
        pointRadius: 0,
        tension: 0.25,
        borderColor: '#FFD400', // neon yellow
      },
      {
        label: 'threshold',
        data: agg.map(() => threshold),
        borderDash: [6, 6],
        borderWidth: 2,
        pointRadius: 0,
        borderColor: '#facc15'
      },
      {
        label: 'critical',
        data: agg.map(() => critical),
        borderDash: [6, 6],
        borderWidth: 2,
        pointRadius: 0,
        borderColor: '#fb923c'
      },
      {
        label: 'severe',
        data: agg.map(() => severe),
        borderDash: [6, 6],
        borderWidth: 2,
        pointRadius: 0,
        borderColor: '#ef4444'
      }
    ]
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: { legend: { labels: { color: '#e2e8f0' } } },
    scales: {
      x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(226,232,240,0.12)' }, title: { display: true, text: 'Time', color:'#94a3b8' } },
      y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(226,232,240,0.12)' }, title: { display: true, text: 'Aggregated MAE', color:'#94a3b8' } }
    }
  }

  return <div style={{height: 320}}><Line data={data} options={options} /></div>
}
