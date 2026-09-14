(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/frontend/src/context/ThemeContext.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ThemeProvider",
    ()=>ThemeProvider,
    "useTheme",
    ()=>useTheme
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
'use client';
;
const ThemeContext = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createContext"])(undefined);
const ThemeProvider = ({ children })=>{
    _s();
    const value = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "ThemeProvider.useMemo[value]": ()=>({
                theme: 'light',
                isDark: false,
                setTheme: ({
                    "ThemeProvider.useMemo[value]": ()=>{}
                })["ThemeProvider.useMemo[value]"],
                toggleTheme: ({
                    "ThemeProvider.useMemo[value]": ()=>{}
                })["ThemeProvider.useMemo[value]"]
            })
    }["ThemeProvider.useMemo[value]"], []);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(ThemeContext.Provider, {
        value: value,
        children: children
    }, void 0, false, {
        fileName: "[project]/frontend/src/context/ThemeContext.tsx",
        lineNumber: 23,
        columnNumber: 5
    }, ("TURBOPACK compile-time value", void 0));
};
_s(ThemeProvider, "tPauEVZ6EeuERV9ttvKTwQ7++Gw=");
_c = ThemeProvider;
const useTheme = ()=>{
    _s1();
    const context = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useContext"])(ThemeContext);
    if (!context) throw new Error('useTheme must be used within a ThemeProvider');
    return context;
};
_s1(useTheme, "b9L3QQ+jgeyIrH0NfHrJ8nn7VMU=");
var _c;
__turbopack_context__.k.register(_c, "ThemeProvider");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/axios.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/frontend/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$axios$2f$lib$2f$axios$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/axios/lib/axios.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/react-hot-toast/dist/index.mjs [app-client] (ecmascript)");
;
;
const baseURL = (("TURBOPACK compile-time truthy", 1) ? ("TURBOPACK compile-time value", "/api/v1") : "TURBOPACK unreachable") || 'http://localhost:3000/api/v1';
const axiosInstance = __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$axios$2f$lib$2f$axios$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].create({
    baseURL,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json'
    }
});
// Request interceptor
axiosInstance.interceptors.request.use((config)=>{
    const token = ("TURBOPACK compile-time truthy", 1) ? localStorage.getItem('accessToken') : "TURBOPACK unreachable";
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    // For FormData, remove Content-Type so the browser sets it automatically
    // with the correct multipart boundary. Explicit 'multipart/form-data' without
    // the boundary causes the server to fail parsing the request body.
    if (config.data instanceof FormData) {
        delete config.headers['Content-Type'];
    }
    return config;
}, (error)=>{
    return Promise.reject(error);
});
// Refresh token state to prevent concurrent refresh attempts
let isRefreshing = false;
let failedQueue = [];
const processQueue = (error, token = null)=>{
    failedQueue.forEach((prom)=>{
        if (error) {
            prom.reject(error);
        } else {
            prom.resolve(token);
        }
    });
    failedQueue = [];
};
// Response interceptor
axiosInstance.interceptors.response.use((response)=>response, async (error)=>{
    const originalRequest = error.config;
    const skipAuthRefresh = Boolean(originalRequest?.skipAuthRefresh);
    const skipErrorToast = Boolean(originalRequest?.skipErrorToast);
    // Handle 401 Unauthorized errors (token expired)
    if (error.response?.status === 401 && !skipAuthRefresh && !originalRequest._retry) {
        // If already refreshing, queue this request
        if (isRefreshing) {
            return new Promise((resolve, reject)=>{
                failedQueue.push({
                    resolve,
                    reject
                });
            }).then((token)=>{
                originalRequest.headers.Authorization = `Bearer ${token}`;
                return axiosInstance(originalRequest);
            }).catch((err)=>{
                return Promise.reject(err);
            });
        }
        originalRequest._retry = true;
        isRefreshing = true;
        try {
            const refreshToken = ("TURBOPACK compile-time truthy", 1) ? localStorage.getItem('refreshToken') : "TURBOPACK unreachable";
            if (!refreshToken) {
                throw new Error('No refresh token');
            }
            const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$axios$2f$lib$2f$axios$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`${baseURL}/auth/refresh-token`, {
                refreshToken
            });
            const { accessToken, refreshToken: newRefreshToken } = response.data.data;
            localStorage.setItem('accessToken', accessToken);
            localStorage.setItem('refreshToken', newRefreshToken);
            processQueue(null, accessToken);
            originalRequest.headers.Authorization = `Bearer ${accessToken}`;
            return axiosInstance(originalRequest);
        } catch (refreshError) {
            processQueue(refreshError, null);
            if ("TURBOPACK compile-time truthy", 1) {
                localStorage.removeItem('accessToken');
                localStorage.removeItem('refreshToken');
                localStorage.removeItem('user');
                // Redirect to login if not already there
                if (!window.location.pathname.includes('/login')) {
                    window.location.href = '/login';
                    __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].error('Session expired. Please login again.');
                }
            }
            return Promise.reject(refreshError);
        } finally{
            isRefreshing = false;
        }
    }
    // Handle other errors
    let errorMessage = error.response?.data?.message || 'Something went wrong';
    // Validation middleware returns errors as a JSON-stringified array
    // e.g. '[{"field":"businessCategory","message":"Please select a valid business category"}]'
    try {
        const parsed = JSON.parse(errorMessage);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.message) {
            errorMessage = parsed.map((e)=>e.message).join(' · ');
        }
    } catch  {}
    // Don't show toast for 401 errors (handled above)
    if (!skipErrorToast && error.response?.status !== 401) {
        __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].error(errorMessage);
    }
    return Promise.reject(error);
});
const __TURBOPACK__default__export__ = axiosInstance;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/api/auth.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "authApi",
    ()=>authApi
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/axios.ts [app-client] (ecmascript)");
;
const authApi = {
    // Register new user
    register: async (userData)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/auth/register', userData, {
            skipAuthRefresh: true,
            skipErrorToast: true
        });
        return response.data;
    },
    // Login user
    login: async (credentials)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/auth/login', credentials, {
            skipAuthRefresh: true,
            skipErrorToast: true
        });
        return response.data;
    },
    // Verify email OTP
    verifyEmail: async (data)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/auth/verify-email', data);
        return response.data;
    },
    // Resend OTP
    resendOTP: async (email)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/auth/resend-otp', {
            email
        });
        return response.data;
    },
    // Refresh token
    refreshToken: async (refreshToken)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/auth/refresh-token', {
            refreshToken
        });
        return response.data;
    },
    // Logout
    logout: async ()=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/auth/logout');
        return response.data;
    },
    // Forgot password
    forgotPassword: async (email)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/auth/forgot-password', {
            email
        });
        return response.data;
    },
    verifyPasswordResetOTP: async (data)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/auth/verify-password-reset-otp', data);
        return response.data;
    },
    // Reset password
    resetPassword: async (data)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/auth/reset-password', data);
        return response.data;
    },
    // Change password
    changePassword: async (data)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/auth/change-password', data);
        return response.data;
    },
    // Get current user
    getMe: async ()=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/auth/me');
        return response.data;
    },
    // Update profile
    updateProfile: async (data)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch('/auth/profile', data);
        return response.data;
    },
    // ── Address Management ──
    // Get saved addresses
    getAddresses: async ()=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/auth/addresses');
        return response.data;
    },
    // Add a new address
    addAddress: async (data)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post('/auth/addresses', data);
        return response.data;
    },
    // Update an address
    updateAddress: async (addressId, data)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].patch(`/auth/addresses/${addressId}`, data);
        return response.data;
    },
    // Delete an address
    deleteAddress: async (addressId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].delete(`/auth/addresses/${addressId}`);
        return response.data;
    },
    // Favorite shops
    getFavoriteShops: async (params = {})=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].get('/auth/favorites', {
            params
        });
        return response.data;
    },
    addFavoriteShop: async (shopId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].post(`/auth/favorites/${shopId}`);
        return response.data;
    },
    removeFavoriteShop: async (shopId)=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$axios$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].delete(`/auth/favorites/${shopId}`);
        return response.data;
    }
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/context/AuthContext.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AuthContext",
    ()=>AuthContext,
    "AuthProvider",
    ()=>AuthProvider,
    "useAuth",
    ()=>useAuth
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$auth$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/api/auth.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/react-hot-toast/dist/index.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$jwt$2d$decode$2f$build$2f$esm$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/jwt-decode/build/esm/index.js [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
'use client';
;
;
;
;
const AuthContext = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createContext"])(undefined);
const useAuth = ()=>{
    _s();
    const context = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useContext"])(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
_s(useAuth, "b9L3QQ+jgeyIrH0NfHrJ8nn7VMU=");
const AuthProvider = ({ children })=>{
    _s1();
    const [user, setUser] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(true);
    const [isAuthenticated, setIsAuthenticated] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "AuthProvider.useEffect": ()=>{
            checkAuth();
        }
    }["AuthProvider.useEffect"], []);
    const checkAuth = async ()=>{
        try {
            if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
            ;
            const token = localStorage.getItem('accessToken');
            if (!token) {
                setLoading(false);
                return;
            }
            // Check if token is expired
            const decoded = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$jwt$2d$decode$2f$build$2f$esm$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jwtDecode"])(token);
            if (decoded.exp * 1000 < Date.now()) {
                const refreshToken = localStorage.getItem('refreshToken');
                if (refreshToken) {
                    await refreshAccessToken(refreshToken);
                } else {
                    logout();
                }
                return;
            }
            const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$auth$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["authApi"].getMe();
            setUser(response.data.user);
            setIsAuthenticated(true);
        } catch (error) {
            console.error('Auth check failed:', error);
            logout();
        } finally{
            setLoading(false);
        }
    };
    const refreshAccessToken = async (refreshToken)=>{
        try {
            const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$auth$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["authApi"].refreshToken(refreshToken);
            if ("TURBOPACK compile-time truthy", 1) {
                localStorage.setItem('accessToken', response.data.accessToken);
                localStorage.setItem('refreshToken', response.data.refreshToken);
            }
            await checkAuth();
        } catch (error) {
            logout();
        }
    };
    const login = async (email, password)=>{
        try {
            setLoading(true);
            const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$auth$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["authApi"].login({
                email,
                password
            });
            if ("TURBOPACK compile-time truthy", 1) {
                localStorage.setItem('accessToken', response.data.accessToken);
                localStorage.setItem('refreshToken', response.data.refreshToken);
                localStorage.setItem('user', JSON.stringify(response.data.user));
            }
            setUser(response.data.user);
            setIsAuthenticated(true);
            __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success('Login successful!');
            return response.data;
        } catch (error) {
            throw error;
        } finally{
            setLoading(false);
        }
    };
    const register = async (userData)=>{
        try {
            setLoading(true);
            const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$auth$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["authApi"].register(userData);
            if ("TURBOPACK compile-time truthy", 1) {
                localStorage.setItem('accessToken', response.data.accessToken);
                localStorage.setItem('refreshToken', response.data.refreshToken);
            }
            __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success('Registration successful! Please verify your email.');
            return response.data;
        } catch (error) {
            throw error;
        } finally{
            setLoading(false);
        }
    };
    const logout = async ()=>{
        try {
            await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$auth$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["authApi"].logout();
        } catch (error) {
            console.error('Logout error:', error);
        } finally{
            if ("TURBOPACK compile-time truthy", 1) {
                localStorage.removeItem('accessToken');
                localStorage.removeItem('refreshToken');
                localStorage.removeItem('user');
            }
            setUser(null);
            setIsAuthenticated(false);
            __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success('Logged out successfully');
        }
    };
    const verifyEmail = async (email, otp)=>{
        try {
            setLoading(true);
            const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$auth$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["authApi"].verifyEmail({
                email,
                otp
            });
            __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success('Email verified successfully!');
            return response.data;
        } catch (error) {
            throw error;
        } finally{
            setLoading(false);
        }
    };
    const updateProfile = async (data)=>{
        try {
            setLoading(true);
            const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$auth$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["authApi"].updateProfile(data);
            setUser(response.data.user);
            if ("TURBOPACK compile-time truthy", 1) {
                localStorage.setItem('user', JSON.stringify(response.data.user));
            }
            __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success('Profile updated successfully!');
            return response.data;
        } catch (error) {
            throw error;
        } finally{
            setLoading(false);
        }
    };
    const refreshUser = async ()=>{
        const response = await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$auth$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["authApi"].getMe();
        setUser(response.data.user);
        setIsAuthenticated(true);
        if ("TURBOPACK compile-time truthy", 1) {
            localStorage.setItem('user', JSON.stringify(response.data.user));
        }
        return response.data.user;
    };
    const isShopFavorited = (shopId)=>{
        if (!shopId || !user?.favoriteShops?.length) {
            return false;
        }
        return user.favoriteShops.some((favorite)=>{
            const favoriteShopId = favorite?.shop?._id || favorite?.shop;
            return favoriteShopId === shopId;
        });
    };
    const toggleFavoriteShop = async (shopId)=>{
        if (!shopId) {
            return null;
        }
        const response = isShopFavorited(shopId) ? await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$auth$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["authApi"].removeFavoriteShop(shopId) : await __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$api$2f$auth$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["authApi"].addFavoriteShop(shopId);
        setUser(response.data.user);
        setIsAuthenticated(true);
        if ("TURBOPACK compile-time truthy", 1) {
            localStorage.setItem('user', JSON.stringify(response.data.user));
        }
        return response.data;
    };
    const value = {
        user,
        loading,
        isAuthenticated,
        login,
        register,
        logout,
        verifyEmail,
        updateProfile,
        refreshUser,
        isShopFavorited,
        toggleFavoriteShop,
        refreshAccessToken
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(AuthContext.Provider, {
        value: value,
        children: children
    }, void 0, false, {
        fileName: "[project]/frontend/src/context/AuthContext.tsx",
        lineNumber: 239,
        columnNumber: 10
    }, ("TURBOPACK compile-time value", void 0));
};
_s1(AuthProvider, "xBgiRagNfQVCfEr2dT2PptfN+TE=");
_c = AuthProvider;
var _c;
__turbopack_context__.k.register(_c, "AuthProvider");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/context/LocationContext.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "LocationProvider",
    ()=>LocationProvider,
    "useLocation",
    ()=>useLocation
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/react-hot-toast/dist/index.mjs [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
'use client';
;
;
const LocationContext = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createContext"])(undefined);
const useLocation = ()=>{
    _s();
    const context = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useContext"])(LocationContext);
    if (!context) {
        throw new Error('useLocation must be used within a LocationProvider');
    }
    return context;
};
_s(useLocation, "b9L3QQ+jgeyIrH0NfHrJ8nn7VMU=");
const LocationProvider = ({ children })=>{
    _s1();
    const [location, setLocation] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])({
        "LocationProvider.useState": ()=>{
            if ("TURBOPACK compile-time truthy", 1) {
                const saved = localStorage.getItem('userLocation');
                return saved ? JSON.parse(saved) : null;
            }
            //TURBOPACK unreachable
            ;
        }
    }["LocationProvider.useState"]);
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    const [error, setError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(null);
    const [permissionDenied, setPermissionDenied] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "LocationProvider.useEffect": ()=>{
            if (location && ("TURBOPACK compile-time value", "object") !== 'undefined') {
                localStorage.setItem('userLocation', JSON.stringify(location));
            }
        }
    }["LocationProvider.useEffect"], [
        location
    ]);
    const getCurrentLocation = (showToast = true)=>{
        setLoading(true);
        setError(null);
        if (("TURBOPACK compile-time value", "object") === 'undefined' || !navigator.geolocation) {
            setError('Geolocation is not supported by your browser');
            setLoading(false);
            return;
        }
        navigator.geolocation.getCurrentPosition((position)=>{
            const newLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
                timestamp: Date.now()
            };
            setLocation(newLocation);
            setPermissionDenied(false);
            setLoading(false);
            if (showToast) {
                __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success('Location detected successfully', {
                    id: 'location-detected'
                });
            }
        }, (err)=>{
            setLoading(false);
            setPermissionDenied(true);
            switch(err.code){
                case err.PERMISSION_DENIED:
                    setError('Please allow location access to find nearby shops');
                    break;
                case err.POSITION_UNAVAILABLE:
                    setError('Location information is unavailable');
                    break;
                case err.TIMEOUT:
                    setError('Location request timed out');
                    break;
                default:
                    setError('An unknown error occurred');
            }
        }, {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        });
    };
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "LocationProvider.useEffect": ()=>{
            const autoDetectLocation = {
                "LocationProvider.useEffect.autoDetectLocation": async ()=>{
                    if (("TURBOPACK compile-time value", "object") === 'undefined' || !navigator.geolocation) return;
                    try {
                        if (navigator.permissions && navigator.permissions.query) {
                            const result = await navigator.permissions.query({
                                name: 'geolocation'
                            });
                            if (result.state === 'granted') {
                                getCurrentLocation(false);
                            } else if (result.state === 'prompt') {
                                getCurrentLocation(true);
                            }
                            result.onchange = ({
                                "LocationProvider.useEffect.autoDetectLocation": ()=>{
                                    if (result.state === 'granted') {
                                        getCurrentLocation(false);
                                    }
                                }
                            })["LocationProvider.useEffect.autoDetectLocation"];
                        } else {
                            const saved = localStorage.getItem('userLocation');
                            if (!saved) {
                                getCurrentLocation(true);
                            }
                        }
                    } catch (err) {
                        console.error('Error querying location permission:', err);
                        const saved = localStorage.getItem('userLocation');
                        if (!saved) {
                            getCurrentLocation(true);
                        }
                    }
                }
            }["LocationProvider.useEffect.autoDetectLocation"];
            autoDetectLocation();
        }
    }["LocationProvider.useEffect"], []);
    const setManualLocation = (lat, lng, address)=>{
        setLocation({
            lat,
            lng,
            address,
            timestamp: Date.now(),
            isManual: true
        });
        __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success('Location set manually');
    };
    const clearLocation = ()=>{
        setLocation(null);
        if ("TURBOPACK compile-time truthy", 1) {
            localStorage.removeItem('userLocation');
        }
        __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success('Location cleared');
    };
    const value = {
        location,
        loading,
        error,
        permissionDenied,
        getCurrentLocation,
        setManualLocation,
        clearLocation
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(LocationContext.Provider, {
        value: value,
        children: children
    }, void 0, false, {
        fileName: "[project]/frontend/src/context/LocationContext.tsx",
        lineNumber: 167,
        columnNumber: 10
    }, ("TURBOPACK compile-time value", void 0));
};
_s1(LocationProvider, "83nSMcpwKyfboySSxrc1DFt8E7o=");
_c = LocationProvider;
var _c;
__turbopack_context__.k.register(_c, "LocationProvider");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/utils/constants.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "BUSINESS_CATEGORIES",
    ()=>BUSINESS_CATEGORIES,
    "CREDIT_ACCOUNT_STATUS",
    ()=>CREDIT_ACCOUNT_STATUS,
    "CREDIT_ACCOUNT_STATUS_COLORS",
    ()=>CREDIT_ACCOUNT_STATUS_COLORS,
    "FULFILLMENT_TYPE",
    ()=>FULFILLMENT_TYPE,
    "GST_SLABS",
    ()=>GST_SLABS,
    "HOMEPAGE_CATEGORY_GROUPS",
    ()=>HOMEPAGE_CATEGORY_GROUPS,
    "ORDER_STATUS",
    ()=>ORDER_STATUS,
    "ORDER_STATUS_COLORS",
    ()=>ORDER_STATUS_COLORS,
    "ORDER_TYPE",
    ()=>ORDER_TYPE,
    "PAYMENT_METHODS",
    ()=>PAYMENT_METHODS,
    "PAYMENT_STATUS",
    ()=>PAYMENT_STATUS,
    "PAYMENT_STATUS_COLORS",
    ()=>PAYMENT_STATUS_COLORS,
    "PRODUCT_CATEGORIES",
    ()=>PRODUCT_CATEGORIES,
    "PRODUCT_UNITS",
    ()=>PRODUCT_UNITS,
    "SHOP_STATUS",
    ()=>SHOP_STATUS,
    "SORT_OPTIONS",
    ()=>SORT_OPTIONS,
    "USER_ROLES",
    ()=>USER_ROLES
]);
const USER_ROLES = {
    CUSTOMER: 'customer',
    SHOP_OWNER: 'shop_owner',
    ADMIN: 'admin'
};
const SHOP_STATUS = {
    PENDING: 'pending',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    SUSPENDED: 'suspended'
};
const ORDER_STATUS = {
    REQUESTED: 'requested',
    ACCEPTED: 'accepted',
    REJECTED: 'rejected',
    PREPARING: 'preparing',
    READY_FOR_PICKUP: 'ready_for_pickup',
    OUT_FOR_DELIVERY: 'out_for_delivery',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled'
};
const FULFILLMENT_TYPE = {
    DELIVERY: 'delivery',
    PICKUP: 'pickup'
};
const ORDER_TYPE = {
    SINGLE: 'single',
    LIST: 'list'
};
const PAYMENT_STATUS = {
    PENDING: 'pending',
    PARTIAL: 'partial',
    SUCCESS: 'success',
    FAILED: 'failed',
    REFUNDED: 'refunded'
};
const PAYMENT_METHODS = {
    RAZORPAY: 'razorpay',
    CASH: 'cash',
    PAY_LATER: 'pay_later',
    UPI: 'upi',
    CARD: 'card',
    BANK_TRANSFER: 'bank_transfer'
};
const CREDIT_ACCOUNT_STATUS = {
    REQUESTED: 'requested',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    SUSPENDED: 'suspended'
};
const BUSINESS_CATEGORIES = [
    {
        value: 'grocery',
        label: 'Grocery / Kirana'
    },
    {
        value: 'dairy',
        label: 'Dairy & Milk Products'
    },
    {
        value: 'electronics',
        label: 'Electronics'
    },
    {
        value: 'mobile_accessories',
        label: 'Mobile & Accessories'
    },
    {
        value: 'fashion',
        label: 'Fashion & Clothing'
    },
    {
        value: 'textile',
        label: 'Textile & Fabric'
    },
    {
        value: 'footwear',
        label: 'Footwear'
    },
    {
        value: 'pharmacy',
        label: 'Pharmacy / Medical'
    },
    {
        value: 'ayurveda',
        label: 'Ayurveda & Herbal'
    },
    {
        value: 'health_fitness',
        label: 'Health & Fitness'
    },
    {
        value: 'baby_products',
        label: 'Baby Products'
    },
    {
        value: 'personal_care',
        label: 'Personal Care'
    },
    {
        value: 'restaurant',
        label: 'Restaurant / Dhaba'
    },
    {
        value: 'bakery',
        label: 'Bakery & Sweets'
    },
    {
        value: 'paan_tobacco',
        label: 'Paan & Tobacco'
    },
    {
        value: 'stationery',
        label: 'Stationery & Books'
    },
    {
        value: 'hardware',
        label: 'Hardware & Tools'
    },
    {
        value: 'furniture',
        label: 'Furniture & Home'
    },
    {
        value: 'jewellery',
        label: 'Jewellery & Accessories'
    },
    {
        value: 'vegetables_fruits',
        label: 'Vegetables & Fruits'
    },
    {
        value: 'meat_seafood',
        label: 'Meat & Seafood'
    },
    {
        value: 'salon',
        label: 'Salon & Beauty'
    },
    {
        value: 'other',
        label: 'Other'
    }
];
const HOMEPAGE_CATEGORY_GROUPS = [
    {
        value: 'essentials',
        label: 'Daily Essentials',
        description: 'Grocery, dairy, vegetables, fruits, and meat shops.',
        gradient: 'from-green-400 to-emerald-600',
        categories: [
            'grocery',
            'dairy',
            'vegetables_fruits',
            'meat_seafood'
        ]
    },
    {
        value: 'electronics_mobile',
        label: 'Electronics & Mobile',
        description: 'Electronics stores and mobile accessory shops.',
        gradient: 'from-sky-400 to-blue-600',
        categories: [
            'electronics',
            'mobile_accessories'
        ]
    },
    {
        value: 'fashion_lifestyle',
        label: 'Fashion & Lifestyle',
        description: 'Clothing, textile, footwear, and jewellery stores.',
        gradient: 'from-pink-400 to-rose-600',
        categories: [
            'fashion',
            'textile',
            'footwear',
            'jewellery'
        ]
    },
    {
        value: 'health_wellness',
        label: 'Health & Wellness',
        description: 'Pharmacy, ayurveda, fitness, and personal care shops.',
        gradient: 'from-teal-400 to-cyan-600',
        categories: [
            'pharmacy',
            'ayurveda',
            'health_fitness',
            'personal_care'
        ]
    },
    {
        value: 'baby_kids',
        label: 'Baby & Kids',
        description: 'Baby product stores and family-focused essentials.',
        gradient: 'from-amber-300 to-orange-500',
        categories: [
            'baby_products'
        ]
    },
    {
        value: 'food_drink',
        label: 'Food & Bakery',
        description: 'Restaurants, dhabas, bakeries, and sweet shops.',
        gradient: 'from-orange-400 to-red-500',
        categories: [
            'restaurant',
            'bakery'
        ]
    },
    {
        value: 'beauty_salon',
        label: 'Beauty & Salon',
        description: 'Salon, grooming, and beauty service providers.',
        gradient: 'from-fuchsia-400 to-pink-600',
        categories: [
            'salon'
        ]
    },
    {
        value: 'books_stationery',
        label: 'Stationery & Books',
        description: 'Books, stationery, and study supplies.',
        gradient: 'from-violet-400 to-purple-600',
        categories: [
            'stationery'
        ]
    },
    {
        value: 'home_hardware',
        label: 'Home & Hardware',
        description: 'Furniture, hardware, tools, and home improvement.',
        gradient: 'from-slate-400 to-gray-600',
        categories: [
            'hardware',
            'furniture'
        ]
    },
    {
        value: 'speciality',
        label: 'Speciality Stores',
        description: 'Niche stores, paan, tobacco, and uncategorised shops.',
        gradient: 'from-lime-400 to-green-600',
        categories: [
            'paan_tobacco',
            'other'
        ]
    }
];
const PRODUCT_UNITS = [
    {
        value: 'piece',
        label: 'Piece (pcs)'
    },
    {
        value: 'nos',
        label: 'Numbers (nos)'
    },
    {
        value: 'set',
        label: 'Set'
    },
    {
        value: 'pair',
        label: 'Pair'
    },
    {
        value: 'dozen',
        label: 'Dozen'
    },
    {
        value: 'kg',
        label: 'Kilogram (kg)'
    },
    {
        value: 'g',
        label: 'Gram (g)'
    },
    {
        value: 'quintal',
        label: 'Quintal (100 kg)'
    },
    {
        value: 'liter',
        label: 'Liter (L)'
    },
    {
        value: 'ml',
        label: 'Milliliter (ml)'
    },
    {
        value: 'meter',
        label: 'Meter (m)'
    },
    {
        value: 'yard',
        label: 'Yard'
    },
    {
        value: 'roll',
        label: 'Roll'
    },
    {
        value: 'bundle',
        label: 'Bundle'
    },
    {
        value: 'box',
        label: 'Box'
    },
    {
        value: 'packet',
        label: 'Packet'
    },
    {
        value: 'bottle',
        label: 'Bottle'
    },
    {
        value: 'plate',
        label: 'Plate'
    }
];
const GST_SLABS = [
    {
        value: 0,
        label: '0% — Exempted (essential goods)'
    },
    {
        value: 5,
        label: '5% — Basic necessities'
    },
    {
        value: 12,
        label: '12% — Standard goods'
    },
    {
        value: 18,
        label: '18% — Most goods & services'
    },
    {
        value: 28,
        label: '28% — Luxury / demerit goods'
    }
];
const SORT_OPTIONS = [
    {
        value: 'relevance',
        label: 'Relevance'
    },
    {
        value: 'price_low',
        label: 'Price: Low to High'
    },
    {
        value: 'price_high',
        label: 'Price: High to Low'
    },
    {
        value: 'distance',
        label: 'Distance'
    },
    {
        value: 'rating',
        label: 'Rating'
    }
];
const ORDER_STATUS_COLORS = {
    requested: 'bg-yellow-100 text-yellow-800',
    accepted: 'bg-blue-100 text-blue-800',
    rejected: 'bg-red-100 text-red-800',
    preparing: 'bg-orange-100 text-orange-800',
    ready_for_pickup: 'bg-teal-100 text-teal-800',
    out_for_delivery: 'bg-indigo-100 text-indigo-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-gray-100 text-gray-800'
};
const PAYMENT_STATUS_COLORS = {
    pending: 'bg-yellow-100 text-yellow-800',
    partial: 'bg-amber-100 text-amber-800',
    success: 'bg-green-100 text-green-800',
    failed: 'bg-red-100 text-red-800',
    refunded: 'bg-purple-100 text-purple-800'
};
const CREDIT_ACCOUNT_STATUS_COLORS = {
    requested: 'bg-amber-100 text-amber-800',
    approved: 'bg-emerald-100 text-emerald-800',
    rejected: 'bg-red-100 text-red-800',
    suspended: 'bg-slate-100 text-slate-700'
};
const PRODUCT_CATEGORIES = [
    {
        value: '',
        label: 'All'
    },
    {
        value: 'grocery',
        label: 'Grocery'
    },
    {
        value: 'electronics',
        label: 'Electronics'
    },
    {
        value: 'fashion',
        label: 'Fashion'
    },
    {
        value: 'pharmacy',
        label: 'Pharmacy'
    },
    {
        value: 'restaurant',
        label: 'Food'
    },
    {
        value: 'bakery',
        label: 'Bakery'
    },
    {
        value: 'hardware',
        label: 'Hardware'
    },
    {
        value: 'stationery',
        label: 'Stationery'
    },
    {
        value: 'other',
        label: 'Other'
    }
];
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/context/CartContext.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "CartContext",
    ()=>CartContext,
    "CartProvider",
    ()=>CartProvider,
    "useCart",
    ()=>useCart
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/react-hot-toast/dist/index.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/utils/constants.ts [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
'use client';
;
;
;
const CartContext = /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["createContext"])(undefined);
const useCart = ()=>{
    _s();
    const context = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useContext"])(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};
_s(useCart, "b9L3QQ+jgeyIrH0NfHrJ8nn7VMU=");
const CartProvider = ({ children })=>{
    _s1();
    const [cart, setCart] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])({
        "CartProvider.useState": ()=>{
            if ("TURBOPACK compile-time truthy", 1) {
                const savedCart = localStorage.getItem('cart');
                return savedCart ? JSON.parse(savedCart) : {
                    items: [],
                    shopId: null,
                    shopName: null,
                    orderType: __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_TYPE"].SINGLE,
                    total: 0
                };
            }
            //TURBOPACK unreachable
            ;
        }
    }["CartProvider.useState"]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "CartProvider.useEffect": ()=>{
            if ("TURBOPACK compile-time truthy", 1) {
                localStorage.setItem('cart', JSON.stringify(cart));
            }
        }
    }["CartProvider.useEffect"], [
        cart
    ]);
    const calculateTotal = (items)=>items.reduce((sum, item)=>sum + item.price * item.quantity, 0);
    const addToCart = (product, shopId, shopName = null, quantity = 1)=>{
        setCart((prev)=>{
            // Prevent mixing shops or mixing list/single orders
            if (prev.shopId && prev.shopId !== shopId) {
                __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].error('Cannot add items from different shops. Clear cart first.');
                return prev;
            }
            if (prev.orderType === __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_TYPE"].LIST) {
                __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].error('Your cart has a list order. Clear it first to add individual items.');
                return prev;
            }
            const existingItem = prev.items.find((item)=>item.productId === product._id);
            if (existingItem) {
                const updatedItems = prev.items.map((item)=>item.productId === product._id ? {
                        ...item,
                        quantity: item.quantity + quantity
                    } : item);
                __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success('Cart updated!');
                return {
                    ...prev,
                    items: updatedItems,
                    total: calculateTotal(updatedItems)
                };
            }
            const newItem = {
                productId: product._id,
                name: product.name,
                price: product.price,
                quantity,
                image: product.images?.[0]?.url,
                unit: product.unit
            };
            const newItems = [
                ...prev.items,
                newItem
            ];
            __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success('Added to cart!');
            return {
                items: newItems,
                shopId,
                shopName: shopName || prev.shopName,
                orderType: __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_TYPE"].SINGLE,
                total: calculateTotal(newItems)
            };
        });
    };
    const addListToCart = (shopId, shopName, selectedItems)=>{
        if (!selectedItems || selectedItems.length === 0) {
            __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].error('Please select at least one item');
            return false;
        }
        const items = selectedItems.map(({ product, quantity })=>({
                productId: product._id,
                name: product.name,
                price: product.price,
                quantity,
                image: product.images?.[0]?.url,
                unit: product.unit
            }));
        const total = calculateTotal(items);
        setCart({
            items,
            shopId,
            shopName,
            orderType: __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_TYPE"].LIST,
            total
        });
        __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success(`List order created with ${items.length} item${items.length > 1 ? 's' : ''}!`);
        return true;
    };
    const removeFromCart = (productId)=>{
        setCart((prev)=>{
            const newItems = prev.items.filter((item)=>item.productId !== productId);
            if (newItems.length === 0) {
                return {
                    items: [],
                    shopId: null,
                    shopName: null,
                    orderType: __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_TYPE"].SINGLE,
                    total: 0
                };
            }
            return {
                ...prev,
                items: newItems,
                total: calculateTotal(newItems)
            };
        });
        __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success('Item removed from cart');
    };
    const updateQuantity = (productId, quantity)=>{
        if (quantity < 1) {
            removeFromCart(productId);
            return;
        }
        setCart((prev)=>{
            const updatedItems = prev.items.map((item)=>item.productId === productId ? {
                    ...item,
                    quantity
                } : item);
            return {
                ...prev,
                items: updatedItems,
                total: calculateTotal(updatedItems)
            };
        });
    };
    const clearCart = ()=>{
        setCart({
            items: [],
            shopId: null,
            shopName: null,
            orderType: __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$utils$2f$constants$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ORDER_TYPE"].SINGLE,
            total: 0
        });
        __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].success('Cart cleared');
    };
    const getCartCount = ()=>(cart?.items || []).reduce((count, item)=>count + item.quantity, 0);
    const value = {
        cart,
        addToCart,
        addListToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getCartCount
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(CartContext.Provider, {
        value: value,
        children: children
    }, void 0, false, {
        fileName: "[project]/frontend/src/context/CartContext.tsx",
        lineNumber: 178,
        columnNumber: 10
    }, ("TURBOPACK compile-time value", void 0));
};
_s1(CartProvider, "wL9NCcVW2yYDoVbDFhH5LaohxWo=");
_c = CartProvider;
var _c;
__turbopack_context__.k.register(_c, "CartProvider");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/frontend/src/components/Providers.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>Providers
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f40$tanstack$2f$query$2d$core$2f$build$2f$modern$2f$queryClient$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/@tanstack/query-core/build/modern/queryClient.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f40$tanstack$2f$react$2d$query$2f$build$2f$modern$2f$QueryClientProvider$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/@tanstack/react-query/build/modern/QueryClientProvider.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/react-hot-toast/dist/index.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$context$2f$ThemeContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/context/ThemeContext.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$context$2f$AuthContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/context/AuthContext.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$context$2f$LocationContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/context/LocationContext.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$context$2f$CartContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/src/context/CartContext.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$router$2f$dist$2f$development$2f$chunk$2d$KS7C4IRE$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/react-router/dist/development/chunk-KS7C4IRE.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$helmet$2d$async$2f$lib$2f$index$2e$esm$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/frontend/node_modules/react-helmet-async/lib/index.esm.js [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
;
;
;
;
;
function Providers({ children }) {
    _s();
    const [mounted, setMounted] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(false);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "Providers.useEffect": ()=>{
            setMounted(true);
        }
    }["Providers.useEffect"], []);
    const [queryClient] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])({
        "Providers.useState": ()=>new __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f40$tanstack$2f$query$2d$core$2f$build$2f$modern$2f$queryClient$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["QueryClient"]({
                defaultOptions: {
                    queries: {
                        refetchOnWindowFocus: false,
                        retry: 1,
                        staleTime: 5 * 60 * 1000
                    }
                }
            })
    }["Providers.useState"]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$helmet$2d$async$2f$lib$2f$index$2e$esm$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["HelmetProvider"], {
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f40$tanstack$2f$react$2d$query$2f$build$2f$modern$2f$QueryClientProvider$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["QueryClientProvider"], {
            client: queryClient,
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$context$2f$ThemeContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ThemeProvider"], {
                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$context$2f$AuthContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["AuthProvider"], {
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$context$2f$LocationContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["LocationProvider"], {
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$src$2f$context$2f$CartContext$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CartProvider"], {
                            children: [
                                mounted ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$router$2f$dist$2f$development$2f$chunk$2d$KS7C4IRE$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["BrowserRouter"], {
                                    children: children
                                }, void 0, false, {
                                    fileName: "[project]/frontend/src/components/Providers.tsx",
                                    lineNumber: 38,
                                    columnNumber: 19
                                }, this) : children,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$frontend$2f$node_modules$2f$react$2d$hot$2d$toast$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Toaster"], {
                                    position: "top-right",
                                    toastOptions: {
                                        duration: 4000,
                                        style: {
                                            background: '#363636',
                                            color: '#fff'
                                        },
                                        success: {
                                            duration: 3000,
                                            iconTheme: {
                                                primary: '#10b981',
                                                secondary: '#fff'
                                            }
                                        },
                                        error: {
                                            duration: 4000,
                                            iconTheme: {
                                                primary: '#ef4444',
                                                secondary: '#fff'
                                            }
                                        }
                                    }
                                }, void 0, false, {
                                    fileName: "[project]/frontend/src/components/Providers.tsx",
                                    lineNumber: 44,
                                    columnNumber: 17
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/frontend/src/components/Providers.tsx",
                            lineNumber: 36,
                            columnNumber: 15
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/frontend/src/components/Providers.tsx",
                        lineNumber: 35,
                        columnNumber: 13
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/frontend/src/components/Providers.tsx",
                    lineNumber: 34,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/frontend/src/components/Providers.tsx",
                lineNumber: 33,
                columnNumber: 9
            }, this)
        }, void 0, false, {
            fileName: "[project]/frontend/src/components/Providers.tsx",
            lineNumber: 32,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/frontend/src/components/Providers.tsx",
        lineNumber: 31,
        columnNumber: 5
    }, this);
}
_s(Providers, "6bWpliYGb/zow+LCBOA1L/AVq3U=");
_c = Providers;
var _c;
__turbopack_context__.k.register(_c, "Providers");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
]);

//# sourceMappingURL=frontend_src_0f-5_kf._.js.map