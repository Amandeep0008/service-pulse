import { daysEnding, summarize } from './metrics.js'

export function dailySeries(rows, end, services) {
  return daysEnding(end, 30).map(date => {
    const observations = rows.filter(row => row.date === date)
    const complete = services.every(name => observations.some(row => row.service === name))
    return { date, errorRatePct: complete ? summarize(observations).errorRatePct : null }
  })
}
