# NYC Fiscal Simulator

Run New York City for six years. Balance the budget, fund departments, approve capital projects, launch programs — and discover that every decision has a price.

Built for the NYPL hack.

## The Game

You're the mayor. Over a six-year term you:

- **Fund departments** — education, police, health, housing, transit, sanitation. Underfund and service strains; overfund and satisfaction climbs, but the money has to come from somewhere.
- **Approve capital projects** — subways, hospitals, schools — with build times, costs, and quality that respond to how well you fund their departments.
- **Launch programs** — recurring investments (schools, transit, water & flood, housing, safety) that cost a capital outlay up front plus an operating cost every year after.
- **Set tax levers** — property tax, income surcharge, rent stabilization. Popular or expensive. Pick.
- **Weather crises** — a hand-authored arc of events and randomized mid-year surprises.
- **Read the room** — a resident-preference model ranks what each borough wants, with star badges on top recommendations. Year-end recaps quote the city back at you.

Every run is **seed-reproducible**: the same seed produces the same term, so the game is a pure function of one number.

## Tech Stack

- React 19 + TypeScript
- Vite 8
- Zustand for state
- Tailwind CSS 4
- Recharts for endgame charts

## Getting Started

```bash
npm install
npm run dev
```

Open the URL Vite prints (default `http://localhost:5173`).

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server with HMR |
| `npm run build` | Type-check + production build (`tsc -b && vite build`) |
| `npm run lint` | Oxlint |
| `npm run preview` | Preview the production build |

## Testing

Smoke tests are plain Node scripts run through `jiti` — no test framework.

```bash
npx jiti test/rng.smoke.ts
npx jiti test/data.smoke.ts
npx jiti test/programs.smoke.ts
npx jiti test/preferences.smoke.ts
npx jiti test/runconfig.smoke.ts
npx jiti test/flow.smoke.ts
npx jiti test/cash.smoke.ts
npx jiti test/recap.smoke.ts
npx jiti test/determinism.smoke.ts
npx jiti test/game.smoke.ts
```

Run them all:

```bash
for f in test/rng.smoke.ts test/data.smoke.ts test/programs.smoke.ts test/preferences.smoke.ts test/runconfig.smoke.ts test/flow.smoke.ts test/cash.smoke.ts test/recap.smoke.ts test/determinism.smoke.ts test/game.smoke.ts; do npx jiti "$f"; done
```

The UI smoke test needs a preview server and a local Chrome:

```bash
npm run build
(npx vite preview --port 4173 >/tmp/vite-preview.log 2>&1 &) && sleep 2 && npx jiti test/ui.smoke.ts
pkill -f "vite preview"
```

It asserts the core play loop runs with `console errors: none`.

## Architecture

Game logic lives outside the UI so it can be tested without a browser:

- `src/rng.ts` — seeded PRNG (`mulberry32`), the source of all determinism
- `src/data.ts` — departments, issues, project templates, crises, program types
- `src/preferences.ts` — resident preference scoring, ranking, and project-pool selection
- `src/programs.ts` — program economics and preview strings
- `src/store/game.ts` — the Zustand store: state + actions (`approveProject`, `buildProgram`, `endTurn`, …)
- `src/components/` — presentational components that read the store
- `src/mapData.ts` — the NYC map

The resident-preference score is a weighted blend of the most severe matched issue, the borough's approval gap, and the department's satisfaction gap — so the projects you're offered reflect what your residents actually want.
