import React, { useEffect, useState } from 'react';

export default function ThresholdControl({
  defaultThresh = null,
  onChange,
  onSave,
  min = 0.1,
  max = 10,
  step = 0.01
}) {
  const [t, setT] = useState(
    defaultThresh ?? Number(localStorage.getItem('clientThreshold') || 1.0)
  );

  useEffect(() => { onChange?.(t); }, [t]);

  return (
    <div className="row" style={{alignItems: 'center', gap: 12}}>
      <label>Threshold</label>
      <input type="range" min={min} max={max} step={step} value={t}
             onChange={e => setT(Number(e.target.value))}
             style={{width: 240}}/>
      <input className="input" type="number" step={step} value={t}
             onChange={e => setT(Number(e.target.value || 0))} style={{width:100}}/>
      <button className="btn" onClick={() => {
        localStorage.setItem('clientThreshold', String(t));
        onSave?.(t);
      }}>Save</button>
    </div>
  );
}
