import type { SummaryMetric, RawMetric } from './types'

const BASE_URL = ''

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`HTTP ${res.status} - ${text || res.statusText}`)
  }
  return res.json() as Promise<T>
}

export async function fetchSummary(): Promise<SummaryMetric[]> {
  const res = await fetch(`${BASE_URL}/cachelab/metrics/summary`)
  return handleResponse<SummaryMetric[]>(res)
}

export async function fetchRaw(): Promise<RawMetric[]> {
  const res = await fetch(`${BASE_URL}/cachelab/metrics/raw`)
  return handleResponse<RawMetric[]>(res)
}

export async function deleteScenario(
  scenario: string,
  endpoint?: string
): Promise<void> {
  const params = new URLSearchParams()
  params.set('scenario', scenario)
  if (endpoint) {
    params.set('endpoint', endpoint)
  }
  const res = await fetch(
    `${BASE_URL}/cachelab/metrics/scenario?${params.toString()}`,
    {
      method: 'DELETE'
    }
  )
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(
      `Erro ao apagar cenário: HTTP ${res.status} ${text || res.statusText}`
    )
  }
}

export async function renameScenario(
  oldScenario: string,
  newScenario: string,
  endpoint?: string
): Promise<void> {
  const body: Record<string, unknown> = {
    oldScenario,
    newScenario
  }
  if (endpoint) {
    body.endpoint = endpoint
  }

  const res = await fetch(`${BASE_URL}/cachelab/metrics/scenario/rename`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(
      `Erro ao renomear cenário: HTTP ${res.status} ${text || res.statusText}`
    )
  }
}
