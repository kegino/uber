# Uber - Google Trends Endpoints

Este documento mapeia os endpoints do Google Trends usados pelo sistema Uber para pesquisa de palavras-chave.

## Base

- Base URL: `https://trends.google.com/trends`
- UI interna: `https://trends.google.com/_/TrendsUi/...`
- Respostas não oficiais frequentemente vêm com prefixo `)]}',` que deve ser removido antes do `JSON.parse`.

## Endpoints principais (não oficiais)

| Endpoint | Método | Uso | Params principais |
|---|---|---|---|
| `/api/explore` | GET/POST | Resolve keywords/geo/time em widgets e tokens | `hl`, `tz`, `req` |
| `/api/widgetdata/multiline` | GET | Interesse ao longo do tempo | `req`, `token`, `tz` |
| `/api/widgetdata/multirange` | GET | Interesse ao longo do tempo (multirange) | `req`, `token`, `tz` |
| `/api/widgetdata/comparedgeo` | GET | Interesse por região/subregião/cidade | `req`, `token`, `tz` |
| `/api/widgetdata/relatedsearches` | GET | Consultas relacionadas (top/rising) | `req`, `token`, `tz` |
| `/api/autocomplete/{keyword}` | GET | Autocomplete de termos/tópicos | `hl` |
| `/api/dailytrends` | GET | Trending searches diários | `hl`, `tz`, `ed`, `geo`, `ns` |
| `/api/realtimetrends` | GET | Trending realtime | `hl`, `tz`, `cat`, `fi`, `fs`, `geo`, `ri`, `rs`, `sort` |
| `/api/explore/pickers/category` | GET | Picker de categorias | `hl`, `tz` |
| `/api/explore/pickers/geo` | GET | Picker de geos | `hl`, `tz` |

## Endpoints internos observados (UI TrendsUi)

| Endpoint | Uso |
|---|---|
| `/_/TrendsUi/data/batchexecute?rpcids=i0OFE` | Trending now / sugestões internas |
| `/_/TrendsUi/data/batchexecute?rpcids=fXqlme` | Sugestão de termos de pesquisa na UI nova (requer contexto/attestation da página) |
| `/_/TrendsUi/data/batchexecute?rpcids=g4kJzf` | Interno UI (observado em capturas) |
| `/_/TrendsUi/data/batchexecute?rpcids=qrLOJd` | Interno UI (observado em capturas) |
| `/_/TrendsUi/data/batchexecute?rpcids=gGchGb` | Interno UI (observado em capturas) |

> Os endpoints `batchexecute` internos são sensíveis a contexto de sessão, headers, cookies e, em alguns casos, tokens/attestation da própria página. Para integração backend estável, preferir os endpoints `/api/explore` + `/api/widgetdata/*`.

## Fluxo recomendado para keyword research

1. **Explore**: chamar `/api/explore` com `comparisonItem` (keyword, geo, time).
2. **Interest over time**: pegar widget `TIMESERIES` e chamar `/api/widgetdata/multiline`.
3. **Related queries**: pegar widgets `RELATED_QUERIES*` e chamar `/api/widgetdata/relatedsearches`.
4. **Interest by region**: pegar widget `GEO_MAP` e chamar `/api/widgetdata/comparedgeo`.
5. **Autocomplete**: chamar `/api/autocomplete/{keyword}` para expansão de seed.
6. **Trending**: usar `/api/dailytrends` e `/api/realtimetrends`.

## Formato `req` (exemplo)

```json
{
  "comparisonItem": [
    { "keyword": "café", "geo": "BR", "time": "today 12-m" }
  ],
  "category": 0,
  "property": ""
}
```

## Timeframes comuns

| Período | Valor |
|---|---|
| 1 hora | `now 1-H` |
| 4 horas | `now 4-H` |
| 1 dia | `now 1-d` |
| 7 dias | `now 7-d` |
| 30 dias | `today 1-m` |
| 90 dias | `today 3-m` |
| 12 meses | `today 12-m` |
| 5 anos | `today 5-y` |
| Desde 2004 | `all` |

## API Uber (proxy interno)

O backend Uber expõe estes endpoints para a extensão/app consumir sem chamar o Google diretamente:

- `GET /api/trends` - catálogo de endpoints
- `GET|POST /api/trends/explore` - interesse ao longo do tempo (TIMESERIES)
- `GET|POST /api/trends/related` - consultas relacionadas
- `GET /api/trends/regions` - interesse por região
- `GET /api/trends/suggest?type=keyword&q=...` - autocomplete
- `GET /api/trends/suggest?type=categories` - categorias
- `GET /api/trends/suggest?type=geos` - geos
- `GET /api/trends/trending?mode=daily|realtime&geo=BR` - trending

### Autenticação

- Login web: `/uber-login` (usuário/senha definidos por env `UBER_AUTH_USER`/`UBER_AUTH_PASSWORD`, padrão `kegino` / `kegino@2004`)
- API: enviar header `x-uber-key: <UBER_API_KEY>` ou `Authorization: Bearer <UBER_API_KEY>`

## Observações operacionais

- O Google pode aplicar rate limit (429) e bloquear padrões automatizados.
- Usar cache, backoff e pacing humano para volume.
- Não depender de scraping frágil quando o endpoint `/api/widgetdata/*` resolver.
- O endpoint `fXqlme` é útil, mas frágil por depender de token interno da página.
