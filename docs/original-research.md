# Original research

Who this is for: admins who publish research, and developers maintaining it.
Last reviewed: 2026-10-02.

Buyntra publishes research only from data it actually holds. Every figure is calculated from the database, never typed in. Anything too small to protect privacy or to be reliable is shown as "insufficient data", and a report can't be published until it passes a fixed checklist.

## What can and cannot be researched

| Topic | Data | Kind | Notes |
|---|---|---|---|
| Listed prices by product type | current product listings | business-provided | snapshot of one day |
| Stock availability by category | listings + inventory | business-provided | snapshot of one day |
| Local shop supply | approved shop profiles | business-provided | needs a place |
| Order demand by category | completed orders | first-party | needs a period; cancelled, rejected, open and refunded orders excluded |
| Listed price trends | daily market summaries | first-party | builds up from the day the daily job first runs |
| Search demand, product views | — | — | **not recorded**: cannot be researched |
| Seasonal demand | — | — | needs two or more full years of orders |
| Surveys | — | — | Buyntra runs none |

**Today's data clears none of the thresholds** (9 shops, 29 products, 7 customers in production), so nothing can be published yet. That's the system working as intended.

## Thresholds (`bd/src/config/research.js`)

| Rule | Default | Why |
|---|---|---|
| Customers per order figure | 5 | privacy (small-cell suppression) |
| Orders per group | 10 | reliability |
| Shops per price/stock group | 3 | so no figure is one shop's prices, and no shop's pricing is exposed |
| Listings per price group | 5 | a median needs several observations |
| Listings per stock group | 10 | otherwise each item moves the share by 10+ points |
| Shops per place (shop supply) | 10 | a smaller place gives a list, not research |
| Complete months for a trend | 3 | one unusual month is not a trend |
| Days of history for a price trend | 60 | same |
| Groups a report must show | 2 | one number is a statistic, not a report |

Each can be overridden with `RESEARCH_<NAME>` (e.g. `RESEARCH_MIN_CUSTOMERS_PER_GROUP=10`). Raising them is always safe; lowering them weakens privacy or reliability.

## Workflow (Admin → Research)

1. **New report:** choose the topic, place, category and period, and write a title that names the place and period.
2. **Run calculation:** stores a frozen version: figures, suppressed groups (label and reason only), findings, methodology, sources, limitations.
3. **Review** the preview and the publishing checklist: enough groups, findings, a finished period, methodology, sources, limitations, privacy, title and summary, and no duplicate of a published report.
4. **Submit for review**, then **Publish.** Publishing is refused while a required check fails.
5. **Refresh:** recalculate, which creates version N+1. The public page keeps showing the published version until the new one is published. Reports not updated in 90 days are flagged on the admin page.
6. **Archive** instead of delete once a report has been public. Its page stays, noindexed, so citations keep working.

Once published, a report's topic, place and period are locked (a change would make it a different report). Every action is recorded in the report's own history, which isn't subject to the 90-day audit-log expiry.

## Public pages

- `/research`: published reports, plus what can't be researched yet and why. It's noindexed while empty.
- `/research/<slug>`: summary, key findings (observations, with their own sample), research question, methodology, results table (plus a chart in the app), comparison with the previous period where allowed, editorial interpretation (shown separately), limitations, sources labelled by kind, CSV download, version history, related research.
- Server-rendered, with metadata and OpenGraph `article`. Dates are the report's own; the description always states the data period.
- Structured data: WebPage, BreadcrumbList, Report (with `temporalCoverage` for the data period) and Dataset (the CSV).
- Published reports are in the sitemap. Location and category pages link to research about them.
- Downloads: CSV (aggregates only, with source, period and version in the header; opens in Excel), and "Print / save as PDF".

## API

Public, read-only, published aggregates only:
- `GET /api/v1/research?city=&state=&category=`
- `GET /api/v1/research/:slug`
- `GET /api/v1/research/:slug/data.csv`

Nothing public runs a calculation or accepts a query.

Admin (login + admin role): `GET|POST /api/v1/admin/research`, `GET|PUT|DELETE /api/v1/admin/research/:id`, `POST /api/v1/admin/research/:id/{run,submit,publish,archive,restore}`, and `GET /api/v1/admin/research/topics`.

## Data and storage

- `ResearchReport`: the editorial text, plus versions with frozen aggregated results.
- `MarketDailyStat`: one row per product type and city per day (counts and price quartiles; no individual listings), written by a daily job started with the API. It's the only price history Buyntra has.
- Run `npm run create-indexes` once to build their indexes in production.

## Checking

- `npm run audit:research` (in `bd/`), optionally with `-- --site https://www.buyntra.in`. It checks every report against the checklist and privacy thresholds, and each published page's status, robots, canonical and structured data. It prints slugs and counts only.
- `npm run schema:audit` (in `frontend/`) includes research pages.
- Calculations are unit-tested in `bd/src/__tests__/research.test.js` (quartiles, zero denominators, complete months, previous period, suppression, checklist).
