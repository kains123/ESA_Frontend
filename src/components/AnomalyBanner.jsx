
import React from 'react'

export default function AnomalyBanner({ alert }) {
  if (!alert) return null
  const { flag, critical, severe } = alert
  if (!flag && !critical && !severe) return null

  const level = severe ? 'SEVERE' : (critical ? 'CRITICAL' : 'WARNING')
  const color = severe ? '#b91c1c' : (critical ? '#c2410c' : '#ca8a04')
  return (
    <div className="banner" style={{ background: color, color:'#000', borderRadius:8, padding:'10px 12px', margin:'12px 0' }}>
      <strong>Anomaly detected ({level})</strong> — The aggregated MAE crossed the threshold.
    </div>
  )
}
