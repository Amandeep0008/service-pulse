import React from 'react'

export default function ServiceFilter({ service, services, onChange }) {
  return (
    <label>Service<select value={service} onChange={event => onChange(event.target.value)}>
      <option value="">All Services</option>
      {services.map(name => <option key={name}>{name}</option>)}
    </select></label>
  )
}
