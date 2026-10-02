---
name: buyntra-local-search
description: Find shops, in-stock products and bookable services near a location in India using Buyntra's public read-only API, then link the user to the matching Buyntra page to order or book.
---

# Buyntra local search

Buyntra lists neighbourhood shops, the products each shop has in stock, and local services (salons, repairs, cleaning, tutoring and more). Use this skill when someone wants to find something to buy or book **near a place**.

Everything here is read-only and needs no API key. Ordering, checkout and booking require a signed-in customer, so do not try to place orders: send the user to the page instead.

## Base URL

`https://shopnear-bd.kodeneurons.in/api/v1`

Every response is JSON shaped as `{ "status": "success", "data": { ... } }`. Errors return `{ "status": "fail", "message": "..." }` with a 4xx code.

## 1. Get coordinates

All location searches need `lat` and `lng` (decimal degrees). If the user names a place, geocode it first. `radius` is in kilometres.

## 2. Search

| Goal | Request | Notes |
| --- | --- | --- |
| Shops near a point | `GET /search/shops?lat=..&lng=..&radius=10&q=grocery` | `radius` 1–200 km, `q` optional |
| Products in stock nearby | `GET /search/products?lat=..&lng=..&radius=10&q=rice` | `q` optional; results carry the selling shop |
| Shops, products and services together | `GET /search/combined?lat=..&lng=..&radius=10&q=..` | Best for vague requests |
| Shops sorted by rating | `GET /shops/search?lat=..&lng=..&radius=10&sortBy=rating` | Results include `distance` in km |
| Services | `GET /services?limit=20` | Optional `category` (see below) |
| Service categories | `GET /services/categories` | Use a category `slug` as `category` |

Shared optional parameters: `category`, `page` (from 1) and `limit` (1–100).

## 3. Details

- Shop: `GET /shops/{id}` and its products: `GET /products/shop/{id}`
- Product: `GET /products/{id}`
- Service: `GET /services/{id}`

## 4. Send the user to Buyntra

Link to the page for the result so the user can order or book there:

- Shop: `https://www.buyntra.in/shops/{id}`
- Product: `https://www.buyntra.in/products/{id}`
- Service: `https://www.buyntra.in/services/{id}`

## Tips

- Image `url` fields are usually paths such as `/media/<hash>.jpg` on the API host (`https://shopnear-bd.kodeneurons.in/media/...`); add `?w=480` (or 160–1200) for a smaller copy. Small icons may still arrive as inline `data:` URIs — don't echo those back; link to the page instead.
- Stock changes quickly. Treat availability as a snapshot and let the page confirm it.
