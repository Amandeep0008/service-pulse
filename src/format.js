export const number = n => Number.isFinite(n) ? n.toLocaleString('en-US') : '—'
export const percent = n => Number.isFinite(n) ? n.toFixed(2) + '%' : '—'
export const latency = p => p ? number(p.ms) + ' ms' : '—'
export const date = day => new Date(day).toLocaleDateString('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
})
