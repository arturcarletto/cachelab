export type CacheMode = 'ON' | 'OFF' | 'MIXED' | 'UNKNOWN' | string

export interface SummaryMetric {
  endpoint: string
  scenario: string
  cacheMode: CacheMode
  requests: number
  hits: number
  misses: number
  hitRate: number
  avgLatencyMs: number
  maxLatencyMs: number
}

export interface RawMetric {
  id: number
  endpointName: string
  scenario: string | null
  cacheHit: boolean
  cacheKey: string | null
  latencyMs: number
  dbLatencyMs: number | null
  createdAt: string
}
