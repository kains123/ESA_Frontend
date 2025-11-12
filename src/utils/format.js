
export function formatSeconds(s) {
  const sec = Number(s) || 0
  const m = Math.floor(sec / 60)
  const r = sec % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(r).padStart(2, '0')
  return `${mm}:${ss}`
}
