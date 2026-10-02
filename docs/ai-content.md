# AI-assisted content

Who this is for: admins who review AI content, and developers maintaining it.
Last reviewed: 2026-10-02.

AI writes **drafts** from each page's own listing data. Every draft is checked against that data, and nothing reaches a page until an admin approves and publishes it. Shops' and admins' own text is never changed: published AI copy appears alongside it, with a disclosure ("Written with AI assistance from this page's listing details, reviewed by Buyntra staff").

```
listing data (sources.js) ─► prompt template (templates.js) ─► provider (Claude) ─► validation (validate.js)
   ─► draft version ─► admin edits / regenerates ─► submit ─► approve ─► publish ─► page (re-validated when served)
```

## Turning it on

Set these in the backend environment (never in the frontend):

```
AI_CONTENT_ENABLED=true
ANTHROPIC_API_KEY=sk-ant-...           # or an `ant auth login` profile on the server
AI_MODEL=claude-opus-5-5               # default
AI_EFFORT=medium                       # low | medium | high | xhigh | max
AI_DAILY_GENERATION_LIMIT=200          AI_RATE_LIMIT=10 (per admin per minute)
AI_BULK_GENERATION_ENABLED=false       AI_BULK_MAX_ITEMS=50
```

Then run `npm run create-indexes` once. Generation is off by default; the admin page says so.

## Content types

| Type | Page | Writes | Shown |
|---|---|---|---|
| `product-description-v1` | product | overview, up to 5 highlights, SEO title, meta description, main-image alt text | "Overview" on the product page; title/description/alt |
| `shop-description-v1` | shop | overview, SEO title, meta description | "Overview" in the shop's About tab; title/description |
| `service-description-v1` | service | overview, what to expect, SEO title, meta description | "Overview" on the service page; title/description |
| `category-intro-v1` | catalogue category/subcategory | intro, what to compare, up to 3 internal links, meta description | under the H1 (server-rendered); description |
| `location-intro-v1` | city, city + category | intro (only what is listed there), up to 3 internal links, meta description | under the H1 (server-rendered); description |
| `research-summary-v1` | published research report | executive summary, plain-language findings | a "Summary" section above the findings; the findings and tables stay authoritative |

**Not built, deliberately:**
- **FAQ generation:** delivery, returns and payment answers would be invented, since no such data exists per listing.
- **Comparison copy:** the comparison page already states the differences from the data.
- **Blog articles:** there's no blog.
- **Translation:** the site is English-only, with no i18n system.
- **Shopping assistant and AI search:** live AI calls on every visitor request, with cost and abuse exposure.

The provider interface and templates leave room for these if they're wanted.

## What the AI is given and what it may say

- **Source data** (`sources.js`): public listing facts only (names, brand, category, specifications, options, counts, city).
  - **Never included:** prices, stock, ratings, contact numbers, street addresses, or anything about customers.
  - **Sufficient data required first:** a product needs 3 specifications or a real description; category and location pages must already be indexable. If the data falls short, no AI call is made.
- **Prompt** (`templates.js`): one fixed system prompt with the rules. The source data is fenced in `<source_data>` and declared untrusted. Text in a listing that looks like an instruction is ignored (prompt-injection boundary), and a `</source_data>` inside the data is stripped.
- **Validation** (`validate.js`), run on every draft, edit and restore, again at publishing, and when the page serves it:
  - **Shape:** the output has the right fields, within length limits.
  - **Numbers:** every number must appear in the source data.
  - **Claims:** no prices, discounts, stock, delivery promises, ratings or reviews, warranties or returns, certifications, superlatives ("best"), or business history, unless the source states them.
  - **Links:** internal links only from the offered list, with natural, distinct anchors.
  - **Injection:** no echoed instructions.
  - **Duplicates:** a near-duplicate of other content of the same type (more than 50% shared phrasing) is rejected.

## Workflow (Admin → AI Content)

1. **Generate** a draft for a page, or bulk-generate for several (behind a separate setting). Bulk asks you to type the count to confirm, after showing a cost estimate.
2. **Review:**
   - **Check:** the validation result and the live source data the draft was checked against.
   - **Change:** edit any field (saved as a new version), or regenerate with an optional style note (also a new version).
   - **Compare:** view any two versions side by side, and restore an old one if needed.
3. **Submit**, then **Approve** (records the reviewer), then **Publish**. Unpublish, reject or archive at any time.
4. **When the data changes:** the page keeps showing the published version, checked at most hourly:
   - **Still matches:** it stays up and is marked **stale** for review.
   - **No longer matches** (e.g. a number changed): it's **hidden** automatically until republished.

Every generation and action is in the item's history: who, when, model, template id, and the hash of the data it was based on. Token use and estimated cost per call go to `AiUsage` (kept for a year). The dashboard shows statuses, stale and hidden counts, failures and 30-day cost.

## Safety and cost limits

- **Who can generate:** admins only.
- **Rate limits:** 20 requests per minute per IP, 10 generations per minute per admin, and a daily cap across everyone.
- **Repeat requests:** an identical request within 24 hours reuses the existing draft instead of calling the API again.
- **Bulk jobs:**
  - **Runs:** in the background worker, one item at a time.
  - **Failures:** each item is tried at most twice, and a failed item never stops the job.
  - **Limits:** reaching the daily cap pauses the job rather than failing it.
  - **Results:** bulk jobs only create drafts.
- **Safety refusals:** if Claude's safety classifier declines, the request is retried server-side on Anthropic's recommended fallback model (`fallbacks: "default"`). A final refusal is recorded and nothing is stored.

## Checking

- `npm run audit:ai-content` (in `bd/`) reports:
  - published items that no longer match the data
  - published items without a reviewer
  - stale items and duplicates
  - missing metadata
  - pages without content
  - usage and cost

  It prints paths only.
- Tests: `bd/src/__tests__/aiContent.test.js` (validation, prompt fencing, provider request and response handling).
