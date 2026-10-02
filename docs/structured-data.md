# Structured data (schema.org JSON-LD)

Who this is for: developers adding or changing pages.
Last reviewed: 2026-10-02.

Every indexable page carries **one** JSON-LD `@graph` describing what the page shows. Noindexed pages (search, cart, account, admin, 404, thin pSEO pages) carry none.

```
API data ─► the page's own builder inputs ─► pageSchema()  (src/seo/schema.js)
                                              ├─► <JsonLd> in the server HTML   (app/[[...slug]]/page.tsx, server views)
                                              └─► <Seo jsonLd> once the app runs (replaces the server copy, never adds a second)
validateSchemaGraph() (src/seo/schemaValidation.mjs) ─► dev console warnings · npm run schema:audit
```

## Where things live

| Piece | File |
|---|---|
| Builders, `@id`s, template → type map (`SCHEMA_TYPES`), `pageSchema()`, `serializeJsonLd()` | `frontend/src/seo/schema.js` |
| Page helpers used by both server and app: `shopPageSchema`, `productPageSchema`, `servicePageSchema`, `staticPageSchema` | `frontend/src/seo/schema.js` |
| Shared breadcrumbs and page text | `frontend/src/seo/entityMeta.js`, `seo/config.js` |
| Renderer (server or client, safe serialisation) | `frontend/src/components/seo/JsonLd.jsx` |
| Validator | `frontend/src/seo/schemaValidation.mjs` |
| Crawl-and-validate audit | `frontend/scripts/schema-audit.mjs` (`npm run schema:audit`) |

## What each page gets

| Page | Types |
|---|---|
| Home | Organization, WebSite (+ SearchAction for `/search?q=`), WebPage |
| About / Contact / Sell / policies | AboutPage / ContactPage / WebPage |
| `/shops`, `/products`, `/services` | CollectionPage |
| `/faq` | FAQPage: the questions on the page, **except** answers flagged `reviewNote` in `content/faqs.js` (unconfirmed) |
| `/shops/<id>` | ItemPage, BreadcrumbList, LocalBusiness (most specific Store subtype for the shop's category): address, geo, phone, opening hours, AggregateRating |
| `/products/<id>` | ItemPage, BreadcrumbList, Product, Offer (or AggregateOffer across priced options), Brand, seller → the shop's LocalBusiness |
| `/services/<id>` | ItemPage, BreadcrumbList, Service, Offer, provider → the shop's LocalBusiness |
| Category, location pages | CollectionPage, BreadcrumbList, ItemList (the items on the page, first page only) |
| Comparison (indexable only) | WebPage, BreadcrumbList, ItemList of the compared items |

Entities are linked by `@id`: `https://www.buyntra.in/#organization`, `/#website`, and `<canonical url>#webpage | #breadcrumb | #product | #business | #service | #itemlist`. All URLs come from `canonicalUrl()`.

## Data rules (do not relax)

- **Price** = the price the page shows before an option is picked (listing price, or the lowest active option price). Different option prices become an AggregateOffer (low, high, count). Currency INR. **Availability** = the listing's stock flag.
- **Seller** is the shop, not Buyntra.
- **sku / mpn** only when the value is one code. Several variants' codes in one field are omitted. `mpn` comes from the catalogue's "Model" specification. **No GTIN**: the data has none.
- **Brand**: catalogue brand (normalised) first, then the listing's brand. The product page now shows a Brand row so the markup matches the page.
- **Ratings** only for shops and services, from customer ratings, with their count, as the page shows them. Products have no ratings. The "Star Rating" specification on appliances is an energy label and is never a review rating.
- **Standalone service providers** are private people; their names are not put in markup.
- Text is decoded from the API's HTML escaping, empty values are dropped, and JSON is serialised with `<`, `>` and `&` escaped.

## Not applicable today

Article/author (no blog), Review bodies (only aggregate ratings exist), product variants as ProductGroup (options are picked on one URL with no per-variant URL), hreflang/multilingual (English only), social `sameAs` (none published).

## Rich results: what to expect

- **Product snippets / merchant listings:** product pages have name, image, offer (price, currency, availability), so they're eligible. Google may still want shipping/returns data for merchant listings; that data doesn't exist.
- **Breadcrumbs:** eligible.
- **Review stars** on shops: the data qualifies (third-party customer ratings with counts); display is up to Google.
- **FAQ rich results:** Google shows these only for authoritative government and health sites, so not for Buyntra. The markup is still valid.
- **Sitelinks search box:** retired by Google. The SearchAction stays as accurate site description.

## Checking

```bash
npm run schema:audit                                   # local site on :3001, sampled per sitemap section
npm run schema:audit -- https://www.buyntra.in --all   # the live site, every sitemap URL
```

It reports, per template: pages, indexable, with schema, missing, errors, warnings, duplicates. It exits non-zero on any error. In development, `<Seo>` logs `[schema]` warnings in the browser console for any graph that fails validation.

## Adding a page type

Add a branch to `pageSchema()` (or a `*PageSchema` helper) that uses only the data the page renders. Call it from the app page via `<Seo jsonLd>` and from the server output via `<JsonLd>` with the same arguments. Add the template to `SCHEMA_TYPES` and to the audit's `TEMPLATES`, then run the audit.
