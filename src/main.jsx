import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Trend from './Trend'
import './styles.css'

import KpiCard from './components/KpiCard'
import ServiceFilter from './components/ServiceFilter'
import InsightBanner from './components/InsightBanner'
import ServiceTable from './components/ServiceTable'
import DataQuality from './components/DataQuality'
import { number, percent, latency, date } from './format.js'

function Dashboard({ data, daily }) {
  const { summary, breakdown } = data
  if (!summary || !breakdown.length) return <section>No usage reported for this selection.</section>
  return <>
    <div className="cards">
      <KpiCard label="Total requests" value={number(summary.requests)}>
        {breakdown.filter(x => x.summary).length} of {breakdown.length} services reporting
      </KpiCard>
      <KpiCard label="Weighted error rate" value={percent(summary.errorRatePct)}>
        {number(summary.errors)} reported errors
      </KpiCard>
      <KpiCard label="Highest service P95 latency" value={latency(summary.highestP95)}>
        {summary.highestP95?.service ?? 'Latency unavailable'}
      </KpiCard>
    </div>
    <InsightBanner data={data} />
    <Trend daily={daily} />
    <ServiceTable items={breakdown} />
    <DataQuality quality={data.dataQuality} />
  </>
}

async function get(url, signal) {
  const response = await fetch(url, {signal})
  if (!response.ok) throw new Error('Request failed')
  return response.json()
}

function App() {
  const [service, setService] = useState('')
  const [services, setServices] = useState([])
  const [result, setResult] = useState(null)
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const query = service ? '?service=' + encodeURIComponent(service) : ''
    setResult(null)
    Promise.all(['dashboard', 'usage'].map(path =>
      get('/api/' + path + query, controller.signal)
    )).then(([data, usage]) => {
      if (controller.signal.aborted) return
      setServices(data.availableServices)
      setResult({data, daily: usage.daily})
    }).catch(() => {
      if (!controller.signal.aborted) setResult({error: true})
    })
    return () => controller.abort()
  }, [service, retry])

  return <>
    <header><div><svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#235bda"/>
      <path d="M4 17h6l4-10 5 18 3-8h6" fill="none" stroke="white" strokeWidth="2.2" strokeLinejoin="round"/>
    </svg>ServicePulse</div></header>
    <main>
      <div className="heading">
        <div><h1>Operations overview</h1>
          {result?.data?.reportDate && <span>Reporting date · {date(result.data.reportDate)}</span>}</div>
        <ServiceFilter service={service} services={services} onChange={setService} />
      </div>
      {!result ? <section role="status">Loading usage data…</section>
        : result.error ? <section role="alert">Unable to load usage data. <button onClick={() => setRetry(retry + 1)}>Retry</button></section>
        : <Dashboard {...result} />}
    </main>
  </>
}

createRoot(document.getElementById('root')).render(<App />)
