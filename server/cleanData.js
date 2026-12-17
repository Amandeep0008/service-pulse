export function cleanData(input) {
  const rows = []
  const issues = []
  const groups = new Map()

  for (const row of input) {
    const { date, service, region, requests, errors, p95_ms, cost_usd } = row
    const key = [date, service.trim().toLowerCase(), region].join('|')
    if (!groups.has(key)) groups.set(key, new Map())
    const group = groups.get(key)
    const signature = JSON.stringify([service, requests, errors, p95_ms, cost_usd])
    if (group.has(signature)) issues.push({ type: 'duplicate', row })
    else group.set(signature, row)
  }

  for (const group of groups.values()) {
    const candidates = [...group.values()]
    const service = candidates[0].service.trim().toLowerCase()
    // Prefer a single canonical spelling. This is an assumption, not a verified correction.
    const canonical = candidates.filter(row => row.service === service)
    const chosen = candidates.length === 1 ? candidates[0]
      : canonical.length === 1 ? canonical[0] : null
    for (const row of candidates) {
      if (row !== chosen) issues.push({ type: 'conflict', row })
    }
    if (!chosen) continue
    if (chosen.p95_ms == null) issues.push({ type: 'missingLatency', row: chosen })
    if (chosen.cost_usd < 0) issues.push({ type: 'negativeCost', row: chosen })
    rows.push({ ...chosen, service })
  }
  return { rows, issues }
}
