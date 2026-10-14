# Reddit strategy for Buyntra

Who this is for: whoever at Buyntra takes part on Reddit, and whoever reviews the results.
Last reviewed: 2026-10-14 (main branch). Review it again when the live shop count or the cities change.

> This is the `main`-branch version of the plan first written on the `SEO` branch (2026-10-02). The strategy is the same; the file paths, the fixed pages and the community research are updated for `main`.

Reddit is a place to **be useful in public, and say who you are when you do**. Links are a side effect of that, not the goal. Nothing in this plan, or in the code that supports it, posts, comments, votes or monitors Reddit automatically.

---

## 1. Where Buyntra stands today

| Fact (production, as recorded 2026-10-02 — re-check in the admin dashboard) | What it means for Reddit |
|---|---|
| 9 approved shops, 29 products, 7 customers | Most people who click through will see an almost empty catalogue. A customer-facing "check out Buyntra" post would disappoint, and likely get downvoted. |
| Shops in Chhatrapati Sambhajinagar (6), Kannad (2), Pune (1) | Customer-side answers only make sense for Sambhajinagar for now. Pune has one shop, so don't point Pune threads at Buyntra yet. |
| Shop owners can list free | **The shop-owner side is the real opportunity now:** honest answers to "how do I get my shop online / get local customers" questions. |
| `/sell`, `/faq` and `/terms` disagree about seller pricing (see §7) | **Fix that before linking them anywhere.** A Reddit reader will quote the wrong commission table back to you. |

**So the order is:** (1) settle seller pricing, (2) take part as a disclosed founder in shop-owner and founder communities, (3) answer local Sambhajinagar questions where a listed shop really helps, (4) widen to more cities as listings grow.

---

## 2. Project analysis

**Purpose:** a local-commerce discovery platform. Customers find nearby shops, see products with live stock, and order or book services. Shop owners get an online storefront plus an orders, inventory and bookings dashboard.

**Audiences**
- *Customers* in cities with listings, who want to know whether a nearby shop has something before going.
- *Shop owners* (kirana, fashion, electronics, stationery, services) in tier-2 and tier-3 cities, who want local visibility and online orders without marketplace fees.

**Problems it solves:** "Does a shop near me have X in stock?" · "Which shops in my area sell X?" · "How do I get my small shop online without a website?"

**Public content inventory (main branch)**

| Page | What it offers | Reddit-ready? |
|---|---|---|
| `/locations/<state>/<city>[/<category>]` | Real counts of shops, products and services per city and category; indexed only above a content threshold | ✅ The best page for local threads |
| `/shops/<id>` | Shop profile, products, hours, contact | ✅ Previews correctly when shared (§9) |
| `/products/<id>`, `/products?categoryId=…` | Price, live stock, shop; category listing | ✅ Only when it directly answers the question |
| `/compare/<type>/<a>-vs-<b>` | Factual side-by-side; no winner declared | ✅ For an "A vs B" thread, when both items are listed. All comparisons are `noindex` on main, which doesn't stop linking them |
| `/faq` | Customer and seller Q&As, checked against the app on 2026-10-13 | ✅ Except the commission answer (§7) |
| `/shipping-returns` | Delivery, pickup, cancellation and refunds, corrected 2026-10-13 | ✅ |
| `/sell` | Seller pitch and onboarding | ❌ The commission table is unresolved (§7) |
| `/about`, `/contact` | Company background, support | ✅ Background only |
| `/llms.txt`, `/skills/...` | Docs for AI assistants | Not for Reddit |

No blog, guides or original research exist. That's fine; see §8 for when to add one.

**Existing SEO (reused as-is):** canonical URLs without query strings, noindex for everything outside a public allowlist, sitemap and robots.txt, build-time head tags for static pages plus link previews for shared dynamic pages (§9), JSON-LD, breadcrumbs and related-page links, and a content review register (`frontend/src/content/pages.js` + **Admin → Content Review**).

### Content map

```
Local commerce ─► Customer in Sambhajinagar ─► "Where can I buy X nearby / is it in stock?"  ─► /locations/maharashtra/<city>[/<category>] ─► r/Aurangabad "where to buy" threads
Local commerce ─► Shop owner, tier-2 city   ─► "How do I get customers online / list my shop?" ─► /faq (seller answers), /sell after §7      ─► small-business & founder subs
Local commerce ─► Shopper deciding          ─► "X vs Y, which one?"                            ─► /compare/products/<a>-vs-<b>                 ─► product-question threads in local subs
Local commerce ─► Founders / builders       ─► "How did you get offline shops online?"         ─► /about + an honest write-up in the post itself ─► startup / side-project subs
```

---

## 3. Communities

**Caveat:** Reddit blocks automated fetching, so no subreddit's rules were read first-hand. Rules below are from third-party rule indexes (ThreadFox, Thread Otter, read 2026-10-04 to 10-13) and member counts from GummySearch. **Open `reddit.com/r/<name>/about/rules` logged in and read the pinned posts yourself before your first post in any community, and re-check every few months.**

| Subreddit | Audience | Buyntra content that fits | Links / self-promo (third-party, verify) | Use |
|---|---|---|---|---|
| r/Aurangabad (~7k, revived, "Ask Aurangabad" flair; no sub under the new city name found) | Residents of the city with 6 of our 9 shops | City location page, specific shop pages | Rules unverified. A "Promotion" flair exists, so local promos may be tolerated | **Highest local priority.** Customer answers, disclosed. Modmail before any founder or brand post |
| r/smallbusinessindia (~120k) | Indian small-business owners | Seller FAQ; your answer itself | Rule 1: 9 genuine contributions per 1 of your own. Rule 2: software promotion needs mod coordination 5+ days ahead. Rule 3: **no external links**, no "follow us" | **Best fit for the shop-owner side.** Answer questions without links; ask mods before any Buyntra post |
| r/StartUpIndia (~451k) | Indian founders | The story in the post itself; `/about` | Rule 8: startup promotions **only on Saturdays**, or in the weekly pinned megathread. No link spam | One honest founder post, on a Saturday |
| r/indianstartups (~134k) | Founders; posting limited to approved users | Same | Rule 2: no direct sales, ads or promotional posts; anything you have a stake in counts | Value-first posts only (lessons, a feedback ask), never an ad |
| r/IndiaBusiness (~144k) | Indian retail and online-selling owners | Seller FAQ | Self-promotion only with mod approval; violators banned | Answer questions; promotion only after approval |
| r/IndianEntrepreneur (~40k) | Smaller founder community | Same | Promotion must add real value; "Promotion" flair; no repeated links; **no AI-written posts** | A flaired, value-first post, far apart from others |
| r/SideProject (global) | Builders | Live product | Show-and-tell allowed, pure pitches removed (unverified) | One showcase post. Brings feedback, not customers |
| r/pune, r/mumbai, r/bangalore, r/Chennai, r/delhi | City residents | Location pages once a city has real listings | Mostly "promotion only with mod permission"; Mumbai's rules unverified | Answers without links only, and only for cities with meaningful listings. Not now |
| r/hyderabad (~618k) | City residents | — | Rule 12: no advertising without mod permission; flair required; throwaway accounts removed | Not until there are shops there |
| r/india, r/AskIndia | National | — | r/AskIndia Rule 7: no marketing or surveys | **Do not promote.** Answer only if a thread is about a city we serve |
| r/smallbusiness, r/Entrepreneur (global) | Mostly US owners | — | Promotion only in their weekly threads; r/Entrepreneur bans AI-written content | Low value; at most one entry in a weekly thread |
| r/IndianShopping | — | — | Unverified; not indexed | Check manually before considering |

**Sitewide rules that apply regardless of subreddit** (Reddit's official pages couldn't be fetched; these come from secondary sources):
- Authentic participation only: no spamming, vote manipulation, ban evasion or alt accounts. Breaking this can bring a sitewide ban.
- Reddit treats as spam "users who contribute primarily with links to businesses they own or benefit from".
- The "10% / 9:1" ratio is old Reddiquette guidance, not a current sitewide rule, but subreddits such as r/smallbusinessindia enforce it themselves. Treat it as a sensible floor.
- No asking colleagues, shop owners or friends to upvote.

---

## 4. Topic strategy and opportunity map

| Reddit question type | Where | Intent | Website resource | Link? | Priority |
|---|---|---|---|---|---|
| "Where can I buy <item> in Aurangabad / Sambhajinagar?" | r/Aurangabad | Local purchase | `/locations/maharashtra/<city>/<category>` or a specific shop | Only if a listed shop actually stocks it; check first | **High** |
| "Any good <fashion/footwear/electricals> shops in <area>?" ("Looking for a…" posts are among the top topics in Indian city subs) | City sub | Local recommendation | Category location page | Optional; name the shop in text first | High |
| "How do I get my shop / kirana online?" "How do I get on Google Maps / ONDC?" | r/smallbusinessindia, r/IndiaBusiness | Seller how-to | Your answer itself | **No** in r/smallbusinessindia (no external links); elsewhere only if asked | **High** |
| "Swiggy Instamart / quick commerce is here; what happens to kiranas?" | r/Aurangabad, small-business subs | Discussion | None; share what you've seen | No | Medium |
| "Is it worth listing on Swiggy/Zomato/Amazon as a small shop?" | Small-business subs | Comparison of channels | No page covers this; answer from experience | No | Medium |
| "Product A vs Product B?" | City or product sub | Buying decision | `/compare/products/<a>-vs-<b>`, if both are listed | Only if both items are listed and current | Low (needs catalogue depth) |
| "How did you get offline shops to adopt an app?" | Founder subs | Founder learning | The post itself | No | Medium |
| "Which cities is X available in?" | Anywhere | Availability | `/locations` | Yes, it's the direct answer | Low |

**Don't** jump into threads about other platforms' outages, delivery complaints or price gouging to pitch Buyntra.

---

## 5. Response templates

Use these as starting points, not copy-paste. Rewrite each one for the thread you're answering: posting identical comments across threads is exactly what gets accounts flagged. Several of these communities ban AI-written posts; write in your own words. **Always disclose.**

**A. Local "where can I buy X" (only when a listed shop really has it)**
> <Shop name> near <landmark> had <item> when I last checked; they also do <relevant detail>. Worth calling ahead: <phone if public>.
> (Disclosure: I work on Buyntra, a local-shops site. Their listing with current stock is here if useful: <tagged link>)

**B. Local recommendation where Buyntra has nothing useful:** answer with what you know, and don't mention Buyntra at all.

**C. Shop owner asking how to get online**
> Cheapest route I've seen work for small shops: (1) claim your Google Business Profile with real photos and hours; this does the most for "near me" searches. (2) A WhatsApp Business catalogue for regulars. (3) If you want people to see stock and order ahead, a local listing site. I'm on the team behind Buyntra, which is one of those (free to list), so weigh my bias. Happy to answer questions either way.
> (In r/smallbusinessindia: no link, and keep this to the rare 1-in-10 contribution about your own product.)

**D. Shop owner comparing marketplaces**
> Main things to compare: commission on each order, who handles delivery, whether customers can pay cash, and whether you keep the customer relationship. <Specific, factual comparison>. (I work on Buyntra, so I won't pretend to be neutral; ask me anything about how we do it.)
> Don't quote Buyntra's commission until §7 is settled.

**E. Founder journey post (one per community, ever)**
> Title: What we learned trying to get 9 shops in Chhatrapati Sambhajinagar to list their stock online
> Body: the real story: what owners objected to, what worked, what didn't, numbers you're comfortable sharing, what you'd do differently. Link once, at the end, plainly. Then reply to every comment for the first day.
> In r/StartUpIndia, post it on a Saturday.

**F. "X vs Y?" product question**
> Spec-wise the differences that matter are <a>, <b>, <c>. <Neutral explanation; let them decide>. If you're in Sambhajinagar, <shop> lists both with prices: <comparison link> (I work on Buyntra).

**G. When someone criticises Buyntra:** thank them, fix it or say when you will, and don't argue. Never delete or edit after the fact to hide something.

**Never write:** "Visit our website", "best shops", "click here", "everything you need", or a link with no sentence explaining why it helps.

---

## 6. Accounts, transparency and profile

- Use **personal accounts of real team members** with a short bio, e.g. *"Building Buyntra (local shops online), Chhatrapati Sambhajinagar."* No keywords, no link spam in the profile. One link to `https://www.buyntra.in` is enough.
- **Disclose in the same comment** whenever Buyntra is mentioned: "I work on Buyntra" or "I'm part of the team behind Buyntra".
- A separate brand account (u/buyntra) is optional and only for official replies, like answering a complaint. Never use it alongside personal accounts to agree with each other.
- Take part outside Buyntra topics too. If an account only ever mentions Buyntra, it's a marketing account, and mods will treat it that way. Many subs also apply hidden karma and account-age minimums, so a new account should build a real history first.
- **Never:** extra, throwaway or bought accounts, asking colleagues or shop owners to upvote, posting the same content to several subs, deleting and reposting removed posts, or getting around a ban.

---

## 7. Pages to fix before they are linked

Tracked as open issues in `frontend/src/content/pages.js`; they show in **Admin → Content Review**.

| Page | Problem | Status on main | Blocks |
|---|---|---|---|
| `/sell`, `/faq`, `/terms` | Seller pricing is stated three ways: 5/7/8/10% by category (`/sell`), 5–10% (`/faq`), a one-time onboarding fee and no commission (`/terms`). The code applies one platform-wide percentage (`PLATFORM_COMMISSION_PERCENT`, 0 locally) | **Open** — needs a business decision | Every shop-owner answer that links `/sell`, or quotes a rate |
| `/sell` | "24–48 hr onboarding", "Takes 5 minutes", "Dedicated support" have no SLA behind them | Open | Same |
| `/faq`, `/shipping-returns` | Promised a WhatsApp support line that doesn't exist; refund and response times the app doesn't track | **Fixed 2026-10-13** | — |
| `/terms` | Pricing section as above; heading says "Terms & Conditions" | Open, needs legal review | Not Reddit-facing |

**Until seller pricing is settled, describe listing terms in your own words ("free to list") and don't link `/sell`.**

---

## 8. New pages: only when demand is real

No Reddit-specific landing pages were created, and none should be yet. The site already has the right page types (location, shop, comparison). What it lacks is listings in more cities.

Create a guide only when **the same question shows up in at least 3 separate threads within 60 days** and no existing page answers it. Likely candidates, if that happens:
- *"How to get your shop found online in a tier-2 city"*: a genuinely useful seller guide (Google Business Profile, WhatsApp, local listings; Buyntra as one option).
- *"Checking stock before you go: <city> shopping guide"*: only once a city has dozens of shops.

When you build one: a unique title and H1, a canonical URL, entries in `STATIC_PAGES` and `INDEXABLE_PATTERNS` (`frontend/src/seo/config.js`) and in the sitemap's `STATIC_PATHS` (`bd/src/services/sitemapService.js`), related-page links (`frontend/src/components/seo/RelatedPages.jsx`), and an entry in `frontend/src/content/pages.js` with a review trigger. No hidden linking structure "for Reddit"; it links like any other page.

---

## 9. Comparison, location and product pages on Reddit

- **Location pages** are the default link for local threads. They're indexed only when they list enough real content. Link only to pages that show shops relevant to the question; a city page with one shop is `noindex` and adds little over linking the shop itself.
- **Comparison pages** show facts side by side and never declare a winner, so they suit "A vs B" threads. On main they are all `noindex` (visitor-built), which doesn't stop you linking a relevant one.
- **Product and shop pages:** link directly only when that exact item or shop answers the question; otherwise prefer the category or location page. Don't promote the same shop over and over.
- **Link previews:** Reddit, WhatsApp and similar apps build previews from the HTML the server returns, without running JavaScript. On main this is handled by a Vercel function (`frontend/api/link-preview.js`): `vercel.json` sends only link-preview bots on shop, product, service, location and comparison URLs to it, and it returns that page's own title, description and photo. People and search engines get the normal app. Unlisted or missing items get the generic card and `noindex`.

---

## 10. Measuring it

**Admin → Referral Traffic** (`/admin/referrals`)
- Pick a source (defaults to Reddit) and a range (7, 30 or 90 days).
- Tiles: sessions, engaged sessions (%), page views (per session), returning vs new visitors, signups, orders, bookings, shops listed.
- Sessions per day (chart, with a table view), top landing pages, campaigns, all sources side by side, and unrecognised referrer hosts.
- **Reddit link builder:** paste a page and get the canonical link plus a tagged one (`?utm_source=reddit&utm_medium=referral&utm_campaign=<name>`). It refuses non-public pages (accounts, carts, orders, admin) and has a pre-share checklist.

**How it works:** the browser reports how each session started (utm tags, referrer host, landing page) and what happened in it. The server keeps **daily totals only**: no IPs, no user IDs, no cookies. Non-public landing paths are stored as `(private)`, so tokens and order IDs are never saved. Do Not Track and Global Privacy Control are honoured, automated browsers and staff screens are ignored, and rows expire after 400 days. (Code: `frontend/src/utils/referral.js`, `frontend/src/components/seo/ReferralTracker.jsx`, `bd/src/services/referralService.js`.)

**Why tag Reddit links:** Reddit's apps and many in-app browsers send no referrer, so untagged clicks show up as "Direct". UTM tags don't create duplicate pages, because every page's canonical URL drops the query string. If a subreddit dislikes tracking links, use the plain link; the visit will then be counted as Reddit only when a referrer is sent.

**Reading it honestly**
- Judge Reddit by **engaged sessions and what followed** (signups, shops listed, orders), not link counts. Reddit links are `nofollow`; they don't pass ranking signals and won't improve rankings by themselves.
- Conversions are credited to the last non-direct source within 30 days.
- The numbers are directional. Events come from the browser, so ad-blockers and opted-out visitors are missing, and someone could post fake beacons. Cross-check big swings against orders in the admin.

---

## 11. Finding conversations (manual, human-reviewed)

Nothing automated is built, and nothing should be. Reddit's Data API terms require approval for commercial use and forbid unapproved scraping. Auto-reply and keyword-triggered posting tools break the authenticity rule.

**Workflow:** one person, about 20 minutes, twice a week.
1. In any RSS reader, subscribe to a handful of feeds (logged-out feeds are rate-limited, so keep it small):
   - `https://www.reddit.com/r/Aurangabad/new/.rss`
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
Relevant Buyntra page: <path>  (fresh? checked prices/stock/hours on <date>; open issues in Admin → Content Review?)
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
| 1 | Settle seller pricing (§7). Read the rules of every sub in §3 logged in; modmail r/Aurangabad and r/smallbusinessindia about what's allowed; set up the RSS feeds. |
| 2–3 | Answer 2–4 shop-owner questions in r/smallbusinessindia with no Buyntra mention. Build the account's history. |
| 4 | One founder journey post (template E) in r/StartUpIndia, on a Saturday. Reply to every comment. |
| 5–6 | Local answers in r/Aurangabad where a listed shop really helps (template A). Review Referral Traffic. |
| 7 | One value-first post (r/indianstartups *or* r/IndianEntrepreneur with the Promotion flair, not both the same week; different write-ups). |
| 8 | Review: which landing pages got engaged sessions? Which questions came up 3+ times (§8)? Update this doc. |

---

## 14. Final audit

```
REDDIT SEO AUDIT — 2026-10-14 (main)
Project topics:       local shop discovery, live stock, ordering/booking, free shop listing
Target communities:   r/Aurangabad, r/smallbusinessindia, r/StartUpIndia (Saturdays), r/indianstartups,
                      r/IndiaBusiness, r/IndianEntrepreneur; city subs later. Avoid: r/Entrepreneur, r/india, r/AskIndia promos
Relevant pages:       /locations/*, /shops/<id>, /products/<id>, /compare/*, /faq, /shipping-returns, /about
Reddit-friendly now:  location pages, shop/product/service pages (previews via Vercel function), comparison pages, /faq
Blocked until fixed:  /sell and the /faq commission answer (seller pricing conflict); /terms (legal review)
Comparison pages:     exist; factual, no winner; noindex on main (visitor-built)
Location pages:       exist; data-driven indexing; best fit for local threads
Guides:               none; create only on repeated demand (§8)
FAQs:                 /faq, checked against the app 2026-10-13; commission answer open
Referral tracking:    first-party daily counters, UTM + referrer, DNT/GPC honoured (ported from SEO branch)
Analytics:            admin report /admin/referrals with Reddit link builder
```
