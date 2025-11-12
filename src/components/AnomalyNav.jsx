import React from 'react';

export default function AnomalyNav({ events = [], currentId, onJump }) {
  if (!events.length) {
    return <div className="placeholder small">No annotated anomalies available.</div>;
  }

  return (
    <div className="row" style={{gap: 8, flexWrap: 'wrap'}}>
      <select
        className="input"
        value={currentId || ''}
        onChange={e => onJump(events.find(x => x.id === e.target.value))}
      >
        <option value="">Jump to…</option>
        {events.map(ev => (
          <option key={ev.id} value={ev.id}>
            {ev.id} · {ev.category} · {new Date(ev.start).toLocaleString()} → {new Date(ev.end).toLocaleString()}
          </option>
        ))}
      </select>
      <button className="btn" onClick={() => onJump('prev')}>◀ Prev</button>
      <button className="btn" onClick={() => onJump('next')}>Next ▶</button>
    </div>
  );
}
