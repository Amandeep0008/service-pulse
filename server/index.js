import { dailySeries } from './dailySeries.js'
import express from 'express'
import { readFileSync } from 'node:fs'
import { cleanData } from './cleanData.js'
import { dashboard, daysEnding } from './metrics.js'

const input = JSON.parse(readFileSync(new URL('../service-usage.json', import.meta.url), 'utf8'))
const { rows, issues } = cleanData(input)
const availableServices = [...new Set(rows.map(row => row.service))].sort()
const reportDate = rows.map(row => row.date).sort().at(-1)
const missing = []
for (const date of daysEnding(reportDate, 30)) {
  for (const service of availableServices) {
    if (!rows.some(row => row.date === date && row.service === service)) {
      missing.push({ date, service })
    }
  }
}
const dataQuality = { rawCount: input.length, cleanedCount: rows.length, issues, missing }

const app = express()
app.get(['/api/dashboard', '/api/usage'], (req, res) => {
  const { service } = req.query
  if (service !== undefined && !availableServices.includes(service)) {
    return res.status(400).json({ error: 'Unknown service', availableServices })
  }
  const selected = service ? rows.filter(row => row.service === service) : rows
  const services = service ? [service] : availableServices
  if (req.path.startsWith('/api/usage')) {
    const daily = dailySeries(selected, reportDate, services)
    return res.json({ rows: selected, dataQuality, daily })
  }
  const result = dashboard(selected, reportDate, services)
  res.json({ ...result, availableServices, dataQuality })
})

const port = Number(process.env.PORT || 3000)
app.listen(port, error => {
  if (error) {
    console.error(error.code === 'EADDRINUSE'
      ? 'API port ' + port + ' is busy. Stop the other server or set PORT to a free port.'
      : error.message)
    process.exit(1)
  }
  console.log('Service Pulse listening on port', port)
})
