(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/frontend/src/api/shops.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "shopsApi",
    ()=>shopsApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const shopsApi = {
    // Create shop
    createShop: async (formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/shops', formData);
        return response.data;
    },
    // Get my shops
    getMyShops: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/shops/owner/me', {
            params
        });
        return response.data;
    },
    // Get shop by ID
    getShopById: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/shops/${id}`);
        return response.data;
    },
    // Update shop
    updateShop: async (id, formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/shops/${id}`, formData);
        return response.data;
    },
    // Delete shop
    deleteShop: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].delete(`/shops/${id}`);
        return response.data;
    },
    // Search nearby shops
    searchNearbyShops: async (params)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/shops/search', {
            params
        });
        return response.data;
    },
    // Get shop statistics
    getShopStatistics: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/shops/${id}/statistics`);
        return response.data;
    },
    getShopPendingSummary: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/shops/${id}/pending-summary`);
        return response.data;
    },
    // Verify shop (admin)
    verifyShop: async (id, data)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/shops/${id}/verify`, data);
        return response.data;
    },
    // Get pending shops (admin)
    getPendingShops: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/shops/admin/pending', {
            params
        });
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/services.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "servicesApi",
    ()=>servicesApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const servicesApi = {
    // Get all services for the logged-in owner (standalone + shop-linked)
    getMyServices: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/services/owner/me', {
            params
        });
        return response.data;
    },
    // Create a standalone service (no shop required)
    createStandaloneService: async (formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/services', formData);
        return response.data;
    },
    // Get services for a shop (public)
    getShopServices: async (shopId, params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/services/shop/${shopId}`, {
            params
        });
        return response.data;
    },
    // Get a single service (public)
    getService: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/services/${id}`);
        return response.data;
    },
    // Get available time slots for a service on a date
    getAvailableSlots: async (shopId, serviceId, date)=>{
        const url = shopId ? `/services/shop/${shopId}/available-slots/${serviceId}` : `/services/available-slots/${serviceId}`;
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(url, {
            params: {
                date
            }
        });
        return response.data;
    },
    // Create a service linked to a shop (legacy — kept for backward compat)
    createService: async (shopId, formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`/services/shop/${shopId}`, formData);
        return response.data;
    },
    // Update a service
    updateService: async (id, formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/services/${id}`, formData);
        return response.data;
    },
    // Delete a service
    deleteService: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].delete(`/services/${id}`);
        return response.data;
    },
    // Browse all services (public)
    getAllServices: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/services', {
            params
        });
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/products.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "productsApi",
    ()=>productsApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const productsApi = {
    // Create product
    createProduct: async (shopId, formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`/products/shop/${shopId}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    // Get shop products
    getShopProducts: async (shopId, params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/products/shop/${shopId}`, {
            params
        });
        return response.data;
    },
    // Get product by ID
    getProductById: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/products/${id}`);
        return response.data;
    },
    // Update product
    updateProduct: async (id, formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/products/${id}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    // Delete product
    deleteProduct: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].delete(`/products/${id}`);
        return response.data;
    },
    // Bulk upsert products
    bulkUpsertProducts: async (shopId, products)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`/products/shop/${shopId}/bulk`, {
            products
        });
        return response.data;
    },
    // Search products
    searchProducts: async (params)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/products/search', {
            params
        });
        return response.data;
    },
    // Browse all products (no location required)
    getAllProducts: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/products', {
            params
        });
        return response.data;
    },
    // Get trending items — area-wise + platform-wide in one call
    getTrending: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/trending', {
            params
        });
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/publicCatalog.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "publicCatalogApi",
    ()=>publicCatalogApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/frontend/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const getApiBaseUrl = ()=>{
    const rawUrl = ("TURBOPACK compile-time value", "/api/v1") || __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env.VITE_API_URL || "https://shopnear-bd.kodeneurons.in/api/v1" || 'http://localhost:3000/api/v1';
    if (("TURBOPACK compile-time value", "object") !== 'undefined' && rawUrl.startsWith('/')) {
        return `${window.location.origin}${rawUrl}`;
    }
    return rawUrl;
};
const apiBaseUrl = getApiBaseUrl();
const v2BaseUrl = /\/api\/v1\/?$/.test(apiBaseUrl) ? apiBaseUrl.replace(/\/api\/v1\/?$/, '/api/v2') : `${apiBaseUrl.replace(/\/$/, '')}/api/v2`;
const publicCatalogApi = {
    getCategories: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/catalog/categories`, {
            params
        });
        return response.data;
    },
    getSubcategories: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/catalog/subcategories`, {
            params
        });
        return response.data;
    },
    getProducts: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/catalog/products`, {
            params
        });
        return response.data;
    },
    getProductById: async (productId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/catalog/products/${productId}`);
        return response.data;
    },
    getProductTypes: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/catalog/product-types`, {
            params
        });
        return response.data;
    },
    getAttributes: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/catalog/attributes`, {
            params
        });
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/shopInventoryV2.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "shopInventoryV2Api",
    ()=>shopInventoryV2Api
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/frontend/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const getApiBaseUrl = ()=>{
    const rawUrl = ("TURBOPACK compile-time value", "/api/v1") || __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env.VITE_API_URL || "https://shopnear-bd.kodeneurons.in/api/v1" || 'http://localhost:3000/api/v1';
    if (("TURBOPACK compile-time value", "object") !== 'undefined' && rawUrl.startsWith('/')) {
        return `${window.location.origin}${rawUrl}`;
    }
    return rawUrl;
};
const apiBaseUrl = getApiBaseUrl();
const v2BaseUrl = /\/api\/v1\/?$/.test(apiBaseUrl) ? apiBaseUrl.replace(/\/api\/v1\/?$/, '/api/v2') : `${apiBaseUrl.replace(/\/$/, '')}/api/v2`;
const MAX_INVENTORY_LIST_LIMIT = 100;
const normalizeListParams = (params = {})=>{
    if (!params.limit || Number(params.limit) <= MAX_INVENTORY_LIST_LIMIT) {
        return params;
    }
    return {
        ...params,
        limit: MAX_INVENTORY_LIST_LIMIT
    };
};
const shopInventoryV2Api = {
    getInventory: async (shopId, params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/shops/${shopId}/inventory`, {
            params: normalizeListParams(params)
        });
        return response.data;
    },
    createInventoryItem: async (shopId, payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`${v2BaseUrl}/shops/${shopId}/inventory`, payload);
        return response.data;
    },
    getInventoryItemById: async (shopId, inventoryId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/shops/${shopId}/inventory/${inventoryId}`);
        return response.data;
    },
    updateInventoryItem: async (shopId, inventoryId, payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/shops/${shopId}/inventory/${inventoryId}`, payload);
        return response.data;
    },
    updateInventoryStock: async (shopId, inventoryId, payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/shops/${shopId}/inventory/${inventoryId}/stock`, payload);
        return response.data;
    },
    updateInventoryPricing: async (shopId, inventoryId, payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/shops/${shopId}/inventory/${inventoryId}/pricing`, payload);
        return response.data;
    },
    updateInventoryStatus: async (shopId, inventoryId, payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/shops/${shopId}/inventory/${inventoryId}/status`, payload);
        return response.data;
    },
    getLowStockAlerts: async (shopId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/shops/${shopId}/inventory/alerts/low-stock`);
        return response.data;
    },
    bulkUpsertInventory: async (shopId, items)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`${v2BaseUrl}/shops/${shopId}/inventory/bulk`, {
            items
        });
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/shopCatalog.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "shopCatalogApi",
    ()=>shopCatalogApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/frontend/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const getApiBaseUrl = ()=>{
    const rawUrl = ("TURBOPACK compile-time value", "/api/v1") || __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env.VITE_API_URL || "https://shopnear-bd.kodeneurons.in/api/v1" || 'http://localhost:3000/api/v1';
    if (("TURBOPACK compile-time value", "object") !== 'undefined' && rawUrl.startsWith('/')) {
        return `${window.location.origin}${rawUrl}`;
    }
    return rawUrl;
};
const apiBaseUrl = getApiBaseUrl();
const v2BaseUrl = /\/api\/v1\/?$/.test(apiBaseUrl) ? apiBaseUrl.replace(/\/api\/v1\/?$/, '/api/v2') : `${apiBaseUrl.replace(/\/$/, '')}/api/v2`;
const shopCatalogApi = {
    getCategories: async (shopId, params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/shops/${shopId}/catalog/categories`, {
            params
        });
        return response.data;
    },
    getSubcategories: async (shopId, params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/shops/${shopId}/catalog/subcategories`, {
            params
        });
        return response.data;
    },
    getBrands: async (shopId, params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/shops/${shopId}/catalog/brands`, {
            params
        });
        return response.data;
    },
    getProductTypes: async (shopId, params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/shops/${shopId}/catalog/product-types`, {
            params
        });
        return response.data;
    },
    searchProducts: async (shopId, params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/shops/${shopId}/catalog/products/search`, {
            params
        });
        return response.data;
    },
    getProductById: async (shopId, productId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/shops/${shopId}/catalog/products/${productId}`);
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/search.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "searchApi",
    ()=>searchApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const searchApi = {
    // Search shops
    searchShops: async (params)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/search/shops', {
            params
        });
        return response.data;
    },
    // Search products
    searchProducts: async (params)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/search/products', {
            params
        });
        return response.data;
    },
    // Combined search
    combinedSearch: async (params)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/search/combined', {
            params
        });
        return response.data;
    },
    // Get suggestions
    getSuggestions: async (params)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/search/suggestions', {
            params
        });
        return response.data;
    },
    // Get popular searches
    getPopularSearches: async (limit = 10)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/search/popular', {
            params: {
                limit
            }
        });
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/orders.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ordersApi",
    ()=>ordersApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const ordersApi = {
    // Create order
    createOrder: async (orderData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/orders', orderData);
        return response.data;
    },
    // Get my orders
    getMyOrders: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/orders/my-orders', {
            params
        });
        return response.data;
    },
    // Get shop orders
    getShopOrders: async (shopId, params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/orders/shop/${shopId}`, {
            params
        });
        return response.data;
    },
    // Get order by ID
    getOrderById: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/orders/${id}`);
        return response.data;
    },
    // Accept order
    acceptOrder: async (orderId, shopId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/orders/${orderId}/shop/${shopId}/accept`);
        return response.data;
    },
    // Reject order
    rejectOrder: async (orderId, shopId, reason)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/orders/${orderId}/shop/${shopId}/reject`, {
            reason
        });
        return response.data;
    },
    // Complete order
    completeOrder: async (orderId, shopId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/orders/${orderId}/shop/${shopId}/complete`);
        return response.data;
    },
    // Cancel order
    cancelOrder: async (orderId, reason)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/orders/${orderId}/cancel`, {
            reason
        });
        return response.data;
    },
    // Get order statistics
    getOrderStatistics: async (shopId, period)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/orders/shop/${shopId}/statistics`, {
            params: {
                period
            }
        });
        return response.data;
    },
    // Rate order
    rateOrder: async (orderId, rating, review)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`/orders/${orderId}/rate`, {
            rating,
            review
        });
        return response.data;
    },
    // Update fulfillment status (shop owner advances order through lifecycle)
    updateFulfillmentStatus: async (orderId, shopId, status)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/orders/${orderId}/shop/${shopId}/fulfillment-status`, {
            status
        });
        return response.data;
    },
    // Record a collected payment against an order (shop owner)
    recordOrderPayment: async (orderId, shopId, paymentData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`/orders/${orderId}/shop/${shopId}/payments`, paymentData);
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/payments.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "paymentsApi",
    ()=>paymentsApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const paymentsApi = {
    // Verify payment
    verifyPayment: async (paymentData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/payments/verify', paymentData);
        return response.data;
    },
    abandonPayment: async (payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/payments/abandon', payload);
        return response.data;
    },
    // Download invoice PDF for an order
    downloadInvoice: async (orderId)=>{
        return __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/orders/${orderId}/invoice`, {
            responseType: 'blob'
        });
    },
    // Get payment by ID
    getPaymentById: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/payments/${id}`);
        return response.data;
    },
    // Get my payments
    getMyPayments: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/payments/my-payments', {
            params
        });
        return response.data;
    },
    // Get payment statistics
    getPaymentStatistics: async (shopId, period)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/payments/shop/${shopId}/statistics`, {
            params: {
                period
            }
        });
        return response.data;
    },
    // Process refund (admin)
    processRefund: async (paymentId, reason)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`/payments/${paymentId}/refund`, {
            reason
        });
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/creditAccounts.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "creditAccountsApi",
    ()=>creditAccountsApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const creditAccountsApi = {
    requestCreditAccount: async (payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/credit-accounts/request', payload);
        return response.data;
    },
    getMyAccounts: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/credit-accounts/my-accounts', {
            params
        });
        return response.data;
    },
    getMyShopAccount: async (shopId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/credit-accounts/my-accounts/shop/${shopId}`);
        return response.data;
    },
    getShopAccounts: async (shopId, params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/credit-accounts/shop/${shopId}`, {
            params
        });
        return response.data;
    },
    approveCreditAccount: async (accountId, shopId, payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/credit-accounts/${accountId}/shop/${shopId}/approve`, payload);
        return response.data;
    },
    rejectCreditAccount: async (accountId, shopId, reason)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/credit-accounts/${accountId}/shop/${shopId}/reject`, {
            reason
        });
        return response.data;
    },
    suspendCreditAccount: async (accountId, shopId, reason)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/credit-accounts/${accountId}/shop/${shopId}/suspend`, {
            reason
        });
        return response.data;
    },
    updateCreditAccount: async (accountId, shopId, payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/credit-accounts/${accountId}/shop/${shopId}`, payload);
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/appointments.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "appointmentsApi",
    ()=>appointmentsApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const appointmentsApi = {
    // Book an appointment (customer)
    createAppointment: async (data)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/appointments', data);
        return response.data;
    },
    // Get my appointments (customer)
    getMyAppointments: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/appointments/my-appointments', {
            params
        });
        return response.data;
    },
    // Get all appointments across all owned shops (shop owner, no specific shopId needed)
    getOwnerAppointments: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/appointments/owner-appointments', {
            params
        });
        return response.data;
    },
    // Get shop appointments (shop owner)
    getShopAppointments: async (shopId, params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/appointments/shop/${shopId}`, {
            params
        });
        return response.data;
    },
    // Get a single appointment
    getAppointment: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`/appointments/${id}`);
        return response.data;
    },
    // Confirm appointment (shop owner)
    confirmAppointment: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/appointments/${id}/confirm`);
        return response.data;
    },
    // Complete appointment (shop owner)
    completeAppointment: async (id)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/appointments/${id}/complete`);
        return response.data;
    },
    // Cancel appointment
    cancelAppointment: async (id, reason)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`/appointments/${id}/cancel`, {
            reason
        });
        return response.data;
    },
    // Rate appointment (customer)
    rateAppointment: async (id, rating, review)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`/appointments/${id}/rate`, {
            rating,
            review
        });
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/admin.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "adminApi",
    ()=>adminApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const adminApi = {
    // Get dashboard stats
    getDashboardStats: async ()=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/admin/dashboard/stats');
        return response.data;
    },
    getAnalyticsOverview: async ()=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/admin/analytics/overview');
        return response.data;
    },
    // Get users
    getUsers: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/admin/users', {
            params
        });
        return response.data;
    },
    // Update user status
    updateUserStatus: async (userId, isActive)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/admin/users/${userId}/status`, {
            isActive
        });
        return response.data;
    },
    // Get audit logs
    getAuditLogs: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/admin/audit/logs', {
            params
        });
        return response.data;
    },
    // Get audit summary
    getAuditSummary: async (period)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/admin/audit/summary', {
            params: {
                period
            }
        });
        return response.data;
    },
    // Get system health
    getSystemHealth: async ()=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/admin/system/health');
        return response.data;
    },
    // Cleanup old logs
    cleanupOldLogs: async (days = 90)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/admin/audit/cleanup', {
            days
        });
        return response.data;
    },
    // Get all shops (admin view)
    getAllShops: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/admin/shops', {
            params
        });
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/adminCatalog.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "adminCatalogApi",
    ()=>adminCatalogApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/frontend/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const getApiBaseUrl = ()=>{
    const rawUrl = ("TURBOPACK compile-time value", "/api/v1") || __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env.VITE_API_URL || "https://shopnear-bd.kodeneurons.in/api/v1" || 'http://localhost:3000/api/v1';
    if (("TURBOPACK compile-time value", "object") !== 'undefined' && rawUrl.startsWith('/')) {
        return `${window.location.origin}${rawUrl}`;
    }
    return rawUrl;
};
const apiBaseUrl = getApiBaseUrl();
const v2BaseUrl = /\/api\/v1\/?$/.test(apiBaseUrl) ? apiBaseUrl.replace(/\/api\/v1\/?$/, '/api/v2') : `${apiBaseUrl.replace(/\/$/, '')}/api/v2`;
const MAX_CATALOG_LIST_LIMIT = 100;
const normalizeListParams = (params = {})=>{
    if (!params.limit || Number(params.limit) <= MAX_CATALOG_LIST_LIMIT) {
        return params;
    }
    return {
        ...params,
        limit: MAX_CATALOG_LIST_LIMIT
    };
};
const formDataToObject = (formData)=>{
    if (!(formData instanceof FormData)) {
        return formData;
    }
    return Object.fromEntries(formData.entries());
};
const adminCatalogApi = {
    getCategories: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/admin/catalog/categories`, {
            params: normalizeListParams(params)
        });
        return response.data;
    },
    createCategory: async (formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`${v2BaseUrl}/admin/catalog/categories`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    updateCategory: async (categoryId, formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/categories/${categoryId}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    updateCategoryStatus: async (categoryId, isActive)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/categories/${categoryId}/status`, {
            isActive
        });
        return response.data;
    },
    deleteCategory: async (categoryId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].delete(`${v2BaseUrl}/admin/catalog/categories/${categoryId}`);
        return response.data;
    },
    getSubcategories: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/admin/catalog/subcategories`, {
            params: normalizeListParams(params)
        });
        return response.data;
    },
    createSubcategory: async (formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`${v2BaseUrl}/admin/catalog/subcategories`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    updateSubcategory: async (subcategoryId, formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/subcategories/${subcategoryId}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    updateSubcategoryStatus: async (subcategoryId, isActive)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/subcategories/${subcategoryId}/status`, {
            isActive
        });
        return response.data;
    },
    deleteSubcategory: async (subcategoryId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].delete(`${v2BaseUrl}/admin/catalog/subcategories/${subcategoryId}`);
        return response.data;
    },
    getBrands: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/admin/catalog/brands`, {
            params: normalizeListParams(params)
        });
        return response.data;
    },
    createBrand: async (formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`${v2BaseUrl}/admin/catalog/brands`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    updateBrand: async (brandId, formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/brands/${brandId}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    updateBrandStatus: async (brandId, isActive)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/brands/${brandId}/status`, {
            isActive
        });
        return response.data;
    },
    deleteBrand: async (brandId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].delete(`${v2BaseUrl}/admin/catalog/brands/${brandId}`);
        return response.data;
    },
    getProductTypes: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/admin/catalog/product-types`, {
            params: normalizeListParams(params)
        });
        return response.data;
    },
    createProductType: async (payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`${v2BaseUrl}/admin/catalog/product-types`, formDataToObject(payload));
        return response.data;
    },
    updateProductType: async (productTypeId, payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/product-types/${productTypeId}`, formDataToObject(payload));
        return response.data;
    },
    updateProductTypeStatus: async (productTypeId, isActive)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/product-types/${productTypeId}/status`, {
            isActive
        });
        return response.data;
    },
    deleteProductType: async (productTypeId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].delete(`${v2BaseUrl}/admin/catalog/product-types/${productTypeId}`);
        return response.data;
    },
    getAttributes: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/admin/catalog/attributes`, {
            params: normalizeListParams(params)
        });
        return response.data;
    },
    createAttribute: async (payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`${v2BaseUrl}/admin/catalog/attributes`, formDataToObject(payload));
        return response.data;
    },
    updateAttribute: async (attributeId, payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/attributes/${attributeId}`, formDataToObject(payload));
        return response.data;
    },
    updateAttributeStatus: async (attributeId, isActive)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/attributes/${attributeId}/status`, {
            isActive
        });
        return response.data;
    },
    deleteAttribute: async (attributeId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].delete(`${v2BaseUrl}/admin/catalog/attributes/${attributeId}`);
        return response.data;
    },
    getMasterProducts: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/admin/catalog/products`, {
            params: normalizeListParams(params)
        });
        return response.data;
    },
    createMasterProduct: async (formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`${v2BaseUrl}/admin/catalog/products`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    importMasterProducts: async (payload)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`${v2BaseUrl}/admin/catalog/products/import`, payload);
        return response.data;
    },
    updateMasterProduct: async (productId, formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/products/${productId}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    updateMasterProductStatus: async (productId, isActive)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/products/${productId}/status`, {
            isActive
        });
        return response.data;
    },
    deleteMasterProduct: async (productId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].delete(`${v2BaseUrl}/admin/catalog/products/${productId}`);
        return response.data;
    },
    mergeMasterProduct: async (productId, targetProductId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`${v2BaseUrl}/admin/catalog/products/${productId}/merge`, {
            targetProductId
        });
        return response.data;
    },
    getProductVariants: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get(`${v2BaseUrl}/admin/catalog/variants`, {
            params: normalizeListParams(params)
        });
        return response.data;
    },
    createProductVariant: async (formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`${v2BaseUrl}/admin/catalog/variants`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    updateProductVariant: async (variantId, formData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/variants/${variantId}`, formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    updateProductVariantStatus: async (variantId, isActive)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`${v2BaseUrl}/admin/catalog/variants/${variantId}/status`, {
            isActive
        });
        return response.data;
    },
    deleteProductVariant: async (variantId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].delete(`${v2BaseUrl}/admin/catalog/variants/${variantId}`);
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/hooks/useShopPendingSummary.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useShopPendingSummary",
    ()=>useShopPendingSummary
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f40$tanstack$2f$react$2d$query$2f$build$2f$modern$2f$useQuery$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/@tanstack/react-query/build/modern/useQuery.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$shops$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/shops.ts [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
;
;
const DEFAULT_SUMMARY = {
    orders: 0,
    appointments: 0,
    customerCredit: 0,
    services: 0,
    total: 0
};
function useShopPendingSummary(shopId) {
    _s();
    const query = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f40$tanstack$2f$react$2d$query$2f$build$2f$modern$2f$useQuery$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useQuery"])({
        queryKey: [
            'shop-pending-summary',
            shopId
        ],
        enabled: Boolean(shopId),
        staleTime: 30000,
        queryFn: {
            "useShopPendingSummary.useQuery[query]": async ()=>{
                const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$shops$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["shopsApi"].getShopPendingSummary(shopId);
                return response.data?.summary || DEFAULT_SUMMARY;
            }
        }["useShopPendingSummary.useQuery[query]"]
    });
    return {
        ...query,
        summary: query.data || DEFAULT_SUMMARY
    };
}
_s(useShopPendingSummary, "c7fxJWDO4uMGjIdKMJSj1aiS9wg=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f40$tanstack$2f$react$2d$query$2f$build$2f$modern$2f$useQuery$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useQuery"]
    ];
});
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/hooks/useDebounce.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "useDebounce",
    ()=>useDebounce
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var _s = __turbopack_context__.k.signature();
;
const useDebounce = (value, delay = 500)=>{
    _s();
    const [debouncedValue, setDebouncedValue] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(value);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "useDebounce.useEffect": ()=>{
            const handler = setTimeout({
                "useDebounce.useEffect.handler": ()=>{
                    setDebouncedValue(value);
                }
            }["useDebounce.useEffect.handler"], delay);
            return ({
                "useDebounce.useEffect": ()=>{
                    clearTimeout(handler);
                }
            })["useDebounce.useEffect"];
        }
    }["useDebounce.useEffect"], [
        value,
        delay
    ]);
    return debouncedValue;
};
_s(useDebounce, "KDuPAtDOgxm8PU6legVJOb3oOmA=");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/utils/helpers.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "calculateDistance",
    ()=>calculateDistance,
    "copyToClipboard",
    ()=>copyToClipboard,
    "debounce",
    ()=>debounce,
    "downloadBlob",
    ()=>downloadBlob,
    "downloadFile",
    ()=>downloadFile,
    "formatCurrency",
    ()=>formatCurrency,
    "formatDate",
    ()=>formatDate,
    "formatRelativeTime",
    ()=>formatRelativeTime,
    "getFilenameFromDisposition",
    ()=>getFilenameFromDisposition,
    "getRandomColor",
    ()=>getRandomColor,
    "isValidEmail",
    ()=>isValidEmail,
    "isValidPhone",
    ()=>isValidPhone,
    "parseError",
    ()=>parseError,
    "parseFieldErrors",
    ()=>parseFieldErrors,
    "truncateText",
    ()=>truncateText
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$date$2d$fns$2f$format$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/frontend/node_modules/date-fns/format.js [app-client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$date$2d$fns$2f$formatDistance$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/date-fns/formatDistance.js [app-client] (ecmascript)");
;
const formatCurrency = (amount)=>{
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(amount);
};
const formatDate = (date, formatStr = 'dd MMM yyyy')=>{
    if (!date) return '-';
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$date$2d$fns$2f$format$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__["format"])(new Date(date), formatStr);
};
const formatRelativeTime = (date)=>{
    if (!date) return '-';
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$date$2d$fns$2f$formatDistance$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["formatDistance"])(new Date(date), new Date(), {
        addSuffix: true
    });
};
const truncateText = (text, length = 50)=>{
    if (!text) return '';
    if (text.length <= length) return text;
    return text.substring(0, length) + '...';
};
const getRandomColor = (string)=>{
    let hash = 0;
    for(let i = 0; i < string.length; i++){
        hash = string.charCodeAt(i) + ((hash << 5) - hash);
    }
    let color = '#';
    for(let i = 0; i < 3; i++){
        const value = hash >> i * 8 & 0xff;
        color += ('00' + value.toString(16)).substr(-2);
    }
    return color;
};
const calculateDistance = (lat1, lon1, lat2, lon2)=>{
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // Distance in km
    return Math.round(distance * 10) / 10;
};
const deg2rad = (deg)=>{
    return deg * (Math.PI / 180);
};
const downloadFile = (data, filename, type = 'text/csv')=>{
    const blob = new Blob([
        data
    ], {
        type
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
};
const getFilenameFromDisposition = (contentDisposition)=>{
    if (!contentDisposition) return null;
    const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match?.[1]) {
        return decodeURIComponent(utf8Match[1]);
    }
    const standardMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
    return standardMatch?.[1] || null;
};
const downloadBlob = (blob, filename = 'download')=>{
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
};
const copyToClipboard = async (text)=>{
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (err) {
        console.error('Failed to copy:', err);
        return false;
    }
};
const debounce = (func, wait)=>{
    let timeout;
    return function executedFunction(...args) {
        const later = ()=>{
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
};
const isValidEmail = (email)=>{
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
};
const isValidPhone = (phone)=>{
    const re = /^[0-9]{10}$/;
    return re.test(phone);
};
const parseError = (error)=>{
    const message = error?.response?.data?.message;
    if (typeof message === 'string') {
        try {
            const parsed = JSON.parse(message);
            if (Array.isArray(parsed) && parsed[0]?.message) {
                return parsed[0].message;
            }
        } catch  {
        // Not a structured validation payload.
        }
        return message;
    }
    if (Array.isArray(error?.response?.data?.errors) && error.response.data.errors[0]?.message) {
        return error.response.data.errors[0].message;
    }
    if (error.response?.data?.message) {
        return error.response.data.message;
    }
    if (error.message) {
        return error.message;
    }
    return 'Something went wrong';
};
const parseFieldErrors = (error)=>{
    const message = error?.response?.data?.message;
    if (typeof message === 'string') {
        try {
            const parsed = JSON.parse(message);
            if (Array.isArray(parsed)) {
                return parsed.filter((entry)=>entry?.field && entry?.message);
            }
        } catch  {
            return [];
        }
    }
    if (Array.isArray(error?.response?.data?.errors)) {
        return error.response.data.errors.filter((entry)=>entry?.field && entry?.message);
    }
    return [];
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/utils/catalogInventory.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "formatAttributes",
    ()=>formatAttributes,
    "getCatalogItemDefaultPrice",
    ()=>getCatalogItemDefaultPrice,
    "getCatalogItemImage",
    ()=>getCatalogItemImage,
    "getCatalogItemName",
    ()=>getCatalogItemName,
    "getCatalogItemUnitLabel",
    ()=>getCatalogItemUnitLabel,
    "getInventoryBasePrice",
    ()=>getInventoryBasePrice,
    "getInventoryDisplayPrice",
    ()=>getInventoryDisplayPrice,
    "getInventoryStockStatus",
    ()=>getInventoryStockStatus,
    "getMasterProductImage",
    ()=>getMasterProductImage,
    "getMasterProductUnitLabel",
    ()=>getMasterProductUnitLabel,
    "getVariantImage",
    ()=>getVariantImage,
    "mapInventoryItemToSnapshotProduct",
    ()=>mapInventoryItemToSnapshotProduct
]);
const getMasterProductImage = (product)=>{
    if (!product) return '/images/product-placeholder.jpg';
    return product.productImage?.primaryUrl || product.productImage?.gallery?.[0]?.url || '/images/product-placeholder.jpg';
};
const getVariantImage = (variant)=>variant?.image?.url;
const getCatalogItemImage = (product, variant = null)=>getVariantImage(variant) || getMasterProductImage(product);
const getMasterProductUnitLabel = (product)=>{
    if (!product) return 'Unit not set';
    return product.unit?.label || [
        product.unit?.value,
        product.unit?.type
    ].filter(Boolean).join(' ') || 'Unit not set';
};
const getCatalogItemUnitLabel = (product, variant = null)=>{
    if (variant?.unit?.label) return variant.unit.label;
    if (variant?.unit?.value || variant?.unit?.type) {
        return [
            variant.unit?.value,
            variant.unit?.type
        ].filter(Boolean).join(' ');
    }
    return getMasterProductUnitLabel(product);
};
const getCatalogItemName = (product, variant = null)=>{
    const productName = product?.productName || product?.name || 'Unnamed product';
    return variant?.variantName ? `${productName} - ${variant.variantName}` : productName;
};
const getCatalogItemDefaultPrice = (product, variant = null)=>variant?.pricing?.defaultPrice ?? product?.pricing?.defaultPrice ?? 0;
const formatAttributes = (attributes = {})=>Object.entries(attributes || {}).filter(([, value])=>value !== undefined && value !== null && value !== '').map(([key, value])=>`${key}: ${value}`).join(', ');
const getInventoryDisplayPrice = (item)=>{
    if (!item) return 0;
    return item.pricing?.discountPrice ?? item.pricing?.effectivePrice ?? item.productVariant?.pricing?.defaultPrice ?? item.masterProduct?.pricing?.defaultPrice ?? 0;
};
const getInventoryBasePrice = (item)=>{
    if (!item) return 0;
    return item.pricing?.effectivePrice ?? item.productVariant?.pricing?.defaultPrice ?? item.masterProduct?.pricing?.defaultPrice ?? 0;
};
const getInventoryStockStatus = (item)=>{
    const availableQuantity = item?.stock?.availableQuantity || 0;
    const minimumStockAlert = item?.stock?.minimumStockAlert ?? 5;
    if (availableQuantity <= 0) {
        return {
            label: 'Out of stock',
            color: 'text-red-700',
            bg: 'bg-red-50',
            border: 'border-red-200'
        };
    }
    if (availableQuantity <= minimumStockAlert) {
        return {
            label: 'Low stock',
            color: 'text-amber-700',
            bg: 'bg-amber-50',
            border: 'border-amber-200'
        };
    }
    return {
        label: 'In stock',
        color: 'text-emerald-700',
        bg: 'bg-emerald-50',
        border: 'border-emerald-200'
    };
};
const mapInventoryItemToSnapshotProduct = (item)=>({
        _id: item._id,
        name: getCatalogItemName(item.masterProduct, item.productVariant),
        price: getInventoryDisplayPrice(item),
        images: getCatalogItemImage(item.masterProduct, item.productVariant) ? [
            {
                url: getCatalogItemImage(item.masterProduct, item.productVariant)
            }
        ] : item.masterProduct?.productImage?.gallery || [],
        isInStock: (item.stock?.availableQuantity || 0) > 0
    });
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/utils/orderLedger.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getOrderStatusLabel",
    ()=>getOrderStatusLabel,
    "getOutstandingTone",
    ()=>getOutstandingTone,
    "getPaymentMethodLabel",
    ()=>getPaymentMethodLabel,
    "getPaymentStatusLabel",
    ()=>getPaymentStatusLabel
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/utils/constants.ts [app-client] (ecmascript)");
;
const getOrderStatusLabel = (status)=>{
    const labels = {
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_STATUS"].REQUESTED]: 'Requested',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_STATUS"].ACCEPTED]: 'Accepted',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_STATUS"].PREPARING]: 'Preparing',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_STATUS"].READY_FOR_PICKUP]: 'Ready for Pickup',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_STATUS"].OUT_FOR_DELIVERY]: 'Out for Delivery',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_STATUS"].COMPLETED]: 'Completed',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_STATUS"].CANCELLED]: 'Cancelled',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_STATUS"].REJECTED]: 'Rejected'
    };
    return labels[status] || status;
};
const getPaymentStatusLabel = (status)=>{
    const labels = {
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PAYMENT_STATUS"].PENDING]: 'Pending',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PAYMENT_STATUS"].PARTIAL]: 'Partially Paid',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PAYMENT_STATUS"].SUCCESS]: 'Paid',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PAYMENT_STATUS"].FAILED]: 'Failed',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PAYMENT_STATUS"].REFUNDED]: 'Refunded'
    };
    return labels[status] || status;
};
const getPaymentMethodLabel = (method)=>{
    const labels = {
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PAYMENT_METHODS"].RAZORPAY]: 'Razorpay',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PAYMENT_METHODS"].CASH]: 'Cash',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PAYMENT_METHODS"].PAY_LATER]: 'Pay Later',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PAYMENT_METHODS"].UPI]: 'UPI',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PAYMENT_METHODS"].CARD]: 'Card',
        [__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["PAYMENT_METHODS"].BANK_TRANSFER]: 'Bank Transfer'
    };
    return labels[method] || method;
};
const getOutstandingTone = (amountDue)=>{
    if (amountDue > 0) {
        return 'text-amber-700';
    }
    return 'text-emerald-700';
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/utils/catalogConstants.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CATALOG_UNIT_TYPES",
    ()=>CATALOG_UNIT_TYPES
]);
const CATALOG_UNIT_TYPES = [
    'piece',
    'pcs',
    'kg',
    'g',
    'liter',
    'ltr',
    'ml',
    'dozen',
    'box',
    'packet',
    'pack',
    'bottle',
    'bundle',
    'roll',
    'meter',
    'yard',
    'nos',
    'set',
    'pair'
];
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/App.tsx [app-client] (ecmascript, next/dynamic entry)", ((__turbopack_context__) => {

__turbopack_context__.n(__turbopack_context__.i("[project]/frontend/src/App.tsx [app-client] (ecmascript)"));
}),
]);

//# sourceMappingURL=frontend_src_1r71zdk._.js.map