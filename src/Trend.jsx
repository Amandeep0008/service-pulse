import React from 'react'

export default function Trend({ daily }) {
  const valid = daily.filter(p => p.errorRatePct !== null)
  if (!valid.length) return <section>No complete daily observations for the trend.</section>

  const max = Math.max(...valid.map(p => p.errorRatePct))
  const step = Math.max(0.01, Math.ceil(max * 25) / 100)
  const x = i => i / 29 * 100
  const y = errorRatePct => 100 - errorRatePct / (step * 4) * 100
  const gaps = daily.filter(p => p.errorRatePct === null)
  const label = date => new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', timeZone: 'UTC'
  })

  return <section>
    <h2>Error rate trend <span>Last 30 days</span></h2>
    <div className="plot" role="img" aria-label="Daily weighted error rate over 30 days">
      {[0,1,2,3,4].map(i => <div className="grid" key={i} style={{bottom: i * 25 + '%'}}>
        <span>{(step * i).toFixed(2)}%</span>
      </div>)}
      <svg width="100%" height="100%" aria-hidden="true">
        {daily.map(({date, errorRatePct}, i) => {
          if (errorRatePct === null) return null
          const previous = daily[i-1]?.errorRatePct
          return <g key={date}>
            {previous != null && <line x1={x(i-1)+'%'} y1={y(previous)+'%'}
              x2={x(i)+'%'} y2={y(errorRatePct)+'%'} />}
            <circle cx={x(i)+'%'} cy={y(errorRatePct)+'%'} r="3">
              <title>{label(date)} · {errorRatePct.toFixed(2)}%</title>
            </circle>
          </g>
        })}
      </svg>
      {[0, 7, 14, 21, 29].map(i => <span className="tick" key={i}
        style={{left: x(i)+'%'}}>{label(daily[i].date)}</span>)}
    </div>
    {!!gaps.length && <small>Gaps indicate incomplete reporting or zero traffic · {gaps.map(p => label(p.date)).join(', ')}</small>}
  </section>
}
