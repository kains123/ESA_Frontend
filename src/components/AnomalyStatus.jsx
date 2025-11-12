import React from 'react';

/**
 * AnomalyStatus
 * Shows, for the latest accepted tick:
 *  - Ground truth: Anomaly/Normal (from labels.csv)
 *  - Model flag:   Anomaly/Normal (from thresholding)
 *  - Classification: TP / TN / FP / FN
 */
export default function AnomalyStatus({ truth, flag }) {
  if (truth === null || flag === null || truth === undefined || flag === undefined) {
    return (
      <div className="card">
        <h2>Current status</h2>
        <p style={{color:'#94a3b8'}}>Waiting for data…</p>
      </div>
    );
  }

  const gt = truth ? 'Anomaly' : 'Normal';
  const md = flag  ? 'Anomaly' : 'Normal';

  let cls = '—';
  let color = '#64748b';
  if (truth && flag) { cls = 'TP (correct anomaly)'; color = '#16a34a'; }
  else if (!truth && !flag) { cls = 'TN (correct normal)'; color = '#16a34a'; }
  else if (!truth && flag) { cls = 'FP (false alarm)'; color = '#b91c1c'; }
  else if (truth && !flag) { cls = 'FN (missed anomaly)'; color = '#b91c1c'; }

  return (
    <div className="card">
      <h2>Current status</h2>
      <div style={{display:'flex', gap:24, alignItems:'center'}}>
        <div><b>Ground truth:</b> {gt}</div>
        <div><b>Model:</b> {md}</div>
        <div><b>Classification:</b> <span style={{color}}>{cls}</span></div>
      </div>
    </div>
  );
}
