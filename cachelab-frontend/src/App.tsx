import { useEffect, useMemo, useState } from 'react'
import { deleteScenario, fetchRaw, fetchSummary, renameScenario } from './api'
import type { CacheMode, RawMetric, SummaryMetric } from './types'
import './App.css'

type EndpointSelection = 'products' | 'customers' | 'both'
type CacheSelection = 'on' | 'off'

interface Selected {
  endpoint: string
  scenario: string
}

type SortableColumn =
  | 'endpoint'
  | 'scenario'
  | 'cacheMode'
  | 'requests'
  | 'hitRate'
  | 'avgLatencyMs'
  | 'maxLatencyMs'

function formatNumber(value: number, decimals = 2): string {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })
}

async function ensureEntity(endpoint: string, body: any): Promise<number> {
  try {
    const res = await fetch(`${endpoint}/1`)
    if (res.ok) {
      const data = (await res.json()) as { id: number }
      if (data && typeof data.id === 'number') {
        return data.id
      }
    }
  } catch {
    // ignora e tenta criar
  }

  const createRes = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  if (!createRes.ok) {
    const txt = await createRes.text().catch(() => '')
    throw new Error(
      `Falha ao criar recurso em ${endpoint}: HTTP ${createRes.status} ${txt}`
    )
  }
  const created = (await createRes.json()) as { id: number }
  if (!created || typeof created.id !== 'number') {
    throw new Error(`Resposta inesperada ao criar recurso em ${endpoint}`)
  }
  return created.id
}

function App() {
  const [summary, setSummary] = useState<SummaryMetric[]>([])
  const [rawMetrics, setRawMetrics] = useState<RawMetric[]>([])
  const [selected, setSelected] = useState<Selected | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [endpointSelection, setEndpointSelection] =
    useState<EndpointSelection>('both')
  const [cacheSelection, setCacheSelection] = useState<CacheSelection>('on')
  const [requestCount, setRequestCount] = useState<number>(50)
  const [scenarioInput, setScenarioInput] = useState<string>('demo-cache-on')

  const [runningTest, setRunningTest] = useState(false)
  const [lastMessage, setLastMessage] = useState<string | null>(null)

  const [scenarioFilter, setScenarioFilter] = useState<string>('')
  const [sortBy, setSortBy] = useState<SortableColumn>('endpoint')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')

  const [renaming, setRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState('')

  const [activeTab, setActiveTab] = useState<'runner' | 'dashboard'>('runner')

  async function reloadMetrics() {
    const [summaryData, rawData] = await Promise.all([
      fetchSummary(),
      fetchRaw()
    ])
    setSummary(summaryData)
    setRawMetrics(rawData)

    if (summaryData.length > 0) {
      const first = summaryData[0]
      setSelected({ endpoint: first.endpoint, scenario: first.scenario })
    } else {
      setSelected(null)
    }
  }

  useEffect(() => {
    async function load() {
      try {
        setLoading(true)
        setError(null)
        await reloadMetrics()
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? err.message : 'Erro desconhecido')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const endpointsGrouped = useMemo(() => {
    const map = new Map<string, Set<string>>()
    summary.forEach(s => {
      if (!map.has(s.endpoint)) {
        map.set(s.endpoint, new Set())
      }
      map.get(s.endpoint)!.add(s.scenario)
    })
    return Array.from(map.entries()).map(([endpoint, scenarios]) => ({
      endpoint,
      scenarios: Array.from(scenarios)
    }))
  }, [summary])

  const filteredAndSortedSummary = useMemo(() => {
    const term = scenarioFilter.trim().toLowerCase()

    const filtered = summary.filter(row => {
      const scenario = row.scenario || ''
      return term === '' || scenario.toLowerCase().includes(term)
    })

    const sorted = [...filtered].sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1

      switch (sortBy) {
        case 'endpoint':
          return a.endpoint.localeCompare(b.endpoint) * dir
        case 'scenario':
          return (a.scenario || '').localeCompare(b.scenario || '') * dir
        case 'cacheMode':
          return (String(a.cacheMode) || '').localeCompare(
            String(b.cacheMode) || ''
          ) * dir
        case 'requests':
          return (a.requests - b.requests) * dir
        case 'hitRate':
          return (a.hitRate - b.hitRate) * dir
        case 'avgLatencyMs':
          return (a.avgLatencyMs - b.avgLatencyMs) * dir
        case 'maxLatencyMs':
          return (a.maxLatencyMs - b.maxLatencyMs) * dir
        default:
          return 0
      }
    })

    return sorted
  }, [summary, scenarioFilter, sortBy, sortDir])

  const filteredMetrics = useMemo(() => {
    if (!selected) return []
    return rawMetrics.filter(
      m =>
        m.endpointName === selected.endpoint &&
        m.scenario === selected.scenario
    )
  }, [rawMetrics, selected])

  const selectedSummary = useMemo(() => {
    if (!selected) return undefined
    return summary.find(
      s => s.endpoint === selected.endpoint && s.scenario === selected.scenario
    )
  }, [summary, selected])

  function toggleSort(column: SortableColumn) {
    if (sortBy === column) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortBy(column)
      setSortDir('desc')
    }
  }

  function renderSortIcon(column: SortableColumn) {
    if (sortBy !== column) return '↕'
    return sortDir === 'asc' ? '↑' : '↓'
  }

  async function handleRunExperiment() {
    try {
      setRunningTest(true)
      setError(null)
      setLastMessage(null)

      const scenario = scenarioInput.trim() || 'sem-nome'

      const [productId, customerId] = await Promise.all([
        endpointSelection === 'customers'
          ? Promise.resolve<number | null>(null)
          : ensureEntity('/products', {
              name: 'Produto Demo CacheLab',
              price: 123.45
            }),
        endpointSelection === 'products'
          ? Promise.resolve<number | null>(null)
          : ensureEntity('/customers', {
              name: 'Cliente Demo CacheLab',
              email: 'demo@cachelab.local'
            })
      ])

      const totalRequestsPerIteration =
        endpointSelection === 'both' ? 2 : 1
      const totalExpectedRequests = totalRequestsPerIteration * requestCount

      for (let i = 0; i < requestCount; i++) {
        const promises: Promise<Response>[] = []
        const params = new URLSearchParams()
        params.set('scenario', scenario)
        if (cacheSelection === 'off') {
          params.set('cacheMode', 'off')
        }

        if (
          (endpointSelection === 'products' ||
            endpointSelection === 'both') &&
          productId != null
        ) {
          promises.push(
            fetch(`/products/${productId}?${params.toString()}`)
          )
        }

        if (
          (endpointSelection === 'customers' ||
            endpointSelection === 'both') &&
          customerId != null
        ) {
          promises.push(
            fetch(`/customers/${customerId}?${params.toString()}`)
          )
        }

        if (promises.length > 0) {
          await Promise.all(promises)
        }
      }

      await reloadMetrics()
      setLastMessage(
        `Teste concluído: cenário "${scenario}" · ${totalExpectedRequests} requisições (${endpointSelection}, cache ${cacheSelection === 'on' ? 'ligado' : 'desligado'}).`
      )
    } catch (err) {
      console.error(err)
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao executar experimento'
      )
    } finally {
      setRunningTest(false)
    }
  }

  async function handleDeleteCurrentScenario() {
    if (!selected) return
    const scenario = selected.scenario || ''
    const endpoint = selected.endpoint

    const confirmed = window.confirm(
      `Apagar todas as métricas do cenário "${scenario}" para o endpoint "${endpoint}"?`
    )
    if (!confirmed) {
      return
    }

    try {
      setError(null)
      await deleteScenario(scenario, endpoint)
      setLastMessage(
        `Cenário "${scenario}" apagado para o endpoint "${endpoint}".`
      )
      await reloadMetrics()
    } catch (err) {
      console.error(err)
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao apagar métricas do cenário'
      )
    }
  }

  function startRename() {
    if (!selected) return
    setRenaming(true)
    setRenameValue(selected.scenario || '')
  }

  async function confirmRename() {
    if (!selected) return
    const oldScenario = selected.scenario || ''
    const endpoint = selected.endpoint
    const newName = renameValue.trim()
    if (!newName) {
      setError('O novo nome do cenário não pode ser vazio.')
      return
    }

    try {
      setError(null)
      await renameScenario(oldScenario, newName, endpoint)
      setLastMessage(
        `Cenário renomeado de "${oldScenario}" para "${newName}".`
      )
      setRenaming(false)
      await reloadMetrics()
      setSelected({ endpoint, scenario: newName })
    } catch (err) {
      console.error(err)
      setError(
        err instanceof Error
          ? err.message
          : 'Erro ao renomear cenário'
      )
    }
  }

  function cancelRename() {
    setRenaming(false)
    setRenameValue('')
  }

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="app-header-top">
            <div>
              <h1>CacheLab</h1>
              <p>
                Rode cenários controlados com e sem cache e compare latência média e máxima.
              </p>
            </div>
            <div className="app-header-nav">
              <button
                type="button"
                className={
                  'nav-tab' + (activeTab === 'runner' ? ' nav-tab-active' : '')
                }
                onClick={() => setActiveTab('runner')}
              >
                Experimentos
              </button>
              <button
                type="button"
                className={
                  'nav-tab' +
                  (activeTab === 'dashboard' ? ' nav-tab-active' : '')
                }
                onClick={() => setActiveTab('dashboard')}
              >
                Dashboard
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="app-main">
        {activeTab === 'runner' && (
          <>
            <section className="card">
              <h2>Configurar experimento</h2>
              <div className="experiment-grid">
                <div className="field">
                  <span>Endpoints</span>
                  <div className="segmented">
                    <button
                      type="button"
                      className={
                        'segmented-item' +
                        (endpointSelection === 'products' ? ' active' : '')
                      }
                      onClick={() => setEndpointSelection('products')}
                    >
                      Products
                    </button>
                    <button
                      type="button"
                      className={
                        'segmented-item' +
                        (endpointSelection === 'customers' ? ' active' : '')
                      }
                      onClick={() => setEndpointSelection('customers')}
                    >
                      Customers
                    </button>
                    <button
                      type="button"
                      className={
                        'segmented-item' +
                        (endpointSelection === 'both' ? ' active' : '')
                      }
                      onClick={() => setEndpointSelection('both')}
                    >
                      Ambos
                    </button>
                  </div>
                </div>

                <div className="field">
                  <span>Modo de cache</span>
                  <div className="segmented">
                    <button
                      type="button"
                      className={
                        'segmented-item' +
                        (cacheSelection === 'on' ? ' active' : '')
                      }
                      onClick={() => setCacheSelection('on')}
                    >
                      Com cache
                    </button>
                    <button
                      type="button"
                      className={
                        'segmented-item' +
                        (cacheSelection === 'off' ? ' active' : '')
                      }
                      onClick={() => setCacheSelection('off')}
                    >
                      Sem cache
                    </button>
                  </div>
                </div>

                <div className="field">
                  <span>Requisições</span>
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    value={requestCount}
                    onChange={e =>
                      setRequestCount(
                        Math.min(
                          2000,
                          Math.max(1, Number(e.target.value) || 1)
                        )
                      )
                    }
                  />
                  <small className="hint">
                    Quantidade de ciclos; se &quot;Ambos&quot; estiver
                    selecionado, cada ciclo dispara 2 requisições.
                  </small>
                </div>

                <div className="field">
                  <span>Nome do cenário</span>
                  <input
                    type="text"
                    value={scenarioInput}
                    onChange={e => setScenarioInput(e.target.value)}
                    placeholder="ex.: baseline-no-cache, cache-ttl-60s ..."
                  />
                  <small className="hint">
                    Esse texto aparece na coluna &quot;Cenário&quot; do resumo.
                  </small>
                </div>

                <div className="field field-run">
                  <button
                    className="btn-primary"
                    type="button"
                    onClick={handleRunExperiment}
                    disabled={runningTest}
                  >
                    {runningTest
                      ? 'Executando experimento...'
                      : 'Rodar experimento'}
                  </button>
                  {lastMessage && <span className="hint">{lastMessage}</span>}
                </div>
              </div>
            </section>

            {loading && <div className="card">Carregando métricas...</div>}
            {error && (
              <div className="card card-error">
                <strong>Erro:</strong> {error}
              </div>
            )}

            {!loading && !error && (
              <>
                <section className="card">
                  <div className="summary-header">
                    <h2>Resumo por endpoint / cenário</h2>
                    <div className="summary-tools">
                      <input
                        type="text"
                        placeholder="Filtrar por nome do cenário..."
                        value={scenarioFilter}
                        onChange={e => setScenarioFilter(e.target.value)}
                      />
                    </div>
                  </div>

                  {filteredAndSortedSummary.length === 0 ? (
                    <p>
                      Nenhuma métrica registrada ainda. Configure um experimento
                      acima e clique em &quot;Rodar experimento&quot;.
                    </p>
                  ) : (
                    <div className="table-wrapper table-scroll">
                      <table className="table-summary">
                        <thead>
                          <tr>
                            <th onClick={() => toggleSort('endpoint')}>
                              <span>Endpoint</span>
                              <span className="sort-icon">
                                {renderSortIcon('endpoint')}
                              </span>
                            </th>
                            <th onClick={() => toggleSort('scenario')}>
                              <span>Cenário</span>
                              <span className="sort-icon">
                                {renderSortIcon('scenario')}
                              </span>
                            </th>
                            <th onClick={() => toggleSort('cacheMode')}>
                              <span>Cache</span>
                              <span className="sort-icon">
                                {renderSortIcon('cacheMode')}
                              </span>
                            </th>
                            <th onClick={() => toggleSort('requests')}>
                              <span>Req.</span>
                              <span className="sort-icon">
                                {renderSortIcon('requests')}
                              </span>
                            </th>
                            <th onClick={() => toggleSort('hitRate')}>
                              <span>Hit rate</span>
                              <span className="sort-icon">
                                {renderSortIcon('hitRate')}
                              </span>
                            </th>
                            <th onClick={() => toggleSort('avgLatencyMs')}>
                              <span>Lat. média (ms)</span>
                              <span className="sort-icon">
                                {renderSortIcon('avgLatencyMs')}
                              </span>
                            </th>
                            <th onClick={() => toggleSort('maxLatencyMs')}>
                              <span>Lat. máx (ms)</span>
                              <span className="sort-icon">
                                {renderSortIcon('maxLatencyMs')}
                              </span>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredAndSortedSummary.map((row, idx) => {
                            const isSelected =
                              selected?.endpoint === row.endpoint &&
                              selected?.scenario === row.scenario
                            return (
                              <tr
                                key={`${row.endpoint}-${row.scenario}-${idx}`}
                                className={isSelected ? 'row-selected' : ''}
                                onClick={() =>
                                  setSelected({
                                    endpoint: row.endpoint,
                                    scenario: row.scenario
                                  })
                                }
                              >
                                <td>{row.endpoint}</td>
                                <td>{row.scenario}</td>
                                <td>
                                  <CacheModeBadge mode={row.cacheMode} />
                                </td>
                                <td>{row.requests}</td>
                                <td>{formatNumber(row.hitRate)}%</td>
                                <td>{formatNumber(row.avgLatencyMs)}</td>
                                <td>{formatNumber(row.maxLatencyMs)}</td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="layout-grid">
                  <div className="card">
                    <div className="card-header">
                      <h2>Detalhes do endpoint selecionado</h2>
                      {selected && (
                        <div className="scenario-actions">
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={startRename}
                          >
                            Renomear cenário
                          </button>
                          <button
                            type="button"
                            className="btn-danger"
                            onClick={handleDeleteCurrentScenario}
                          >
                            Apagar cenário
                          </button>
                        </div>
                      )}
                    </div>
                    {endpointsGrouped.length === 0 || !selected ? (
                      <p>Nenhum endpoint selecionado.</p>
                    ) : (
                      <>
                        <label className="field">
                          <span>Endpoint</span>
                          <select
                            value={selected.endpoint}
                            onChange={e => {
                              const endpoint = e.target.value
                              const scenarios =
                                endpointsGrouped.find(
                                  ep => ep.endpoint === endpoint
                                )?.scenarios || ['']
                              setSelected({
                                endpoint,
                                scenario: scenarios[0] ?? ''
                              })
                              setRenaming(false)
                            }}
                          >
                            {endpointsGrouped.map(ep => (
                              <option key={ep.endpoint} value={ep.endpoint}>
                                {ep.endpoint}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="field">
                          <span>Cenário</span>
                          <select
                            value={selected.scenario}
                            onChange={e =>
                              setSelected({
                                endpoint: selected.endpoint,
                                scenario: e.target.value
                              })
                            }
                          >
                            {(endpointsGrouped.find(
                              ep => ep.endpoint === selected.endpoint
                            )?.scenarios || ['']
                            ).map(scenario => (
                              <option key={scenario} value={scenario}>
                                {scenario}
                              </option>
                            ))}
                          </select>
                        </label>

                        {renaming && (
                          <div className="rename-row">
                            <input
                              type="text"
                              value={renameValue}
                              onChange={e => setRenameValue(e.target.value)}
                              placeholder="Novo nome do cenário"
                            />
                            <button
                              type="button"
                              className="btn-primary btn-small"
                              onClick={confirmRename}
                            >
                              Salvar
                            </button>
                            <button
                              type="button"
                              className="btn-secondary btn-small"
                              onClick={cancelRename}
                            >
                              Cancelar
                            </button>
                          </div>
                        )}

                        {selectedSummary ? (
                          <div className="stats-grid stats-grid-wide">
                            <div className="stat">
                              <span className="label">Cache</span>
                              <span className="value">
                                <CacheModeBadge
                                  mode={selectedSummary.cacheMode}
                                />
                              </span>
                            </div>
                            <div className="stat">
                              <span className="label">Requisições</span>
                              <span className="value">
                                {selectedSummary.requests}
                              </span>
                            </div>
                            <div className="stat">
                              <span className="label">Hits</span>
                              <span className="value">
                                {selectedSummary.hits}
                              </span>
                            </div>
                            <div className="stat">
                              <span className="label">Misses</span>
                              <span className="value">
                                {selectedSummary.misses}
                              </span>
                            </div>
                            <div className="stat">
                              <span className="label">Hit rate</span>
                              <span className="value">
                                {formatNumber(selectedSummary.hitRate)}%
                              </span>
                            </div>
                            <div className="stat">
                              <span className="label">Lat. média</span>
                              <span className="value">
                                {formatNumber(
                                  selectedSummary.avgLatencyMs
                                )}{' '}
                                ms
                              </span>
                            </div>
                            <div className="stat">
                              <span className="label">Lat. máxima</span>
                              <span className="value">
                                {formatNumber(
                                  selectedSummary.maxLatencyMs
                                )}{' '}
                                ms
                              </span>
                            </div>
                          </div>
                        ) : (
                          <p>
                            Nenhum dado de resumo encontrado para o
                            endpoint/cenário selecionado.
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  <div className="card">
                    <h2>Métricas brutas</h2>
                    {filteredMetrics.length === 0 ? (
                      <p>Nenhum registro encontrado para o filtro atual.</p>
                    ) : (
                      <div className="table-wrapper table-small table-scroll">
                        <table className="table-raw">
                          <thead>
                            <tr>
                              <th>ID</th>
                              <th>Cache?</th>
                              <th>Latência (ms)</th>
                              <th>Quando</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredMetrics.slice(0, 100).map(m => (
                              <tr key={m.id}>
                                <td>{m.id}</td>
                                <td>{m.cacheHit ? 'HIT' : 'MISS'}</td>
                                <td>{m.latencyMs}</td>
                                <td>
                                  {new Date(m.createdAt).toLocaleString(
                                    'pt-BR'
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {filteredMetrics.length > 100 && (
                          <p className="table-note">
                            Exibindo apenas os primeiros 100 registros.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              </>
            )}
          </>
        )}

        {activeTab === 'dashboard' && (
          <DashboardView summary={summary} loading={loading} />
        )}
      </main>

      <footer className="app-footer">
        <span>CacheLab MVP · Runner de experimentos de cache</span>
      </footer>
    </div>
  )
}

interface CacheModeBadgeProps {
  mode: CacheMode
}

function CacheModeBadge({ mode }: CacheModeBadgeProps) {
  const text =
    mode === 'ON'
      ? 'ON'
      : mode === 'OFF'
      ? 'OFF'
      : mode === 'MIXED'
      ? 'MIXED'
      : 'UNKNOWN'

  const className =
    mode === 'ON'
      ? 'badge badge-on'
      : mode === 'OFF'
      ? 'badge badge-off'
      : mode === 'MIXED'
      ? 'badge badge-mixed'
      : 'badge badge-unknown'

  return <span className={className}>{text}</span>
}

interface DashboardViewProps {
  summary: SummaryMetric[]
  loading: boolean
}

function DashboardView({ summary, loading }: DashboardViewProps) {
  const [endpointFilter, setEndpointFilter] = useState<string>('all')
  const [scenarioFilter, setScenarioFilter] = useState<string>('')

  if (loading) {
    return <div className="card">Carregando métricas...</div>
  }

  if (!summary.length) {
    return (
      <div className="card">
        <h2>Dashboard</h2>
        <p>
          Nenhuma métrica registrada ainda. Volte para a aba{' '}
          <strong>Experimentos</strong>, rode alguns cenários e depois retorne
          aqui para visualizar o gráfico.
        </p>
      </div>
    )
  }

  const endpoints = Array.from(new Set(summary.map(s => s.endpoint))).sort()

  const filtered = summary.filter(row => {
    const byEndpoint =
      endpointFilter === 'all' || row.endpoint === endpointFilter
    const byScenario =
      scenarioFilter.trim() === '' ||
      row.scenario.toLowerCase().includes(scenarioFilter.trim().toLowerCase())
    return byEndpoint && byScenario
  })

  const maxAvgLatency = filtered.length
    ? Math.max(...filtered.map(r => r.avgLatencyMs))
    : 0

  return (
    <div className="dashboard-root">
      <section className="card">
        <div className="dashboard-header">
          <div>
            <h2>Dashboard de métricas</h2>
            <p className="hint">
              Visualize, em forma de gráfico, a latência média por cenário / endpoint
              e compare rapidamente cache ligado vs. desligado.
            </p>
          </div>
          <div className="dashboard-filters">
            <label>
              <span>Endpoint</span>
              <select
                value={endpointFilter}
                onChange={e => setEndpointFilter(e.target.value)}
              >
                <option value="all">Todos</option>
                {endpoints.map(ep => (
                  <option key={ep} value={ep}>
                    {ep}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Cenário</span>
              <input
                type="text"
                placeholder="Filtrar por nome..."
                value={scenarioFilter}
                onChange={e => setScenarioFilter(e.target.value)}
              />
            </label>
          </div>
        </div>

        {filtered.length === 0 ? (
          <p>
            Nenhum cenário encontrado para os filtros atuais. Ajuste os filtros
            acima ou rode novos experimentos.
          </p>
        ) : (
          <>
            <div className="dashboard-chart">
              <div className="dashboard-chart-inner">
                <div className="dashboard-chart-y-label">Latência média (ms)</div>
                <div className="dashboard-chart-bars-wrapper">
                  <div className="dashboard-chart-bars">
                    {filtered.map(row => {
                      const height =
                        maxAvgLatency > 0
                          ? Math.max(
                              4,
                              (row.avgLatencyMs / maxAvgLatency) * 220
                            )
                          : 4
                      const barClass =
                        row.cacheMode === 'ON'
                          ? 'bar-on'
                          : row.cacheMode === 'OFF'
                          ? 'bar-off'
                          : row.cacheMode === 'MIXED'
                          ? 'bar-mixed'
                          : 'bar-unknown'
                      return (
                        <div
                          key={`${row.endpoint}-${row.scenario}`}
                          className="dashboard-bar"
                        >
                          <div
                            className={`dashboard-bar-inner ${barClass}`}
                            style={{ height: `${height}px` }}
                            title={`${row.scenario} (${row.endpoint}) · ${formatNumber(
                              row.avgLatencyMs
                            )} ms`}
                          />
                          <div className="dashboard-bar-label">
                            <div className="scenario">
                              {row.scenario.length > 18
                                ? row.scenario.slice(0, 16) + '…'
                                : row.scenario}
                            </div>
                            <div className="endpoint">
                              {row.endpoint.replace('-by-id', '')}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <div className="dashboard-legend">
                    <span className="legend-item">
                      <span className="legend-dot legend-on" /> Cache ON
                    </span>
                    <span className="legend-item">
                      <span className="legend-dot legend-off" /> Cache OFF
                    </span>
                    <span className="legend-item">
                      <span className="legend-dot legend-mixed" /> Mixed
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="table-wrapper table-scroll dashboard-table">
              <table className="table-summary">
                <thead>
                  <tr>
                    <th>Endpoint</th>
                    <th>Cenário</th>
                    <th>Cache</th>
                    <th>Req.</th>
                    <th>Hit rate</th>
                    <th>Lat. média (ms)</th>
                    <th>Lat. máx (ms)</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(row => (
                    <tr key={`${row.endpoint}-${row.scenario}-table`}>
                      <td>{row.endpoint}</td>
                      <td>{row.scenario}</td>
                      <td>
                        <CacheModeBadge mode={row.cacheMode} />
                      </td>
                      <td>{row.requests}</td>
                      <td>{formatNumber(row.hitRate)}%</td>
                      <td>{formatNumber(row.avgLatencyMs)}</td>
                      <td>{formatNumber(row.maxLatencyMs)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  )
}

export default App
