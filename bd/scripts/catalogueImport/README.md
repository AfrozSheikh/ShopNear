# Catalogue PDF importer

Reads brand catalogue PDFs from `./catalogues/`, extracts products and their product images, and imports them into the master catalog (`MasterProduct`, `ProductVariant`, `Brand`, `CatalogCategory`, `CatalogSubcategory`). It never writes to the legacy `Product` model. Field mapping: [DATABASE_MAPPING.md](../../../DATABASE_MAPPING.md).

## Commands (run from `bd/`)

```bash
# 1. Inventory: file sizes, page counts, text/image presence. No DB connection.
npm run import:catalogues -- --inspect-only

# 2. Dry run against the configured DB. Reads only; writes are blocked at the driver level.
npm run import:catalogues -- --dry-run

# 3. Import
npm run import:catalogues -- --confirm-production
```

Useful options:

| Option | Purpose |
|---|---|
| `--file <name.pdf>` | Process one catalogue only |
| `--max-pages <n>` | Sample the first n pages of each PDF (dry run only) |
| `--batch-size <n>` | Pages per batch (default 20) |
| `--offline` | Dry run without MongoDB (extraction only; nothing is matched against the DB) |
| `--debug-page <file.pdf>:<page>` | Print the reconstructed text lines and image boxes of one page. Use it to see why a page did or did not yield products |
| `--dir`, `--report-dir` | Override input and output folders |

## Configuration

Set in `bd/.env`. Values are read from there only and never printed.

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | Target database. An environment variable of the same name overrides `.env`, which is how you point the importer at a local copy |
| `IMPORT_CREATED_BY_EMAIL` | Email of an existing, active `admin` user, used as `createdBy`/`updatedBy` and in audit logs. The importer stops before extraction if no such user exists, and it never creates users |

The importer opens its own connection and does not use `src/config/database.js`, because that module prints the URI and runs a Shop migration on connect. It turns off `autoIndex`/`autoCreate`, logs only the database name and whether it is local or remote, and closes the connection on exit.

## Catalogue manifest (optional)

Catalogues often show the brand only as a logo and never print the category. So the brand and category are never guessed. They come from, in order:

1. text printed on the page (`Brand: …`)
2. `catalogues/catalogue-manifest.json`, written by the operator
3. an **existing** subcategory whose name equals the section heading printed above the product (e.g. "Ceiling Fans")

Only the manifest can cause new brands, categories or subcategories to be created. See `catalogues/catalogue-manifest.example.json`:

- `brand`, `category`, `subcategory`: per file, or under `defaults`
- `subcategoryByHeading`: maps printed section headings to subcategory names
- `skipPages`: pages to ignore entirely (cover, company history, adverts)

## How extraction works

- **One PDF at a time, pages in batches.** Each page's text and pixels are discarded after the page. Only compact product candidates stay in memory, and image files go to `reports/catalogue-images/`.
- **Product detection.** A product is recognised only where the catalogue prints a model/code label (`Model No: …`, `Code: …`) or a spec table whose header row lists model codes. Pages without these, such as company intro, awards, BEE explainers and adverts, produce no products. They are listed in the report under `pdfs[].pages.withoutProducts` for checking.
- **Name.** The nearest title line above the model label.
- **Specs.** Label/value lines in the product's text block, kept exactly as printed (`"1200 mm"`, `"28 W"`). Unknown labels are only accepted in explicit `Label: value` form. Spec-table rows are applied to the model named in their column.
- **Colours.** More than one printed colour gives one `ProductVariant` per colour. Variants inherit the master price and have no image of their own.
- **Images.** Every image drawn on a product page is located on the page and then filtered. Rejected: full-page backgrounds and scans (≥60% of the page), icons (<60 pt or <120 px), banners and logo strips (aspect ratio >3.5:1), blank or single-colour boxes, and any image repeated on ≥3 pages of the same PDF (logos, decorations). An image on a page with no product is rejected too. A surviving image goes to the nearest product text block. If two products are about equally close (within 25 pt), it is not attached and goes to review as `IMAGE_MAPPING_UNCERTAIN`.
- **Image storage.** The app's own `processImage()` settings: main image 600 px JPEG q82, gallery images 900 px JPEG q84. Both are stored as base64 data URLs via `imageToBase64()`. Each image is SHA-256 hashed, and on re-runs images already stored on the product (same hash) are not added again.

## Rules the importer applies (not taken from the catalogue)

| Rule | Why |
|---|---|
| `unit = piece`, `unitValue = 1` | `MasterProduct.unit` is required. This is a system normalization for physical catalogue items, not an extracted spec |
| Only an **explicit MRP** printed → `defaultPrice = MRP` | `pricing.defaultPrice` is required. Price order: printed "Price" > printed "MRP" > a single unlabelled ₹ amount in the product block. Anything else → review |
| Two products share a printed name but have different model numbers → name becomes `"<name> (<model>)"` | The existing duplicate key is `brand::name::unit`, so they would otherwise collapse into one product |
| Existing products are only **added to** | Missing attributes and new images are added. Name, price and existing attribute values are never overwritten, and differences are listed under `warnings` |

## Duplicate handling

Within a run, candidates with the same brand + model number (or brand + name when no model is printed) are merged across pages and PDFs. Conflicting spec values → `CONFLICTING_SPECIFICATIONS`.

Against the database, the existing `findMasterProductForImport` rules run first (SKU → barcode → duplicate key `brand::name::piece::1`). After that comes brand + printed model number, so a product an admin renamed is still recognised. If a match has a different model number → `EXISTING_PRODUCT_CONFLICT`.

## Statuses and review reasons

`READY_FOR_IMPORT` (dry run) · `IMPORTED` · `SKIPPED_DUPLICATE` (already in DB, nothing new) · `REVIEW_REQUIRED` · `ERROR`

| Reason | Meaning |
|---|---|
| `MISSING_REQUIRED_PRICE` | No price/MRP printed. The product is not inserted |
| `PRICE_AMBIGUOUS` | Several different prices, or MRP below price |
| `MISSING_CATEGORY` | No category/subcategory from the manifest or an existing subcategory, or it is inactive |
| `MISSING_BRAND` | No brand printed and none in the manifest, or the brand is inactive |
| `REQUIRED_FIELD_MISSING` | No product name, or a same-name collision without a model number |
| `CONFLICTING_SPECIFICATIONS` | Pages disagree on a value |
| `EXISTING_PRODUCT_CONFLICT` | A DB match has a different model number |
| `VALIDATION_FAILED` | Rejected by the app's `masterProductCreateValidation` rules |
| `IMAGE_TOO_LARGE` | Not every image fits the size budget. The product imports with the images that fit and the rest are listed |
| `IMAGE_MAPPING_UNCERTAIN` | Image not attached, owner unclear |

`import-review.json` holds everything extracted for each held product (attributes, all prices found, source pages, image files), so it can be completed by hand.

## Document size

MongoDB rejects documents over 16 MiB, and base64 adds about 33%. `updateMasterProduct()` writes an audit log entry containing **both** the before and after copies of the product, so each product is capped at **7 MiB** (estimated with `BSON.calculateObjectSize` before writing). Images are added largest first until the budget is reached. After each write the stored size is checked with `$bsonSize` where the server supports it.

## Reports (`bd/reports/`, overwritten each run)

| File | Content |
|---|---|
| `product-import-report.json` | Run info, PDF inventory, per-page stats, summary counts, one row per product |
| `product-import-report.csv` | The product rows as CSV |
| `image-mapping.json` | Every image found: `sourcePdf`, `pageNumber`, `productName`, `modelNumber`, `imagePath`, `imageHash`, status, rejection reason, page position |
| `import-review.json` | Products and images needing a human decision |
| `import-errors.log` | PDFs that could not be read, planning/write errors |
| `catalogue-images/` | Extracted images (`<hash>.jpg` gallery, `<hash>.primary.jpg` main) |

## Testing without touching real data

```bash
node scripts/catalogueImport/fixtures/makeSamplePdf.js /tmp/cat        # synthetic catalogues
MONGODB_URI=mongodb://127.0.0.1:27017/import_test \
IMPORT_CREATED_BY_EMAIL=<local admin> \
npm run import:catalogues -- --dry-run --dir /tmp/cat --report-dir /tmp/reports
npm test -- scripts/catalogueImport
```

## Limits

- Scanned (image-only) PDFs are reported as not processable. OCR is not included.
- Detection depends on printed model/code labels. Catalogues that show a model only inside artwork need `--debug-page` inspection and, possibly, a new label pattern in `specParser.js`.
