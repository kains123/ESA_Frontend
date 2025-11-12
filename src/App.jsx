import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReconnectingWebSocket from 'reconnecting-websocket';
import HeatmapMatrix from './components/HeatmapMatrix.jsx';
import AnomalyStrip from './components/AnomalyBanner.jsx';
import TopKTable from './components/TopKTable.jsx';
import AnomalyNav from './components/AnomalyNav.jsx';
import ThresholdControl from './components/ThresholdControl.jsx';
import './styles.css';

const BASE_WS = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws';
const API = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function toInputLocal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0,16); // yyyy-MM-ddTHH:mm
}
function fromInputLocal(val) {
  const d = new Date(val);
  d.setMinutes(d.getMinutes() + d.getTimezoneOffset());
  return d.toISOString();
}

export default function App() {
  const [split, setSplit] = useState('train');
  const [normalizePerChannel, setNormalizePerChannel] = useState(false);
  const [connected, setConnected] = useState(false);

  // streaming state
  const [featureNames, setFeatureNames] = useState([]);
  const [rows, setRows] = useState([]);         // number[][] (time × channels)
  const [flags, setFlags] = useState([]);       // model flags from server
  const [truths, setTruths] = useState([]);     // ground-truth 0/1
  const [lastTopK, setLastTopK] = useState([]);
  const [lastAgg, setLastAgg] = useState(null);
  const [summary, setSummary] = useState(null);

  // navigation & threshold
  const [startAtISO, setStartAtISO] = useState('');
  const [events, setEvents] = useState([]);     // [{id, start, end, category}]
  const [currentEventId, setCurrentEventId] = useState(null);
  const [clientThresh, setClientThresh] = useState(() => Number(localStorage.getItem('clientThreshold') || 1.0));
  const [clientFlag, setClientFlag] = useState(null); // boolean

  // paint throttling
  const lastPaint = useRef(0);
  const PAINT_EVERY_MS = 200;

  const wsUrl = useMemo(() => {
    try {
      const u = new URL(BASE_WS);
      u.searchParams.set('split', split);
      if (startAtISO) u.searchParams.set('start_at', startAtISO); // backend reads ISO8601
      return u.toString();
    } catch (e) {
      console.error('Invalid VITE_WS_URL', BASE_WS, e);
      return null;
    }
  }, [split, startAtISO]);

  // fetch anomaly catalog once per split
  useEffect(() => {
    fetch(`${API}/api/events?split=${split}`)
      .then(r => r.ok ? r.json() : Promise.resolve([]))
      .then(list => setEvents(Array.isArray(list) ? list : []))
      .catch(() => setEvents([]));
  }, [split]);

  // connect WS
  useEffect(() => {
    if (!wsUrl) return;

    const rws = new ReconnectingWebSocket(wsUrl);

    // reset rolling buffers on (re)connect
    setRows([]); setFlags([]); setTruths([]);
    setLastTopK([]); setLastAgg(null); setSummary(null);
    setCurrentEventId(null);

    const onOpen = () => setConnected(true);
    const onClose = () => setConnected(false);
    const onMsg = (ev) => {
      try {
        const msg = JSON.parse(ev.data);

        if (msg.type === 'config') {
          const p = msg.payload || {};
          setSummary(p);
          setFeatureNames(p.feature_names || []);
          // also accept event catalog pushed by server if present
          if (Array.isArray(p.events) && !events.length) setEvents(p.events);
          return;
        }

        if (msg.type === 'tick') {
          const now = performance.now();
          // append immediately to logical buffers
          const row = Array.isArray(msg.mae_ch) ? msg.mae_ch : (Array.isArray(msg.mae_row) ? msg.mae_row : []);
          setRows(prev => {
            const next = [...prev, row];
            // limit to last 800 cols of time axis to keep GPU happy
            if (next.length > 800) next.shift();
            return next;
          });
          setFlags(prev => [...prev, Boolean(msg?.anomaly?.flag)].slice(-800));
          setTruths(prev => [...prev, Number(msg?.truth || 0)].slice(-800));
          setLastTopK(msg.topk || []);
          if (typeof msg.agg === 'number') setLastAgg(msg.agg);

          // client-side decision using adjustable threshold
          if (typeof msg.agg === 'number' && Number.isFinite(clientThresh)) {
            setClientFlag(msg.agg >= clientThresh);
          }

          // paint throttling: only force React into repaint every PAINT_EVERY_MS
          if (now - lastPaint.current < PAINT_EVERY_MS) return;
          lastPaint.current = now;
        }
      } catch (e) {
        console.error('Malformed WS tick:', e);
      }
    };

    rws.addEventListener('open', onOpen);
    rws.addEventListener('close', onClose);
    rws.addEventListener('message', onMsg);
    return () => {
      rws.removeEventListener('open', onOpen);
      rws.removeEventListener('close', onClose);
      rws.removeEventListener('message', onMsg);
      rws.close();
    };
  }, [wsUrl, clientThresh]);

  // quick jump handlers
  const jumpTo = (target) => {
    if (!events.length) return;
    let idx = currentEventId ? events.findIndex(e => e.id === currentEventId) : -1;

    if (target === 'prev') {
      idx = idx <= 0 ? 0 : idx - 1;
      setCurrentEventId(events[idx].id);
      setStartAtISO(events[idx].start);
      return;
    }
    if (target === 'next') {
      idx = idx < 0 ? 0 : Math.min(idx + 1, events.length - 1);
      setCurrentEventId(events[idx].id);
      setStartAtISO(events[idx].start);
      return;
    }
    if (typeof target === 'object' && target?.start) {
      setCurrentEventId(target.id);
      setStartAtISO(target.start);
    }
  };

  // derived: current classification string
  const cls = useMemo(() => {
    if (clientFlag == null || truths.length === 0) return null;
    const gt = truths[truths.length - 1] === 1;
    if (gt && clientFlag)  return { code: 'TP', text: 'correct anomaly', color: '#10b981' };
    if (!gt && !clientFlag) return { code: 'TN', text: 'correct normal',  color: '#10b981' };
    if (!gt && clientFlag)  return { code: 'FP', text: 'false alarm',      color: '#f59e0b' };
    return { code: 'FN', text: 'missed anomaly', color: '#ef4444' };
  }, [clientFlag, truths]);

  const C = featureNames.length;

  return (
    <div className="container">
      <header>
        <h1>ESA Anomaly — All‑channel MAE</h1>
        <div className={connected ? 'badge online' : 'badge offline'}>{connected ? 'LIVE' : 'DISCONNECTED'}</div>
      </header>

      <div className="controls card">
        <div className="row" style={{gap: 12, flexWrap: 'wrap'}}>
          <label>Split</label>
          {['train','val','test'].map(s => (
            <button key={s} onClick={() => setSplit(s)} className={split===s ? 'btn active' : 'btn'}>{s}</button>
          ))}

          <label style={{marginLeft:16}}>Start datetime</label>
          <input
            className="input"
            type="datetime-local"
            value={toInputLocal(startAtISO)}
            onChange={e => setStartAtISO(fromInputLocal(e.target.value))}
            placeholder="YYYY‑MM‑DDThh:mm"
            style={{minWidth: 240}}
          />

          <label className="chk" style={{marginLeft:8}}>
            <input type="checkbox" checked={normalizePerChannel}
                   onChange={e=>setNormalizePerChannel(e.target.checked)} />
            Per‑channel normalize (heatmap)
          </label>
        </div>

        {summary && (
          <div className="row small">
            <span>Channels: <b>{summary.n_channels}</b></span>
            <span style={{marginLeft:12}}>Aggregate: <b>{summary.aggregate}</b></span>
            <span style={{marginLeft:12}}>Scale: <b>{summary.ch_scale}</b></span>
            {typeof lastAgg === 'number' && (
              <span style={{marginLeft:12}}>Agg (latest): <b>{lastAgg.toFixed(4)}</b></span>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <h2>Current status</h2>
        <div className="row" style={{gap: 24}}>
          <div>Ground truth: <b>{truths.at(-1) ? 'Anomaly' : 'Normal'}</b></div>
          <div>Model (client): <b>{clientFlag ? 'Anomaly' : 'Normal'}</b></div>
          {cls && (
            <div>Classification: <b style={{color: cls.color}}>{cls.code}</b> <span style={{color: cls.color}}>({cls.text})</span></div>
          )}
        </div>
        <div className="row" style={{marginTop: 8}}>
          <ThresholdControl
            defaultThresh={summary?.threshold}
            onChange={setClientThresh}
            onSave={(t) => {
              // local persistence is immediate; try backend for persistence
              fetch(`${API}/api/threshold`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ split, threshold: t })
              }).catch(()=>{});
            }}
          />
        </div>
      </div>
      <div className="grid-2">
        <div className="card">
          <h2>MAE heatmap (channels × time)</h2>
          {C > 0
            ? <HeatmapMatrix
                dataRows={rows}
                channelNames={featureNames}
                options={{ maxCols: 800, normalizePerChannel }}
              />
            : <div className="placeholder">Waiting for stream…</div>}
        </div>

        <div className="card">
          <h2>Top‑K contributors (latest tick)</h2>
          {/* This component can accept either prop name; keeping compatibility */}
          <TopKTable top={lastTopK} lastTopK={lastTopK} channelNames={featureNames} />
          <div className="overall">
            <div><span className="k">Aggregated score</span><span className="v">{typeof lastAgg==='number' ? lastAgg.toFixed(4) : '-'}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
