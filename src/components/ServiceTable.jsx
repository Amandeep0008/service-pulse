import { serviceStatus } from '../status.js'
import React from 'react'
import { number, percent, latency } from '../format.js'

function StatusBadge({ rate }) {
  const status = serviceStatus(rate)
  return <span className="status-badge" data-status={status}>{status}</span>
}

export default function ServiceTable({ items }) {
  const sorted = [...items].sort((a,b) =>
    (b.summary?.errorRatePct ?? -1) - (a.summary?.errorRatePct ?? -1))
  return <section>
    <h2>Service breakdown</h2>
    <div className="scroll">
      <table>
        <thead><tr><th>Service</th><th>Requests</th><th>Errors</th>
          <th aria-sort="descending">Error rate ↓</th><th>P95 latency</th><th>Status</th></tr></thead>
        <tbody>{sorted.map(({service, summary}) =>
          <tr key={service}><th scope="row">{service}</th>
            <td>{number(summary?.requests)}</td><td>{number(summary?.errors)}</td>
            <td><b>{percent(summary?.errorRatePct)}</b></td>
            <td>{latency(summary?.highestP95)}</td>
            <td><StatusBadge rate={summary?.errorRatePct} /></td></tr>)}</tbody>
      </table>
    </div>
    <small className="status-note">
      Status thresholds are illustrative assumptions, not official service reliability targets. Healthy: below 1% · Watch: 1% to below 3% · Critical: 3% or higher.
    </small>
  </section>
}
