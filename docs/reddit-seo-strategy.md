# Reddit strategy for Buyntra

Who this is for: whoever at Buyntra takes part on Reddit, and whoever reviews the results.
Last reviewed: 2026-10-02. Review it again when the live shop count or the cities change.

Reddit is a place to **be useful in public, and say who you are when you do**. Links are a side effect of that, not the goal. Nothing in this plan, or in the code that supports it, posts, comments, votes or monitors Reddit automatically.

---

## 1. Where Buyntra stands today

| Fact (production, 2026-10-02) | What it means for Reddit |
|---|---|
| 9 approved shops, 29 products, 7 customers | Most people who click through will see an almost empty catalogue. A customer-facing "check out Buyntra" post would disappoint, and likely get downvoted. |
| Shops in Chhatrapati Sambhajinagar (6), Kannad (2), Pune (1) | Customer-side answers only make sense for Sambhajinagar for now. Pune has one shop, so don't point Pune threads at Buyntra yet. |
| Shop owners can list free | **The shop-owner side is the real opportunity now:** honest answers to "how do I get my shop online / get local customers" questions. |
| `/sell`, `/faq`, `/terms` and `/shipping-returns` contain claims the code doesn't support (see §7) | **Fix these before linking them anywhere.** A Reddit reader will quote the wrong commission table back to you. |

**So the order is:** (1) fix the blocking pages, (2) take part as a disclosed founder in shop-owner and founder communities, (3) answer local Sambhajinagar questions where a listed shop really helps, (4) widen to more cities as listings grow.

---

## 2. Project analysis

**Purpose:** a local-commerce discovery platform. Customers find nearby shops, see products with live stock, and order or book services. Shop owners get an online storefront plus an orders, inventory and bookings dashboard.

**Audiences**
- *Customers* in cities with listings, who want to know whether a nearby shop has something before going.
- *Shop owners* (kirana, fashion, electronics, stationery, services) in tier-2 and tier-3 cities, who want local visibility and online orders without marketplace fees.

**Problems it solves:** "Does a shop near me have X in stock?" · "Which shops in my area sell X?" · "How do I get my small shop online without a website?"

**Public content inventory**

| Page | What it offers | Reddit-ready? |
|---|---|---|
| `/locations/<state>/<city>[/<category>]` | Real counts of shops, products and services per city and category; indexed only above a content threshold | ✅ The best page for local threads |
| `/shops/<id>` | Shop profile, products, hours, contact | ✅ Now previews correctly when shared (§9) |
| `/products/<id>`, `/products/c/<category>` | Price, live stock, shop | ✅ Only when it directly answers the question |
| `/compare/<type>/<a>-vs-<b>` | Factual side-by-side; no winner declared | ✅ When the comparison is indexable (API decides) |
| `/faq` | 23 Q&As for customers and sellers | ⚠️ Has two `needs-update` issues |
| `/sell` | Seller pitch and onboarding | ❌ The commission table is wrong (see §7) |
| `/about`, `/contact` | Company background, support | ✅ Background only |
| `/llms.txt`, `/skills/...` | Docs for AI assistants | Not for Reddit |

No blog, guides or original research exist. That's fine; see §8 for when to add one.

**Existing SEO (already strong, reused as-is):** canonical URLs without query strings, noindex for everything outside a public allowlist, sitemap and robots.txt, server-rendered metadata for static, category, location and comparison pages, JSON-LD, internal linking (`src/seo/linkGraph.js`), and a content-freshness registry (`src/content/content-registry.json` + admin Content Health).

**Analytics before this change:** none. There was no GA, no tag manager and no referrer or UTM capture. That gap is what §10 fills.

### Content map

```
Local commerce ─► Customer in Sambhajinagar ─► "Where can I buy X nearby / is it in stock?"  ─► /locations/maharashtra/<city>[/<category>] ─► city subreddit "where to buy" threads
Local commerce ─► Shop owner, tier-2 city   ─► "How do I get customers online / list my shop?" ─► /sell (after fixes), /faq#sellers           ─► small-business & founder subs
Local commerce ─► Shopper deciding          ─► "X vs Y, which one?"                            ─► /compare/products/<a>-vs-<b>                 ─► product-question threads in local subs
Local commerce ─► Founders / builders       ─► "How did you get offline shops online?"         ─► /about + an honest write-up in the post itself ─► startup / side-project subs
```

---

## 3. Communities

**Caveat:** Reddit blocked our research tools, so no subreddit's rules were read first-hand. Member counts and rule quotes below come from third-party trackers. **Read the sidebar and pinned posts yourself before every first post in a community, and re-check every few months.**

| Subreddit | Audience | Buyntra content that fits | Links / self-promo (as far as we know) | Use |
|---|---|---|---|---|
| r/aurangabad, or a Sambhajinagar-named sub | Residents of the city with 6 of our 9 shops | City location page, specific shop pages | **Not verified it exists.** Check manually. | Customer-side answers, disclosed. Ask mods before any founder post. **Highest local priority.** |
| r/pune (~298k) | Pune residents | Pune location page, once it has real listings | Not verified | Answers only, and only after Pune has meaningful inventory. |
| r/smallbusinessindia (~119k) | Indian small-business owners | `/sell`, seller FAQ | Not verified | **Best fit for the shop-owner side.** Answer questions; maybe one disclosed feedback post if the rules allow. |
| r/StartUpIndia (~440k) | Indian founders | The story in the post itself; `/about` | Third-party: "check out our app" posts discouraged, journey posts welcome | One honest founder post, e.g. what we learned getting kirana shops online. |
| r/indianstartups (~80–128k) | Indian founders | Same | Not verified; look for a weekly thread | A feedback request, weeks apart from the above, never cross-posted. |
| r/SideProject (~600–850k) | Global builders | Live product | Third-party: show-and-tell allowed, pure pitches removed | One showcase post. Brings feedback, not customers. |
| r/developersIndia (~1.6M) | Indian developers | The tech (geo search, 2dsphere) | Only inside the "Showcase Sunday" thread | Optional, technical framing only. |
| r/IndianEntrepreneur (~5k), r/ecommerceIndia (~3.5k) | Small | — | Not verified | Low priority. |
| r/smallbusiness (global) | Mostly US owners | — | "No business promotion posts… only in the weekly Promote-your-business thread" | At most one entry in the weekly thread. |
| r/Entrepreneur | Global | — | "Do not use this community to sell, promote… or drive traffic to your… company" | **Do not promote.** |
| r/india, r/AskIndia | National | — | Not verified | **Do not promote.** Answer only if a thread is specifically about a city we serve. |
| r/mumbai, r/bangalore, other metros | — | — | — | Not until we have shops there. |

**Sitewide rules that apply regardless of subreddit** (from secondary sources; the official pages couldn't be fetched):
- Reddit Rule 2: authentic participation; no spamming, vote manipulation, ban evasion or alt accounts. Breaking it can bring a sitewide ban.
- The "10% / 9:1" self-promotion ratio is old Reddiquette guidance, not a current sitewide rule, but many subreddits still enforce something like it. Treat it as a sensible floor.
- "It's fine to be a redditor with a website; it's not okay to be a website with a Reddit account."

---

## 4. Topic strategy and opportunity map

| Reddit question type | Where | Intent | Website resource | Link? | Priority |
|---|---|---|---|---|---|
| "Where can I buy <item> in Aurangabad / Sambhajinagar?" | City sub | Local purchase | `/locations/maharashtra/<city>/<category>` or a specific shop | Only if a listed shop actually stocks it; check first | **High** |
| "Any good <fashion/footwear/electricals> shops in <area>?" | City sub | Local recommendation | Category location page | Optional; name the shop in text first | High |
| "How do I get my shop / kirana online?" | r/smallbusinessindia | Seller how-to | Your answer itself; `/sell` once fixed | Usually no; offer it if they ask | **High** |
| "Is it worth listing on Swiggy/Zomato/Amazon as a small shop?" | Small-business subs | Comparison of channels | No page covers this; answer from experience | No | Medium |
| "How do I get more local customers?" | Small-business subs | Marketing advice | Answer: Google Business Profile, WhatsApp catalogue, local listing | Only as one option among several, disclosed | Medium |
| "Product A vs Product B?" | City or product sub | Buying decision | `/compare/products/<a>-vs-<b>`, if both are listed | Only if the comparison page exists and is indexable | Low (needs catalogue depth) |
| "How did you get offline shops to adopt an app?" | Founder subs | Founder learning | The post itself | No | Medium |
| "Which cities is X available in?" | Anywhere | Availability | `/locations` | Yes, it's the direct answer | Low |

**Don't** jump into threads about other platforms' outages, delivery complaints or price gouging to pitch Buyntra.

---

## 5. Response templates

Use these as starting points, not copy-paste. Rewrite each one for the thread you're answering: posting identical comments across threads is exactly what gets accounts flagged. **Always disclose.**

**A. Local "where can I buy X" (only when a listed shop really has it)**
> <Shop name> near <landmark> had <item> when I last checked; they also do <relevant detail>. Worth calling ahead: <phone if public>.
> (Disclosure: I work on Buyntra, a local-shops site. Their listing with current stock is here if useful: <tagged link>)

**B. Local recommendation where Buyntra has nothing useful:** answer with what you know, and don't mention Buyntra at all.

**C. Shop owner asking how to get online**
> Cheapest route I've seen work for small shops: (1) claim your Google Business Profile with real photos and hours; this does the most for "near me" searches. (2) A WhatsApp Business catalogue for regulars. (3) If you want people to see stock and order ahead, a local listing site. I'm on the team behind Buyntra, which is one of those (free to list), so weigh my bias. Happy to answer questions either way.

**D. Shop owner comparing marketplaces**
> Main things to compare: commission on each order, who handles delivery, whether customers can pay cash, and whether you keep the customer relationship. <Specific, factual comparison>. (I work on Buyntra, so I won't pretend to be neutral; ask me anything about how we do it.)

**E. Founder journey post (one per community, ever)**
> Title: What we learned trying to get 9 shops in Chhatrapati Sambhajinagar to list their stock online
> Body: the real story: what owners objected to, what worked, what didn't, numbers you're comfortable sharing, what you'd do differently. Link once, at the end, plainly. Then reply to every comment for the first day.

**F. "X vs Y?" product question**
> Spec-wise the differences that matter are <a>, <b>, <c>. <Neutral explanation; let them decide>. If you're in Sambhajinagar, <shop> lists both with prices: <comparison link> (I work on Buyntra).

**G. When someone criticises Buyntra:** thank them, fix it or say when you will, and don't argue. Never delete or edit after the fact to hide something.

**Never write:** "Visit our website", "best shops", "click here", "everything you need", or a link with no sentence explaining why it helps.

---

## 6. Accounts, transparency and profile

- Use **personal accounts of real team members** with a short bio, e.g. *"Building Buyntra (local shops online), Chhatrapati Sambhajinagar."* No keywords, no link spam in the profile. One link to `https://www.buyntra.in` is enough.
- **Disclose in the same comment** whenever Buyntra is mentioned: "I work on Buyntra" or "I'm part of the team behind Buyntra".
- A separate brand account (u/buyntra) is optional and only for official replies, like answering a complaint. Never use it alongside personal accounts to agree with each other.
- Take part outside Buyntra topics too. If an account only ever mentions Buyntra, it's a marketing account, and mods will treat it that way.
- **Never:** extra or bought accounts, asking colleagues or shop owners to upvote, posting the same content to several subs, deleting and reposting removed posts, or getting around a ban.

---

## 7. Pages to fix before they are linked

These come from the content registry (`frontend/src/content/content-registry.json`) and show in **Admin → Content Health**.

| Page | Problem | Blocks |
|---|---|---|
| `/sell`, `/faq`, `/terms` | The commission table (5–10% by category) doesn't match the code (one platform rate, currently 0%, online payments only) | Every shop-owner answer that links `/sell` |
| `/sell` | "Live in 24–48 hours" and "dedicated support" aren't enforced | Same |
| `/faq`, `/shipping-returns` | Mention a WhatsApp support line that doesn't exist | Customer answers linking these |
| `/shipping-returns`, `/terms` | Cancellation and refund timing contradict each other and the app | Any link to these |
| `/privacy` | New sentence about referral counts (added with this change); needs a policy-owner review | Not Reddit-facing |

**Until `/sell` is fixed, describe listing terms in your own words and don't link `/sell`.**

---

## 8. New pages: only when demand is real

No Reddit-specific landing pages were created, and none should be yet. The site already has the right page types (location, shop, comparison). What it lacks is listings in more cities.

Create a guide only when **the same question shows up in at least 3 separate threads within 60 days** and no existing page answers it. Likely candidates, if that happens:
- *"How to get your shop found online in a tier-2 city"*: a genuinely useful seller guide (Google Business Profile, WhatsApp, local listings; Buyntra as one option).
- *"Checking stock before you go: <city> shopping guide"*: only once a city has dozens of shops.

When you build one: a unique title and H1, a canonical URL, entries in `STATIC_PAGES` and `INDEXABLE_PATTERNS` (`src/seo/config.js`), internal links via `src/seo/linkGraph.js`, and a row in `content-registry.json` with a review cadence. No hidden linking structure "for Reddit"; it links like any other page.

---

## 9. Comparison, location and product pages on Reddit

- **Location pages** are the default link for local threads. They're indexed only when they list enough real content (API rule). Link only to pages that show shops relevant to the question.
- **Comparison pages** show facts side by side and never declare a winner, so they suit "A vs B" threads. Only link a comparison the API marks indexable (curated, public items).
- **Product and shop pages:** link directly only when that exact item or shop answers the question; otherwise prefer the category or location page. Don't promote the same shop over and over.
- **Link previews (fixed in this change):** Reddit, WhatsApp and similar apps build previews from the HTML the server returns, without running JavaScript. Until now, every shop, product and service URL previewed as the generic home page. The server now renders each listing's own title, description and photo (`src/seo/entityMeta.js`, shared with the pages' own tags). Missing listings render `noindex`.

---

## 10. Measuring it (built in this change)

**Admin → Referral Traffic** (`/admin/referrals`)
- Pick a source (defaults to Reddit) and a range (7, 30 or 90 days).
- Tiles: sessions, engaged sessions (%), page views (per session), returning vs new visitors, signups, orders, bookings, shops listed.
- Sessions per day (chart, with a table view), top landing pages, campaigns, all sources side by side, and unrecognised referrer hosts.
- **Reddit link builder:** paste a page and get the canonical link plus a tagged one (`?utm_source=reddit&utm_medium=referral&utm_campaign=<name>`). It refuses non-public pages (accounts, carts, orders, admin) and has a pre-share checklist.

**How it works:** the browser reports how each session started (utm tags, referrer host, landing page) and what happened in it. The server keeps **daily totals only**: no IPs, no user IDs, no cookies. Non-public landing paths are stored as `(private)`, so tokens and order IDs are never saved. Do Not Track and Global Privacy Control are honoured, staff screens are ignored, and rows expire after 400 days.

**Why tag Reddit links:** Reddit's apps and many in-app browsers send no referrer, so untagged clicks show up as "Direct". UTM tags don't create duplicate pages, because every page's canonical URL drops the query string (verified). If a subreddit dislikes tracking links, use the plain link; the visit will then be counted as Reddit only when a referrer is sent.

**Reading it honestly**
- Judge Reddit by **engaged sessions and what followed** (signups, shops listed, orders), not link counts. Reddit links are `nofollow`; they don't pass ranking signals and won't improve rankings by themselves.
- Conversions are credited to the last non-direct source within 30 days.
- The numbers are directional. Events come from the browser, so ad-blockers and opted-out visitors are missing, and someone could post fake beacons. Cross-check big swings against orders in the admin.

---

## 11. Finding conversations (manual, human-reviewed)

Nothing automated is built, and nothing should be. Reddit's Data API terms require approval for commercial use and forbid unapproved scraping. Auto-reply and keyword-triggered posting tools break the authenticity rule.

**Workflow:** one person, about 20 minutes, twice a week.
1. In any RSS reader, subscribe to a handful of feeds (logged-out feeds are rate-limited, so keep it small):
   - `https://www.reddit.com/r/aurangabad/new/.rss` (once you've confirmed the sub exists)
   - `https://www.reddit.com/r/smallbusinessindia/search.rss?q=online+OR+customers+OR+kirana&restrict_sr=1&sort=new`
   - `https://www.reddit.com/search.rss?q=%22Sambhajinagar%22+OR+%22Aurangabad%22+shop&sort=new`
2. Log anything worth answering in the opportunity report (§12).
3. A human decides whether to answer, and if so writes the answer by hand. If Buyntra doesn't really help, answer without it or skip the thread.

### 12. Opportunity report template

```
REDDIT CONTENT OPPORTUNITY  —  <date>, reviewed by <name>
Thread:                <url>
Subreddit / rules checked:   r/<name> — links allowed? self-promo rule? (yes/no, date checked)
User question:         <one line>
Recommended answer:    <draft, in our own words>
Relevant Buyntra page: <path>  (fresh? checked prices/stock/hours on <date>)
Why the page helps:    <what it adds beyond the answer>
Link recommended:      yes / no / only if asked
Disclosure line:       included
Outcome (later):       comment score, replies, sessions from campaign <name>
```

---

## 13. Calendar (sustainable, not a quota)

Fewer, better contributions beat volume. Skip a week rather than post something weak.

| Week | Focus |
|---|---|
| 1 | Fix the §7 blockers. Confirm which local subs exist; read the rules of every sub in §3; set up the RSS feeds. |
| 2–3 | Answer 2–4 shop-owner questions in r/smallbusinessindia with no Buyntra mention unless asked. Build the account's history. |
| 4 | One founder journey post (template E) in r/StartUpIndia. Reply to every comment. |
| 5–6 | Local answers in the Sambhajinagar sub where a listed shop really helps (template A). Review Referral Traffic. |
| 7 | One showcase or feedback post (r/SideProject *or* r/indianstartups, not both the same week; different write-ups). |
| 8 | Review: which landing pages got engaged sessions? Which questions came up 3+ times (§8)? Update this doc. |

---

## 14. Final audit

```
REDDIT SEO AUDIT — 2026-10-02
Project topics:       local shop discovery, live stock, ordering/booking, free shop listing
Target communities:   city sub for Chh. Sambhajinagar (verify), r/smallbusinessindia, r/StartUpIndia,
                      r/indianstartups, r/SideProject; r/pune later. Avoid: r/Entrepreneur, r/india, metros.
Relevant pages:       /locations/*, /shops/<id>, /products/<id>, /products/c/*, /compare/*, /faq, /about
Reddit-friendly now:  location pages, shop/product/service pages (previews fixed), comparison pages
Blocked until fixed:  /sell (commission), /faq + /shipping-returns (WhatsApp, refund timing), /terms
Comparison pages:     exist; factual, no winner; link only indexable ones
Location pages:       exist; data-driven indexing; best fit for local threads
Guides:               none; create only on repeated demand (§8)
FAQs:                 /faq, 23 Q&As; two needs-update issues
Referral tracking:    new; first-party daily counters, UTM + referrer, DNT honoured
Analytics:            new admin report /admin/referrals with link builder
```
