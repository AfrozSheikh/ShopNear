# Page metadata

Who this is for: developers adding or changing pages.
Last reviewed: 2026-10-02.

One system: routes resolve **what a page is** (title, description, whether its data makes it indexable, its image); `buildMetadata()` in `frontend/src/seo/metadata.ts` turns that into every head tag. The client `<Seo>` uses the same builders and the same robots rule, so tags don't change when the app takes over.

```
app/layout.tsx (site defaults: metadataBase, applicationName, icons, manifest)
  └─ app/[[...slug]]/page.tsx generateMetadata()  — every route, server-rendered
       resolves the page (same fetches the page body uses; Next de-duplicates them)
       └─ seo/metadata.ts buildMetadata()  → title · description · canonical · robots · Open Graph · Twitter
            ├─ seo/config.js   formatTitle, clampDescription, canonicalUrl, robotsFor, STATIC_PAGES, locationPageMeta, categoryPageMeta, researchMeta
            └─ seo/entityMeta.js  shop/product/service titles and descriptions, aiMetaOverride
components/seo/Seo.jsx (in the app) — same builders and robotsFor, keeps the head current on client navigation
```

## Rules applied to every page

| Tag | Rule |
|---|---|
| Title | `<page title> \| Buyntra`, brand added once (never doubled). Never empty, "undefined" or "null". |
| Description | The page's own: listing text led by the listing's name (shops reuse descriptions), clamped at a word boundary around 160 characters. Never invented. |
| Canonical | Only on indexable pages. Always `https://www.buyntra.in/<clean path>`: no query, no trailing slash, normalised slugs. Comparisons use their one canonical item order. |
| Robots | **Private** areas (admin, dashboard, delivery, cart, checkout, orders, account, favourites, notifications, payment, booking, sign-in screens): `noindex, nofollow`. **Thin or missing data**, **filter, sort, search or pagination parameters**, archived research, and the whole site when `NEXT_PUBLIC_NOINDEX=true`: `noindex, follow`. Everything else: `index, follow, max-image-preview:large`. |
| Open Graph | Same title, description and canonical URL. Image: the listing's photo, else the brand logo. Type `article` for research reports (with their real published and modified times), `website` otherwise. `en_IN`. |
| Twitter | Same text. `summary_large_image` with a listing photo, `summary` with the square logo. |
| Structured data | Built from the same data (`seo/schema.js`); its WebPage URL equals the canonical (checked by the audits). |

**Query parameters.** `utm_*`, `gclid`, `fbclid`, `msclkid`, `ref` and `source` don't change a page: same canonical, still indexable. Any other parameter (`q`, `sort`, `category` filters, price, radius, `page`) makes a noindexed variant, so faceted navigation can't multiply indexable URLs. Lists load further pages with a button (no `?page=` links), so page 1 is the canonical.

**Unknown URLs** answer a real 404 (with noindex). Missing listings, places, categories, comparisons and research reports also 404.

## Route-to-metadata map

| Route | Title / description from | Indexable when |
|---|---|---|
| `/`, `/about`, `/contact`, `/faq`, `/sell`, `/shipping-returns`, `/privacy`, `/terms`, `/shops`, `/products`, `/services` | `STATIC_PAGES` | always (no filter parameters) |
| `/shops/<id>` | shop name, city; shop text or category + city | shop approved and active |
| `/products/<id>` | product at shop; product text or brand, shop, city | product and shop public |
| `/services/<id>` | service at shop; service text or provider, city | service approved, shop public |
| `/products/c/<category>[/<sub>]` | `categoryPageMeta`: name, real product count | enough products (backend `catalogSeoService`) |
| `/locations[...]` | `locationPageMeta`: real counts, city and category names | enough listings (backend `locationService`) |
| `/compare/<type>/<a>-vs-<b>` | `comparisonMeta`: the items compared, no winner | curated set (backend `comparisonService`) |
| `/research`, `/research/<slug>` | `researchMeta`: title; the description starts with the data period | at least one report / report published, not archived |
| `/search`, `/compare`, cart, account, admin, dashboard, sign-in, 404 | defaults | never |

**AI-assisted copy.** A published, reviewed AI title or description (`aiMetaOverride`) replaces the default for shop, product, service, category and location pages. It has passed the AI content checks: grounded in the listing data, no invented numbers or claims.

**Not applicable:**
- **hreflang:** the site is English-only (`<html lang="en-IN">`), so there are no alternates. The audit fails if one appears.
- **Dynamic OG images:** listings use their own photos.

## Environments

- `NEXT_PUBLIC_SITE_URL`: optional override of the canonical origin. It's accepted only if it's https and not localhost, so a dev host can never leak into canonical URLs.
- `NEXT_PUBLIC_NOINDEX=true`: for staging and previews; noindexes every page.
- The backend sitemap uses `SEO_SITE_URL` with the same default.

## Checking

```bash
npm run audit:metadata                                  # http://localhost:3001
npm run audit:metadata -- https://www.buyntra.in --all  # live site, every sitemap URL
```

It covers every sitemap URL plus fixed examples of each route class:
- **Sitemap pages:** each must be 200, indexable and self-canonical.
- **Required tags:** title, description and complete Open Graph tags must be present, and `og:url` must equal the canonical.
- **Robots per route class:** private pages noindex/nofollow; filtered and search URLs noindex; tracking-tagged URLs keep the clean canonical; unknown paths 404.
- **Leaks:** no `localhost`, "undefined" or "null" values.
- **Duplicates:** no duplicate titles or descriptions.
- **Structured data:** names the canonical URL.

Lengths are reported as warnings: practical checks, not search-engine rules. It exits non-zero on any error.

In **Admin → AI Content**, drafts show an approximate search-result and link preview of their title and description.
