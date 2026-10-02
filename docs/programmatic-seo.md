# Programmatic SEO

Who this is for: developers changing how Buyntra generates pages from data.
Last reviewed: 2026-10-02.

Buyntra generates pages from its listings (shops, products, services, their addresses and catalogue categories). The rule behind all of it: **a page is indexed only when its own data makes it worth visiting.** Pages that exist but would be thin or duplicate stay reachable with `noindex, follow`. Combinations with nothing listed are never generated; their URLs answer 404.

```
MongoDB listings ─► template service (rules) ─► API payload with `indexable`
                                             ├─► Next.js route: metadata + server-rendered content + 404/301
                                             ├─► sitemap (indexable pages only)
                                             └─► pSEO audit (admin Content Health, npm run seo:audit)
```

## Templates

| Template | URL | Data source | Indexed when | Built by |
|---|---|---|---|---|
| Locations index | `/locations` | approved shops' and services' addresses | anything is listed | `locationService` |
| State | `/locations/<state>` | same | 2+ cities, one of them indexable (otherwise it repeats its only city) | `locationService` |
| City | `/locations/<state>/<city>` | same, plus products | 2+ businesses, or 1 shop with 5+ products | `locationService` |
| City + shop category | `/locations/<state>/<city>/<category>` | shops by business category | the city rule, **and** the city has 2+ categories (otherwise it repeats the city page) | `locationService` |
| Product category | `/products/c/<category>` | catalogue category + listed products | 3+ products | `catalogSeoService` |
| Product subcategory | `/products/c/<category>/<subcategory>` | same | 3+ products, **and** not all of its category's products (otherwise it repeats the parent) | `catalogSeoService` |
| Shop / product / service | `/shops/<id>`, `/products/<id>`, `/services/<id>` | the listing | public (approved, active, visible) | page + `seo/entityMeta.js` |
| Product comparison | `/compare/products/<a>-vs-<b>` | listed catalogue products | in the curated set (top products per subcategory) | `comparisonService` |

**Considered and not built** (the audit counts how many would qualify, so this can be revisited from data):

| Template | Why not now |
|---|---|
| Brand, brand + category (`/brands/...`) | Brands are normalised (`meta.brandId` → `Brand`), but every brand is stocked by a single shop today, so a brand page would be a subset of that shop's page. Worth building when ≥10 brands have 3+ products from 2+ shops. |
| City + product category | Same reason: needs 3+ products from 2+ shops per city and category. |
| Product × city, service × city | Each listing belongs to one shop in one city, so this would duplicate the listing's own page. Never build. |
| Filter / sort / price combinations | No distinct search intent; unbounded. They stay query strings on the canonical page. |

## One URL per page

- Locations: `/locations/<state>/<city>/<category>`. Slugs come from normalised names (`utils/locationNames.js`); former names and known spellings are mapped in `config/locationAliases.js` and **301 to the canonical URL** (`/locations/maharashtra/bombay` → `/mumbai`).
- Upper-case location or category URLs 301 to lower case. Trailing slashes are redirected by Next.js.
- Query strings (`?page=`, `?sort=`, filters, `utm_*`) never create pages: the canonical tag always drops them, and location pages beyond page 1 are `noindex`.
- Comparisons redirect to one item order (`a-vs-b`, sorted).

## What each page shows (no filler text)

Content comes from the data: real counts, shop names, products with prices, related categories and nearby cities (by distance). No templated paragraphs, no "best"/"top" claims, no ratings in structured data. Location and category pages are **server-rendered** (`app/[[...slug]]/LocationServerView.tsx`, `CategoryServerView.tsx`), so the first HTML response carries the H1, the listings and the links. The app replaces that view once it loads, using the same helpers (`locationHeading`, `locationPageMeta`, `categoryPageMeta`). FAQ blocks aren't generated: per-city questions would be the swapped-keyword pattern this system avoids, and FAQ rich results are no longer shown for commercial sites.

Structured data: `BreadcrumbList` + `ItemList` on indexable location and category pages; `LocalBusiness`, `Product` and `Service` on listing pages, built only from fields present (see `seo/schema.js`).

## Freshness and removal

- Location, category and sitemap caches are dropped whenever a shop, product or service changes (`utils/listingEvents.js`); Next.js revalidates page data within 1–10 minutes.
- An unknown city, state, category, an empty category, or a removed shop, product or service answers **404**. Only renamed places redirect (to their new canonical page); nothing redirects to the home page.

## Checking it

- **Admin → Content Health → Generated pages:** per-template counts (potential, generated, indexable, noindex, empty, invalid, duplicates, orphans), the reasons pages aren't indexed, and whether the sitemap lists exactly the indexable pages.
- **`npm run seo:audit`** (in `bd/`): the same report on the command line, and `-- --json` for the full data. It exits non-zero when the sitemap and the rules disagree or a candidate is invalid, so it can run in CI. It is read-only.
- Every candidate goes through `validateProgrammaticPage()` in `bd/src/utils/seoRules.js`.

## Adding a template

1. Confirm demand **and** data: add it to `pseoService.considered()` first and watch how many pages would qualify.
2. Put the indexing rule next to the data (a service that returns `indexable`), not in the frontend.
3. Route it in `app/[[...slug]]/page.tsx`: metadata, 404 for missing data, 301 to the canonical URL, a server-rendered view.
4. Add its paths to `INDEXABLE_PATTERNS` (`frontend/src/seo/config.js`), its sitemap entries to `sitemapService`, and its candidates to `pseoService`.
5. Run `npm run seo:audit` and check the sitemap check passes.

## Deploying

- Run `npm run create-indexes` (adds the `meta.catalogCategoryId` index).
- Run `npm run normalize-locations` (dry run), then with `-- --apply`, so stored addresses use the canonical city names; pages already merge spellings without it.
