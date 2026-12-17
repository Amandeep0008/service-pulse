import { serviceStatus } from '../src/status.js'
import { readFileSync } from 'node:fs'
import { dailySeries } from '../server/dailySeries.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanData } from '../server/cleanData.js'
import { summarize, compareWeeks, daysEnding } from '../server/metrics.js'

const row = { service: 'payments-api', region: 'x', date: '2026-10-30',
  requests: 100, errors: 10, p95_ms: 80, cost_usd: 2 }

test('weights error rates by traffic', () => {
  const result = summarize([row, { ...row, requests: 900 }])
  assert.equal(result.errorRatePct, 2)
})

test('removes identical copies but keeps other regions', () => {
  const result = cleanData([row, { ...row }, { ...row, region: 'y' }])
  assert.equal(result.rows.length, 2)
  assert.equal(result.issues[0].type, 'duplicate')
})

test('keeps lowercase record regardless of order and flags the conflicting row', () => {
  const other = { ...row, service: 'Payments-API', requests: 500 }
  for (const input of [[other, row], [row, other]]) {
    const result = cleanData(input)
    assert.deepEqual(result.rows, [row])
    assert.deepEqual(result.issues, [{ type: 'conflict', row: other }])
  }
})

test('missing latency preserves traffic and never becomes zero', () => {
  const { rows } = cleanData([{ ...row, p95_ms: null }])
  assert.equal(summarize(rows).highestP95, null)
  assert.equal(summarize(rows).requests, 100)
  assert.equal(summarize([...rows, row]).highestP95.ms, 80)
})

test('negative cost is flagged and preserved', () => {
  const result = cleanData([{ ...row, cost_usd: -4 }])
  assert.equal(result.rows[0].cost_usd, -4)
  assert.equal(result.issues[0].type, 'negativeCost')
})

test('zero requests has no defined error rate', () => {
  assert.equal(summarize([{ ...row, requests: 0, errors: 0 }]).errorRatePct, null)
})

const history = daysEnding(row.date, 14).map(date => ({ ...row, date }))
test('compares weighted calendar weeks in percentage points', () => {
  const data = history.slice(0, 13).concat({ ...row, requests: 800 })
  const result = compareWeeks(data, row.date)
  assert.equal(result.previous.start, '2026-10-17')
  assert.equal(result.latest.start, '2026-10-24')
  assert.equal(result.changePoints, -5)
})

test('missing day blocks comparison even with an extra older record', () => {
  const data = history.filter(r => r.date !== '2026-10-19')
  data.push({ ...row, date: '2026-10-16' })
  const result = compareWeeks(data, row.date)
  assert.deepEqual(result.previous.missingDays, ['2026-10-19'])
  assert.equal(result.changePoints, null)
})

test('zero weekly traffic blocks comparison', () => {
  const data = history.map(r => ({ ...r, requests: 0, errors: 0 }))
  assert.equal(compareWeeks(data, row.date).changePoints, null)
})

test('real usage file stays intact and produces the expected report', () => {
  const file = new URL('../service-usage.json', import.meta.url)
  const original = readFileSync(file, 'utf8')
  const input = JSON.parse(original)
  const { rows, issues } = cleanData(input)
  assert.deepEqual(input, JSON.parse(original))
  assert.equal(readFileSync(file, 'utf8'), original)
  assert.equal(input.length, 241)
  assert.equal(rows.length, 239)
  assert.equal(issues.filter(i => i.type === 'duplicate').length, 1)
  assert.deepEqual(issues.filter(i => i.type === 'conflict').map(i => i.row.service), ['Payments-API'])

  const services = [...new Set(rows.map(r => r.service))]
  const end = rows.map(r => r.date).sort().at(-1)
  assert.equal(services.length, 8)
  assert.equal(end, '2026-10-30')
  const latest = rows.filter(r => r.date === end)
  const totals = summarize(latest)
  assert.equal(totals.requests, 1693167)
  assert.equal(totals.errors, 12884)
  assert.equal(totals.errorRatePct.toFixed(2), '0.76')
  const search = latest.find(r => r.service === 'search')
  assert.equal(search.requests, 276439)
  assert.equal(search.errors, 9911)
  assert.equal(search.p95_ms, 1389)

  const gateway = rows.filter(r => r.service === 'web-gateway')
  assert.equal(gateway.length, 29)
  const comparison = compareWeeks(gateway, end)
  assert.deepEqual(comparison.previous.missingDays, ['2026-10-19'])
  assert.equal(comparison.changePoints, null)
  const daily = dailySeries(rows, end, services)
  assert.equal(daily.length, 30)
  assert.equal(daily.at(-1).errorRatePct, totals.errorRatePct)
  assert.deepEqual(daily.filter(d => d.errorRatePct === null), [
    { date: '2026-10-19', errorRatePct: null }
  ])
})

test('status handles missing rates and both inclusive thresholds', () => {
  assert.equal(serviceStatus(null), 'No data')
  assert.equal(serviceStatus(0), 'Healthy')
  assert.equal(serviceStatus(0.99), 'Healthy')
  assert.equal(serviceStatus(1), 'Watch')
  assert.equal(serviceStatus(2.99), 'Watch')
  assert.equal(serviceStatus(3), 'Critical')
})
