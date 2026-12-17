import React from 'react'
import { date } from '../format.js'

export default function DataQuality({ quality }) {
  const messages = {
    duplicate: 'Exact duplicate removed. One copy retained.',
    conflict: 'Excluded by assumption. The lowercase payments-api row was retained. The correct service is unconfirmed.',
    missingLatency: 'Missing P95 left unavailable. Traffic and errors retained.',
    negativeCost: 'Negative cost flagged and preserved. Its cause is unknown.'
  }
  return <details>
    <summary>Data quality <span>All services · {quality.cleanedCount} of {quality.rawCount} rows retained</span></summary>
    <ul>{quality.issues.map(({ type, row }, i) =>
      <li key={i}><b>{date(row.date)} · {row.service}</b> — {messages[type]}</li>)}
      {quality.missing.map(item => <li key={item.date + item.service}>
        <b>{date(item.date)} · {item.service}</b> — No observation. No traffic estimate added.</li>)}
    </ul>
  </details>
}
