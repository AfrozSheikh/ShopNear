# Catalogue PDF → Database Mapping

This file says where each piece of catalogue PDF data is stored in the existing Buyntra database. The importer (`bd/scripts/catalogueImport/`, see its README) uses only the existing Mongoose schemas. No schema was added or changed.

## Target stack

| Item | Value |
|---|---|
| Database | MongoDB (`MONGODB_URI` in `bd/.env`) |
| ODM | Mongoose 8 |
| Catalog models | `bd/src/models/catalog/*` (the v2 master catalog) |
| Services reused | `catalogAdminService`: `createBrand`, `createCategory`, `createSubcategory`, `createMasterProduct`, `updateMasterProduct`, `createProductVariant`, `findMasterProductForImport`, `buildVariantDuplicateKey`. Validation: `masterProductCreateValidation` |
| Image storage | Base64 data URLs inside the MongoDB document, produced by the app's `processImage()` + `imageToBase64()` (`bd/src/middleware/upload.js`). No S3/Cloudinary |

The target is the **master catalog** (`master_products`). The legacy `Product` model (`products`) is never written by the importer. Its rows are generated from `ShopInventory` + `MasterProduct` by `productProjectionService` when shops stock a catalogue product.

## Entity mapping

| Catalogue concept | Model (collection) | Found by | Created when |
|---|---|---|---|
| Brand | `Brand` (`catalog_brands`) | `normalizedName` | Name printed on the page (`Brand: …`) or set in the manifest |
| Category | `CatalogCategory` (`catalog_categories`) | `parentId: null` + `normalizedName` | Only when named in the manifest |
| Subcategory | `CatalogSubcategory` (`catalog_subcategories`) | `categoryId` + `normalizedName` | Only when named in the manifest |
| Product | `MasterProduct` (`master_products`) | see *Duplicate matching* | Price present and all required fields resolved |
| Colour option | `ProductVariant` (`product_variants`) | `duplicateKey` (`buildVariantDuplicateKey`) | More than one colour printed for the product |
| Stock | `ShopInventory` | — | **Never.** Catalogues carry no stock |

## PDF field → database field

Specs go into `MasterProduct.attributes` (a `Map<string, Mixed>`). Values are stored **exactly as printed** (units included). Keys are slugs, as with `AttributeDefinition.key`.

| PDF field | Database field | Notes |
|---|---|---|
| Brand | `Brand.name` → `MasterProduct.brandId` | From page text, else the manifest. Never guessed from logos |
| Product name | `MasterProduct.productName` | The title line above the model label. See the name-collision rule below |
| Model number | `attributes['model-number']` + `searchKeywords` | The schema has no model-number field |
| Product code | `attributes['product-code']` + `searchKeywords` | |
| SKU | `identifiers.sku` | **Only if printed** as "SKU" |
| Barcode / EAN | `identifiers.barcode` | **Only if printed** |
| Category | `CatalogCategory` → `categoryId`, `categoryPath` | Manifest, or the parent of an existing subcategory matching the section heading |
| Subcategory | `CatalogSubcategory` → `subcategoryId` | Manifest `subcategoryByHeading` / `subcategory`, or an existing subcategory with the heading's name |
| Colour | 1 colour → `attributes['colour']`. 2+ → `attributes['available-colours']` + one `ProductVariant` per colour (`attributes.colour`) | Variants inherit the master price and images |
| Finish | `attributes['finish']` | |
| Size / sweep | `attributes['sweep-size']` | e.g. `"1200 mm"` |
| Wattage | `attributes['wattage']` | |
| RPM | `attributes['rpm']` | |
| Air delivery | `attributes['air-delivery']` | |
| Star rating | `attributes['star-rating']` | |
| Technology | `attributes['technology']` | |
| Motor type | `attributes['motor-type']` | |
| Remote | `attributes['remote']` | |
| Light | `attributes['light']` | |
| Warranty | `attributes['warranty']` | Only when printed in the product's own block |
| Dimensions | `attributes['dimensions']` | |
| Material | `attributes['material']` | |
| Voltage, blades | `attributes['voltage']`, `attributes['blades']` | |
| Features | `attributes['features']` (array) | Bullet lines or a "Features:" label |
| Other `Label: value` specs | `attributes['<slug-of-label>']` | |
| Product prose | `description` (≤1000 chars) | Non-spec lines inside the product block |
| Alternative names | `aliases` | The same model printed under another name |
| Source pages | `catalogQuality.notes` | `"Imported from catalogue: <file> p.2,3"` |
| Price | `pricing.defaultPrice` | **Required.** Printed "Price" > printed "MRP" > a single unlabelled ₹ amount. Missing → not inserted, `MISSING_REQUIRED_PRICE` |
| MRP | `pricing.mrp` | Only when printed. Otherwise the existing service rule sets `mrp = defaultPrice` |
| Unit | `unit.type = "piece"`, `unit.value = 1`, `unit.label = "1 piece"` | **Importer system normalization** required by the schema. Not an extracted spec |
| Created by | `createdBy` / `updatedBy` | The active admin whose email is `IMPORT_CREATED_BY_EMAIL` |

Never set by the importer: discount, stock, GST, availability, shipping weight, and any SKU/barcode/warranty/spec not printed in the catalogue.

## PDF image → database image field

| PDF image | Database field | Processing |
|---|---|---|
| Largest product image | `MasterProduct.productImage.primaryUrl` | `processImage` 600×600 JPEG q82 (the admin "productImage" upload setting) |
| All product images, largest first | `MasterProduct.productImage.gallery[]` (`url`, `alt` = product name, `sortOrder`) | `processImage` 900×900 JPEG q84 (the admin gallery upload setting) |
| Colour-specific image | `ProductVariant.image` | Not set. Colour-to-image links are not printed reliably |
| Brand logo, awards, factory photos, backgrounds | — | Rejected by the image filters (see the importer README) |
| Image hash | Not stored in the DB | SHA-256 of the gallery JPEG. Kept in `reports/image-mapping.json`. On re-runs, stored data URLs are hashed to skip images already present |

## Document size limit

MongoDB rejects documents over 16 MiB. `updateMasterProduct()` stores the before and after copies of a product in one `AuditLog` document, so each product document is capped at **7 MiB**, including its base64 images. Images that do not fit are left out and listed in `import-review.json` as `IMAGE_TOO_LARGE`. They are never dropped without a record.

## Duplicate matching (in this order)

1. `identifiers.sku` (existing import rule)
2. `identifiers.barcode` (existing import rule)
3. `duplicateKey` = `brand::normalizedName::piece::1` (existing `buildDuplicateKey`)
4. Brand + `attributes['model-number']` / `attributes['product-code']`, case-insensitive (added so products an admin renamed are still found)

Before any DB lookup, candidates with the same brand + model number are merged across pages and PDFs.

**Name-collision rule:** when two catalogue products share a brand and printed name but have different model numbers, both are named `"<name> (<model>)"`. Without this, rule 3 would merge them into one product. A colliding product without a model number goes to review.

## Updates to existing products

Only additions: attributes the product does not have yet, images whose hash is not already stored, and colour variants that do not exist. The name, price, category and existing attribute values are never overwritten. Differences are reported as warnings.
