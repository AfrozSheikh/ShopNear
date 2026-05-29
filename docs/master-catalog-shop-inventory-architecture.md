# Master Catalog + Shop Inventory Architecture

## Purpose

This document redesigns the current product and inventory model into a production-grade master catalog architecture that:

- removes manual free-text product creation for shop owners
- centralizes catalog governance under admin
- preserves shop-level control for stock and pricing
- scales search, analytics, bulk imports, and future integrations
- fits the current stack in this repository without forcing a risky immediate rewrite

## Current Repo Constraints

The current implementation in this repo has these important characteristics:

- backend stack: Express + Mongoose + MongoDB
- frontend stack: React + React Router + React Query
- `Product` is currently shop-owned and contains both catalog-style data and shop-specific pricing
- `Inventory` is a separate collection keyed by `(shop, product)`
- customer search and public product browsing read from `Product` plus `Inventory`
- orders snapshot line-item `name`, `price`, `unit`, and `totalPrice`, but still reference `Product`
- admin APIs exist, but there is no catalog domain yet

This matters because a direct hard cut from shop-owned `Product` to only `MasterProduct + ShopInventory` would break:

- product detail pages
- order item references
- search aggregation pipelines
- current shop-owner product/inventory routes

The safe approach is:

1. introduce canonical catalog collections
2. introduce canonical `ShopInventory`
3. keep a compatibility read model during migration so existing product/search/order flows keep working

## Recommended Architecture

Use a two-layer architecture:

### 1. Canonical Write Models

These become the source of truth:

- `CatalogCategory`
- `CatalogSubcategory`
- `Brand`
- `MasterProduct`
- `ShopInventory`
- `InventoryMovement`
- `CatalogImportJob`

### 2. Compatibility Read Model

Keep the current public product contract stable by exposing a shop-facing product projection:

- `ShopProductView` logical view
- backed by `MasterProduct + ShopInventory + Shop`
- optional materialized collection name: `ProductProjection`

During migration, the existing `/products`, `/search`, and order flows can read from this projection while admin and shop-owner writes move to the new model.

## Domain Model

### CatalogCategory

Collection: `catalog_categories`

```js
{
  _id: ObjectId,
  name: String,
  slug: String,
  image: {
    url: String,
    alt: String
  },
  description: String,
  sortOrder: Number,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date,
  createdBy: ObjectId,
  updatedBy: ObjectId
}
```

Indexes:

- unique: `{ slug: 1 }`
- unique case-insensitive normalized name
- filter/sort: `{ isActive: 1, sortOrder: 1, name: 1 }`

### CatalogSubcategory

Collection: `catalog_subcategories`

```js
{
  _id: ObjectId,
  categoryId: ObjectId,
  name: String,
  slug: String,
  image: {
    url: String,
    alt: String
  },
  sortOrder: Number,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date,
  createdBy: ObjectId,
  updatedBy: ObjectId
}
```

Indexes:

- unique within category: `{ categoryId: 1, slug: 1 }`
- filter/sort: `{ categoryId: 1, isActive: 1, sortOrder: 1, name: 1 }`

### Brand

Collection: `catalog_brands`

```js
{
  _id: ObjectId,
  name: String,
  slug: String,
  logo: {
    url: String,
    alt: String
  },
  description: String,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date,
  createdBy: ObjectId,
  updatedBy: ObjectId
}
```

Indexes:

- unique: `{ slug: 1 }`
- unique normalized name
- filter: `{ isActive: 1, name: 1 }`

### MasterProduct

Collection: `master_products`

```js
{
  _id: ObjectId,
  productName: String,
  normalizedName: String,
  slug: String,
  categoryId: ObjectId,
  subcategoryId: ObjectId,
  brandId: ObjectId,
  productImage: {
    primaryUrl: String,
    gallery: [{ url: String, alt: String, sortOrder: Number }]
  },
  description: String,
  unit: {
    type: String,     // ml, g, kg, ltr, pcs, pack, bottle
    value: Number,    // 500
    label: String     // "500 ml"
  },
  pricing: {
    defaultPrice: Number,
    currency: String,
    taxInclusive: Boolean,
    mrp: Number
  },
  identifiers: {
    barcode: String,
    sku: String
  },
  tags: [String],
  searchKeywords: [String],
  aliases: [String],
  duplicateKey: String,
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date,
  createdBy: ObjectId,
  updatedBy: ObjectId
}
```

Indexes:

- unique: `{ slug: 1 }`
- unique sparse: `{ "identifiers.sku": 1 }`
- unique sparse: `{ "identifiers.barcode": 1 }`
- duplicate prevention: `{ duplicateKey: 1 }`
- lookup/filter: `{ categoryId: 1, subcategoryId: 1, brandId: 1, isActive: 1 }`
- autocomplete: `{ normalizedName: 1 }`
- text: `{ productName: "text", aliases: "text", tags: "text", searchKeywords: "text" }`

Notes:

- `duplicateKey` should be generated from normalized brand + normalized product name + unit type + unit value
- keep `unit` as an object; it is clearer than the current `unit + quantity` split
- do not store large base64 blobs in this document in the long term; use file/object storage URLs

### ShopInventory

Collection: `shop_inventories`

```js
{
  _id: ObjectId,
  shopId: ObjectId,
  masterProductId: ObjectId,
  pricing: {
    mode: String,             // "default" or "custom"
    useDefaultPrice: Boolean, // compatibility field
    customPrice: Number,
    discountPrice: Number,
    effectivePrice: Number,
    lastPriceSyncAt: Date
  },
  stock: {
    stockQuantity: Number,
    reservedQuantity: Number,
    availableQuantity: Number,
    minimumStockAlert: Number,
    reorderPoint: Number,
    maxStockLevel: Number
  },
  availabilityStatus: String, // available, unavailable, discontinued
  isActive: Boolean,
  merchandising: {
    featuredRank: Number,
    shelfLabel: String
  },
  operational: {
    locationInShop: String,
    batchNumber: String,
    expiryDate: Date
  },
  createdAt: Date,
  updatedAt: Date,
  createdBy: ObjectId,
  updatedBy: ObjectId
}
```

Indexes:

- unique: `{ shopId: 1, masterProductId: 1 }`
- filter: `{ shopId: 1, isActive: 1, availabilityStatus: 1 }`
- low-stock queries: `{ shopId: 1, "stock.availableQuantity": 1, "stock.minimumStockAlert": 1 }`
- catalog browse: `{ shopId: 1, masterProductId: 1 }`

Pricing rule:

- if `pricing.mode === "custom"` and `customPrice != null`, use `customPrice`
- otherwise use `MasterProduct.pricing.defaultPrice`
- `effectivePrice` can be denormalized for faster reads, but canonical fallback must still exist

### InventoryMovement

Collection: `inventory_movements`

```js
{
  _id: ObjectId,
  shopInventoryId: ObjectId,
  shopId: ObjectId,
  masterProductId: ObjectId,
  type: String,       // set, add, remove, reserve, release, sale, return, correction
  quantityDelta: Number,
  beforeQuantity: Number,
  afterQuantity: Number,
  reason: String,
  orderId: ObjectId,
  source: String,     // dashboard, order, import, api
  createdAt: Date,
  createdBy: ObjectId
}
```

This is strongly recommended even if the current code updates stock in place. It gives you auditability, analytics, stock tracing, and supplier/POS compatibility later.

### CatalogImportJob

Collection: `catalog_import_jobs`

```js
{
  _id: ObjectId,
  fileName: String,
  status: String, // queued, processing, completed, failed, partially_completed
  summary: {
    totalRows: Number,
    createdCount: Number,
    updatedCount: Number,
    skippedCount: Number,
    failedCount: Number
  },
  errors: [{
    rowNumber: Number,
    field: String,
    message: String
  }],
  startedAt: Date,
  completedAt: Date,
  createdAt: Date,
  createdBy: ObjectId
}
```

## Entity Relationships

```text
CatalogCategory 1 --- N CatalogSubcategory
CatalogCategory 1 --- N MasterProduct
CatalogSubcategory 1 --- N MasterProduct
Brand            1 --- N MasterProduct
MasterProduct    1 --- N ShopInventory
Shop             1 --- N ShopInventory
ShopInventory    1 --- N InventoryMovement
OrderItem snapshots MasterProduct + ShopInventory pricing at checkout time
```

## Read Model Strategy

To avoid breaking the current system, expose a product projection with the same shape that existing UI and search expect:

```js
{
  _id: ObjectId,                 // projection id or legacy product id
  shop: ObjectId,
  masterProductId: ObjectId,
  inventoryId: ObjectId,
  name: String,
  description: String,
  category: String,
  subCategory: String,
  brand: String,
  price: Number,                 // effective price
  mrp: Number,                   // default or catalog mrp
  unit: String,                  // ml, kg, pcs
  quantity: Number,              // packaging quantity from master product
  images: Array,
  sku: String,
  barcode: String,
  isActive: Boolean,
  isInStock: Boolean,
  availableQuantity: Number,
  lowStockThreshold: Number
}
```

This can be implemented as either:

- a Mongo aggregation view
- a materialized projection updated by service code
- an adapter in service/query layer

For this codebase, the safest path is an adapter or materialized projection because:

- current search services already aggregate `Product + Inventory + Shop`
- current order items still reference `Product`
- current product detail routes expect one product id

## API Design

Use versioned APIs for the new system instead of mutating existing product routes immediately.

### Admin Catalog APIs

Base: `/api/v2/admin/catalog`

Categories:

- `GET /categories`
- `POST /categories`
- `GET /categories/:categoryId`
- `PATCH /categories/:categoryId`
- `DELETE /categories/:categoryId`
- `PATCH /categories/:categoryId/status`

Subcategories:

- `GET /subcategories`
- `POST /subcategories`
- `GET /subcategories/:subcategoryId`
- `PATCH /subcategories/:subcategoryId`
- `DELETE /subcategories/:subcategoryId`
- `PATCH /subcategories/:subcategoryId/status`

Brands:

- `GET /brands`
- `POST /brands`
- `GET /brands/:brandId`
- `PATCH /brands/:brandId`
- `DELETE /brands/:brandId`
- `PATCH /brands/:brandId/status`

Master products:

- `GET /products`
- `POST /products`
- `GET /products/:productId`
- `PATCH /products/:productId`
- `DELETE /products/:productId`
- `PATCH /products/:productId/status`
- `POST /products/import`
- `GET /products/import/:jobId`

Recommended query params:

- `search`
- `categoryId`
- `subcategoryId`
- `brandId`
- `isActive`
- `page`
- `limit`
- `sortBy`
- `sortOrder`

### Shop Catalog Selection APIs

Base: `/api/v2/shops/:shopId/catalog`

- `GET /categories`
- `GET /subcategories?categoryId=...`
- `GET /brands?subcategoryId=...`
- `GET /products/search?categoryId=...&subcategoryId=...&q=...`
- `GET /products/:masterProductId`

These endpoints are for dropdowns, autocomplete, and product preview before adding inventory.

### Shop Inventory APIs

Base: `/api/v2/shops/:shopId/inventory`

- `GET /`
- `POST /`
- `GET /:inventoryId`
- `PATCH /:inventoryId`
- `PATCH /:inventoryId/stock`
- `PATCH /:inventoryId/pricing`
- `PATCH /:inventoryId/status`
- `GET /alerts/low-stock`
- `POST /bulk`

Create inventory request:

```json
{
  "masterProductId": "6638...",
  "useDefaultPrice": true,
  "customPrice": null,
  "discountPrice": 38,
  "stockQuantity": 48,
  "availabilityStatus": "available",
  "minimumStockAlert": 5
}
```

Update pricing request:

```json
{
  "useDefaultPrice": false,
  "customPrice": 42,
  "discountPrice": 40
}
```

### Public Product APIs

Keep current `/products` and `/search` contract stable during migration.

Internally these should read from:

- `ShopInventory`
- `MasterProduct`
- `Shop`
- optionally `ProductProjection`

Do not let shop owners call old create-product routes once the new flow is enabled.

## Backend Model Suggestions

### Recommended Mongoose Models

- `src/models/catalog/CatalogCategory.js`
- `src/models/catalog/CatalogSubcategory.js`
- `src/models/catalog/Brand.js`
- `src/models/catalog/MasterProduct.js`
- `src/models/inventory/ShopInventory.js`
- `src/models/inventory/InventoryMovement.js`
- `src/models/catalog/CatalogImportJob.js`

### Recommended Services

- `src/services/catalog/categoryService.js`
- `src/services/catalog/subcategoryService.js`
- `src/services/catalog/brandService.js`
- `src/services/catalog/masterProductService.js`
- `src/services/catalog/importService.js`
- `src/services/inventory/shopInventoryService.js`
- `src/services/inventory/inventoryMovementService.js`
- `src/services/search/catalogSearchService.js`
- `src/services/projections/productProjectionService.js`

### Recommended Controllers

- `src/controllers/admin/catalog/*.js`
- `src/controllers/shop/catalog/*.js`
- `src/controllers/shop/inventory/*.js`

### Recommended Routes

- `src/routes/v2/adminCatalogRoutes.js`
- `src/routes/v2/shopCatalogRoutes.js`
- `src/routes/v2/shopInventoryRoutes.js`

## Frontend Structure

### Admin Pages

- `frontend/src/pages/admin/catalog/CategoriesPage.jsx`
- `frontend/src/pages/admin/catalog/SubcategoriesPage.jsx`
- `frontend/src/pages/admin/catalog/BrandsPage.jsx`
- `frontend/src/pages/admin/catalog/MasterProductsPage.jsx`
- `frontend/src/pages/admin/catalog/ImportProductsPage.jsx`

### Shop Owner Pages

- `frontend/src/pages/inventory/AddInventoryItem.jsx`
- `frontend/src/pages/inventory/EditInventoryItem.jsx`
- `frontend/src/pages/inventory/InventoryList.jsx`
- `frontend/src/pages/inventory/BulkUpdateInventory.jsx`

### Shared Components

- `frontend/src/components/catalog/CategorySelect.jsx`
- `frontend/src/components/catalog/SubcategorySelect.jsx`
- `frontend/src/components/catalog/ProductAutocomplete.jsx`
- `frontend/src/components/catalog/ProductPreviewCard.jsx`
- `frontend/src/components/inventory/PricingModeToggle.jsx`
- `frontend/src/components/inventory/InventoryForm.jsx`

### API Clients

- `frontend/src/api/adminCatalog.js`
- `frontend/src/api/shopCatalog.js`
- `frontend/src/api/shopInventory.js`

## Recommended Shop Owner UX Flow

### Add Inventory

1. Select category
2. Select subcategory
3. Search product with autocomplete
4. Preview selected product
5. Choose pricing mode
6. Enter stock and availability values
7. Save inventory

### Suggested Mobile-Friendly Layout

- sticky step header
- searchable bottom-sheet autocomplete on mobile
- large tap targets for category/subcategory
- product preview card with image, unit, brand, default price
- clear pricing mode radio:
  - `Use default price`
  - `Set custom price`

### Form Behavior

- disable manual text input for product identity fields
- reset subcategory when category changes
- reset product when subcategory changes
- show admin default price before pricing selection
- if custom price is cleared, revert to default mode automatically

## Search and Performance Design

### Search Strategy

Use admin catalog as the primary source for product discovery and `ShopInventory` for availability.

Recommended searchable fields on `MasterProduct`:

- `productName`
- `normalizedName`
- `aliases`
- `tags`
- `searchKeywords`
- `identifiers.barcode`
- `identifiers.sku`

Recommended query pattern for shop-owner product selection:

1. filter active category/subcategory
2. prefix match on normalized name
3. text search fallback
4. paginate or limit to top N

Recommended query pattern for customer search:

1. match approved shops in radius
2. join active `ShopInventory`
3. join active `MasterProduct`
4. compute effective price
5. sort by relevance or distance

### Index Recommendations

`master_products`

- `{ normalizedName: 1 }`
- `{ categoryId: 1, subcategoryId: 1, brandId: 1, isActive: 1 }`
- `{ duplicateKey: 1 }` unique
- text index on search fields

`shop_inventories`

- `{ shopId: 1, masterProductId: 1 }` unique
- `{ shopId: 1, availabilityStatus: 1, isActive: 1 }`
- `{ shopId: 1, "stock.availableQuantity": 1 }`

### Pagination

- use page/limit initially for admin panels
- use cursor pagination later for very large catalogs and autocomplete logs

### Caching

Cache these aggressively:

- categories
- subcategories by category
- brands
- top autocomplete suggestions

### Projection Strategy

For high-traffic customer reads, consider a materialized `ProductProjection` collection shaped for the exact public response. Update it when:

- master product changes
- shop inventory changes
- shop approval/status changes

## Pricing Rules

Canonical rule:

```text
effectivePrice =
  customPrice, if pricing.mode = custom and customPrice is not null
  otherwise masterProduct.pricing.defaultPrice
```

Additional rules:

- `discountPrice` must be less than or equal to `effectivePrice`
- if admin default price changes, all shop inventories in default mode inherit it
- inventories in custom mode remain unchanged
- if a shop switches from custom to default, `effectivePrice` is recomputed from admin default

## Important Validations

### Category

- unique normalized name
- slug uniqueness
- no delete if active subcategories/products exist, unless using soft delete

### Subcategory

- unique within category
- parent category must exist and be active

### Brand

- unique normalized name

### Master Product

- category and subcategory must be compatible
- brand must exist and be active
- unit type must be from controlled enum
- unit value must be positive
- default price must be non-negative
- `duplicateKey` must be unique                     
- barcode unique if present
- SKU unique if present

### Shop Inventory

- one `(shopId, masterProductId)` only
- `customPrice` required when `useDefaultPrice` is false
- `customPrice` cannot be negative
- `discountPrice` cannot exceed effective price
- stock values cannot be negative
- reserved quantity cannot exceed stock quantity
- availability cannot be `available` when item is inactive

## Edge Cases

- admin deactivates a category with active products
- admin deactivates a master product already used in shops
- shop inventory exists for a product whose default price changed
- shop changes from custom price back to default price
- duplicate barcodes across imported files
- same product name with different sizes, units, or brands
- cart contains a product that is later deactivated
- order accepted after price changed in inventory
- shop has stock but marks item unavailable
- expiry-based products that remain in stock but should no longer be sellable
- admin reassigns subcategory to a different category

Recommended behavior:

- use soft deactivation, not hard delete, for catalog entities that are already referenced
- orders must always preserve checkout-time price snapshots
- carts should revalidate inventory availability and effective price at checkout

## Migration Plan for This Repo

### Phase 1: Introduce New Collections

Add the new models and admin CRUD without changing existing product read APIs.

### Phase 2: Introduce Shop Inventory V2

Add new shop-owner endpoints and UI for:

- category select
- subcategory select
- product autocomplete
- inventory add/update

Do not allow free-text product creation in the new UI.

### Phase 3: Build Product Projection

Map:

- `MasterProduct` catalog fields
- `ShopInventory` price/stock fields
- `Shop` visibility fields

into a read model that matches the current `Product` API contract.

### Phase 4: Switch Public Reads

Update:

- `productService`
- `searchService`
- product listing APIs
- product detail APIs

to read from the new projection or new joins.

### Phase 5: Deprecate Old Shop Product Writes

Retire:

- `POST /products/shop/:shopId`
- `PATCH /products/:id` for shop-owned catalog fields
- bulk free-text product uploads for shop owners

Keep inventory-only mutations.

### Phase 6: Order Compatibility

When moving checkout to the new model:

- snapshot `masterProductId`
- snapshot `shopInventoryId`
- snapshot effective price
- keep human-readable name, unit, and total price in order items

If you need zero-risk backward compatibility, keep the existing `items.product` field until all consumer code is migrated.

## Mapping From Current Model

Current `Product` field -> New source of truth

- `shop` -> `ShopInventory.shopId`
- `name` -> `MasterProduct.productName`
- `description` -> `MasterProduct.description`
- `category` -> `CatalogCategory.slug` or display name
- `subCategory` -> `CatalogSubcategory.slug` or display name
- `brand` -> `Brand.name`
- `price` -> `ShopInventory.pricing.effectivePrice`
- `mrp` -> `MasterProduct.pricing.mrp` or default price
- `unit` -> `MasterProduct.unit.type`
- `quantity` -> `MasterProduct.unit.value`
- `images` -> `MasterProduct.productImage`
- `sku` -> `MasterProduct.identifiers.sku`
- `barcode` -> `MasterProduct.identifiers.barcode`
- `isActive` -> `MasterProduct.isActive && ShopInventory.isActive`

Current `Inventory` field -> New source of truth

- `quantity` -> `ShopInventory.stock.stockQuantity`
- `reservedQuantity` -> `ShopInventory.stock.reservedQuantity`
- `availableQuantity` -> `ShopInventory.stock.availableQuantity`
- `lowStockThreshold` -> `ShopInventory.stock.minimumStockAlert`
- `reorderPoint` -> `ShopInventory.stock.reorderPoint`
- `locationInShop` -> `ShopInventory.operational.locationInShop`
- `batchNumber` -> `ShopInventory.operational.batchNumber`
- `expiryDate` -> `ShopInventory.operational.expiryDate`

## Recommended Folder Structure

```text
bd/
  src/
    controllers/
      admin/
        catalog/
          categoryController.js
          subcategoryController.js
          brandController.js
          masterProductController.js
          importController.js
      shop/
        catalog/
          catalogBrowseController.js
        inventory/
          shopInventoryController.js
    models/
      catalog/
        CatalogCategory.js
        CatalogSubcategory.js
        Brand.js
        MasterProduct.js
        CatalogImportJob.js
      inventory/
        ShopInventory.js
        InventoryMovement.js
    routes/
      v2/
        adminCatalogRoutes.js
        shopCatalogRoutes.js
        shopInventoryRoutes.js
    services/
      catalog/
      inventory/
      projections/
      search/
frontend/
  src/
    api/
      adminCatalog.js
      shopCatalog.js
      shopInventory.js
    pages/
      admin/
        catalog/
      inventory/
    components/
      catalog/
      inventory/
```

## Best Practices

- use soft delete for referenced catalog records
- keep identifiers normalized and indexed
- store only asset URLs in product documents
- use audit logs for all admin catalog mutations
- snapshot price and naming data into orders
- maintain inventory movement history instead of only current quantity
- separate canonical write models from public read models
- add feature flags for the new shop-owner inventory flow
- keep old routes read-only until migration is complete

## Future-Proof Recommendations

This design supports:

- barcode scanning
- recommendation engines
- trending products
- demand forecasting
- supplier feeds
- POS sync
- multi-shop benchmarking
- AI-based product suggestions

Recommended optional future collections:

- `supplier_products`
- `catalog_price_history`
- `shop_price_history`
- `search_analytics`
- `catalog_aliases`
- `barcode_mappings`

## Final Recommendation

For this repo, the best production-safe direction is:

- make `MasterProduct + ShopInventory` the new source of truth
- keep the current product/search/order experience stable through a compatibility projection
- migrate shop-owner write flows first
- migrate public reads second
- retire manual shop product creation only after the new selection flow is live

That gives you the architecture you want without destabilizing the current system.
