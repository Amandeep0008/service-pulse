const ERROR_RATE_THRESHOLDS = { watch: 1, critical: 3 }

export function serviceStatus(rate) {
  if (!Number.isFinite(rate)) return 'No data'
  if (rate >= ERROR_RATE_THRESHOLDS.critical) return 'Critical'
  if (rate >= ERROR_RATE_THRESHOLDS.watch) return 'Watch'
  return 'Healthy'
}
