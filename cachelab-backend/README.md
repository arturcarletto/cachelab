# CacheLab Backend

Backend Spring Boot para o MVP do CacheLab com:

- API de produtos, clientes e pedidos;
- Integração com Postgres e Redis;
- Coleta de métricas de cache (`cache_metrics`);
- Endpoint de resumo com:
  - `requests`, `hits`, `misses`, `hitRate`;
  - `avgLatencyMs`, `minLatencyMs`, `maxLatencyMs`;
  - `p50LatencyMs`, `p95LatencyMs`, `p99LatencyMs`;
  - `avgDbLatencyMs`, `totalDbTimeMs`;
  - `cacheMode` (ON / OFF / MIXED / UNKNOWN).

## Como rodar

1. Suba Postgres + Redis:

```bash
docker compose up -d
```

2. Rode o backend:

```bash
cd backend
mvn spring-boot:run
```

O servidor sobe em `http://localhost:8080`.
