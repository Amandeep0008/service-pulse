import React from 'react'

export default function KpiCard({ label, value, children }) {
  return <section>{label}<strong>{value}</strong><small>{children}</small></section>
}
