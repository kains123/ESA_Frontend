
import React from 'react'

export default function TopKTable({ lastTopK = [], channelNames = [] }) {
  return (
    <div className="card">
      <h2>Top-K channels (latest tick)</h2>
      <table className="topk">
        <thead>
          <tr><th>#</th><th>Channel</th><th>MAE</th></tr>
        </thead>
        <tbody>
          {lastTopK.map(([idx, v], i) => (
            <tr key={i}>
              <td>{i+1}</td>
              <td>{channelNames[idx] ?? `ch${idx}`}</td>
              <td>{Number(v).toFixed(4)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
