export const usd = (n, compact = false) => {
  if (n == null || Number.isNaN(n)) return '—'
  if (compact && Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(n >= 1e7 ? 1 : 2)}M`
  if (compact && Math.abs(n) >= 1e4) return `$${Math.round(n / 1e3)}k`
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}
export const fmtDate = (d, o = { month: 'short', day: 'numeric' }) => new Date(d).toLocaleDateString('en-US', o)
export const fmtTime = (d) => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
export const fmtDateTime = (d) => `${fmtDate(d, { weekday: 'short', month: 'short', day: 'numeric' })}, ${fmtTime(d)}`
export const uid = (p = 'id') => `${p}-${Math.random().toString(36).slice(2, 9)}`
export const firstName = (n = '') => n.trim().split(/\s+/)[0] || 'there'
export function ago(d, now = Date.now()) {
  const s = Math.round((now - new Date(d)) / 1000)
  if (s < 45) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  if (s < 86400 * 2) return 'yesterday'
  if (s < 86400 * 30) return `${Math.round(s / 86400)} days ago`
  return fmtDate(d, { month: 'short', day: 'numeric', year: 'numeric' })
}
export const secs = (n) => (n < 90 ? `${n.toFixed(n < 10 ? 1 : 0)} s` : n < 5400 ? `${Math.round(n / 60)} min` : `${(n / 3600).toFixed(1)} h`)
