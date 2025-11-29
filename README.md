# CacheLab

MVP para o meu Trabalho de Conclusão de Curso (Engenharia de Software), focado em estudar o impacto de cache em aplicações transacionais.

O projeto é composto por:

- **cachelab-backend**: API em Java + Spring Boot, com cache em Redis e coleta de métricas por requisição.
- **cachelab-frontend**: SPA em React + Vite, que funciona como um “runner” de experimentos de cache e dashboard de métricas.

---

## Arquitetura (visão geral)

- **Backend**
  - Spring Boot / Java
  - PostgreSQL para dados de domínio e métricas (`cache_metrics`)
  - Redis para cache de leitura (`GET /products/{id}`, `GET /customers/{id}`)
  - Endpoints:
    - `/products`, `/customers`, `/orders` (domínio)
    - `/cachelab/metrics/raw` e `/cachelab/metrics/summary` (métricas)
  - Camada `CacheLab` que:
    - decide entre usar cache ou não (config + query param `cacheMode=off`)
    - mede latência total, hit/miss e registra na tabela de métricas

- **Frontend**
  - React + Vite + TypeScript
  - Aba **Experimentos**:
    - escolhe endpoints (products/customers/ambos)
    - liga/desliga cache
    - define nº de requisições
    - define o nome do cenário (ex.: `ambos-cache-on`, `ambos-cache-off`)
    - dispara as requisições e mostra um resumo por cenário
  - Aba **Dashboard**:
    - gráfico de barras de latência média por cenário/endpoint
    - cores por modo de cache (ON/OFF/MIXED)
    - tabela sintética com hit rate e latência média/máx

---

## Como rodar o backend

Pré-requisitos:

- Java 17+
- Maven
- Docker (para PostgreSQL e Redis)

1. Subir infraestrutura (PostgreSQL + Redis):

   ```bash
   cd cachelab-backend
   docker compose up -d
