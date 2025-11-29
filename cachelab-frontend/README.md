# CacheLab Frontend

Frontend em React + Vite para o MVP do CacheLab, atuando como um *runner* de experimentos e um pequeno dashboard:

- Escolher endpoints a serem estressados (`products`, `customers` ou ambos).
- Rodar com cache ligado/desligado.
- Definir o número de requisições e o nome do cenário.
- Visualizar um resumo com:
  - Hit rate
  - Latência média e máxima
  - Modo de cache (ON / OFF / MIXED / UNKNOWN)
- Filtrar por nome de cenário e ordenar as colunas (asc/desc).
- Gerenciar cenários diretamente pela UI:
  - Renomear cenário selecionado
  - Apagar todas as métricas de um cenário para um endpoint específico
- Acessar uma aba **Dashboard** com:
  - Gráfico de barras da latência média por cenário/endpoint, com cores para cache ON/OFF/MIXED.
  - Tabela sintética com as mesmas métricas principais.

## Como rodar

1. Certifique-se de que o backend (`cachelab-backend`) está rodando em `http://localhost:8080`.

2. Rode o frontend:

```bash
npm install
npm run dev
```

3. Acesse o endereço informado pelo Vite (por exemplo `http://localhost:5173`).

4. Na tela:

- Na aba **Experimentos**, configure o experimento (endpoints, cache on/off, número de requisições, nome do cenário) e clique em **"Rodar experimento"**.
- Na aba **Dashboard**, visualize de forma gráfica e tabular os cenários já executados e compare rapidamente o efeito do cache.
