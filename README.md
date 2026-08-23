# PlanScope — PostgreSQL Query Plan Explorer

A frontend-only PostgreSQL `EXPLAIN ANALYZE` JSON visualizer for identifying expensive plan nodes, row-estimation issues, filtering, and I/O bottlenecks.

## Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- Browser `localStorage`

No backend or PostgreSQL connection is required.

## Features

- Paste or upload `FORMAT JSON` plans
- Execution and planning time summaries
- Recursive plan-tree visualization
- Node-level runtime share
- Shared hit/read block aggregation
- I/O read timing
- Rows removed by filter
- Sequential scan warnings
- Row-estimation mismatch detection
- Heavy post-filtering detection
- I/O-bound execution detection
- Large block-read detection
- Runtime-dominating node detection
- Node detail inspection
- Example plans
- `localStorage` persistence
- JSON analysis export

## Run locally

Vite 8 requires Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## Recommended PostgreSQL input

```sql
EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
SELECT ...;
```

## Important disclaimer

PlanScope is a static educational analyzer. It cannot know your complete schema, index definitions, statistics quality, PostgreSQL settings, hardware, cache state, concurrency, or workload frequency. Recommendations are investigation leads, not automatic tuning instructions.

## Suggested next milestone

Add **before vs after plan comparison** to quantify execution-time, block-read, filtering, and estimate improvements after an optimization.
