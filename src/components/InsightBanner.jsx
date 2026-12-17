import React from 'react'

export default function InsightBanner({ data }) {
  const { insight, breakdown } = data
  const skipped = breakdown.filter(item => item.comparison.changePoints === null)
  const comparison = breakdown.find(item => item.service === insight?.service)?.comparison
  const digits = insight?.changePoints < 0.01 ? 4 : 2
  return <aside className={comparison && digits === 2 ? 'warning' : ''}>
    {comparison ? <>
      <strong>{insight.service} error rate rose by {insight.changePoints.toFixed(digits)} percentage points</strong>
      <div>Weighted error rate increased from {comparison.previous.errorRatePct.toFixed(digits)}% in the preceding week to {comparison.latest.errorRatePct.toFixed(digits)}% in the latest seven days.</div>
    </> : <strong>{skipped.length === breakdown.length ? 'Weekly comparison unavailable' : 'No weekly increase in error rate'}</strong>}
    {!!skipped.length && <small>Excluded from comparison due to incomplete coverage or zero traffic: {skipped.map(x => x.service).join(', ')}.</small>}
  </aside>
}
