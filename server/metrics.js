export function summarize(rows) {
  let requests = 0
  let errors = 0
  let highestP95 = null
  for (const row of rows) {
    requests += row.requests
    errors += row.errors
    if (Number.isFinite(row.p95_ms) && (!highestP95 || row.p95_ms > highestP95.ms)) {
      highestP95 = { service: row.service, ms: row.p95_ms }
    }
  }
  const errorRatePct = requests > 0 ? errors / requests * 100 : null
  return { requests, errors, errorRatePct, highestP95 }
}

export function daysEnding(end, count) {
  const date = new Date(end)
  const days = []
  for (let i = 0; i < count; i++) {
    days.unshift(date.toISOString().slice(0, 10))
    date.setUTCDate(date.getUTCDate() - 1)
  }
  return days
}

function week(rows, days) {
  const selected = rows.filter(row => days.includes(row.date))
  const missingDays = days.filter(day => !selected.some(row => row.date === day))
  const { requests, errorRatePct } = summarize(selected)
  return { start: days[0], end: days[6], missingDays, requests, errorRatePct }
}

export function compareWeeks(rows, end) {
  const dates = daysEnding(end, 14)
  const previous = week(rows, dates.slice(0, 7))
  const latest = week(rows, dates.slice(7))
  const complete = [previous, latest].every(w => !w.missingDays.length && w.requests > 0)
  const changePoints = complete ? latest.errorRatePct - previous.errorRatePct : null
  return { previous, latest, changePoints }
}

export function dashboard(rows, reportDate, services) {
  const today = rows.filter(row => row.date === reportDate)
  const breakdown = services.map(service => {
    const history = rows.filter(row => row.service === service)
    const current = history.filter(row => row.date === reportDate)
    return {
      service,
      summary: current.length ? summarize(current) : null,
      comparison: compareWeeks(history, reportDate)
    }
  })
  const worsening = breakdown.filter(item => item.comparison.changePoints > 0)
  worsening.sort((a, b) => b.comparison.changePoints - a.comparison.changePoints)
  const insight = worsening.length ? {
    service: worsening[0].service,
    changePoints: worsening[0].comparison.changePoints
  } : null
  return { reportDate, summary: today.length ? summarize(today) : null, breakdown, insight }
}
