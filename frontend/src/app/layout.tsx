/* The <noscript> links below are deliberately plain <a> elements: they only
   render when JavaScript is off, where next/link has nothing to add. */
/* eslint-disable @next/next/no-html-link-for-pages */
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import Providers from "../components/Providers";
import { SITE_URL, SITE_NAME, DEFAULT_TITLE, DEFAULT_DESCRIPTION } from "../seo/config";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

// Site-wide defaults. Every route's own generateMetadata (app/[[...slug]]/page.tsx
// via seo/metadata.ts) sets its title, description, canonical, robots, Open
// Graph and Twitter tags; these only fill what a page does not.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  creator: SITE_NAME,
  publisher: SITE_NAME,
  // Addresses and numbers on listings are not to be auto-linked by iOS.
  formatDetection: { telephone: false, address: false, email: false },
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/buyntra-logo-192.png", type: "image/png", sizes: "192x192" },
    ],
    apple: "/buyntra-logo-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
};

// Same resolution the app uses (api/axios.ts and utils/imageUrl.js), so the
// early request and the preloaded image URL match what the app asks for later.
const API_URL = process.env.NEXT_PUBLIC_VITE_API_URL || "http://localhost:3000/api/v1";
const API_ORIGIN =
  (process.env.NEXT_PUBLIC_VITE_API_URL || process.env.VITE_API_URL || "https://shopnear-bd.kodeneurons.in/api/v1")
    .replace("/api/v1", "") || "http://localhost:3000";

// Home page, first visit: the shops that fill the banner slider (the largest
// image on screen) are requested with fixed parameters until the visitor shares
// a location. Fetch them now, in parallel with the app bundle, and preload the
// first slide's photo as soon as they arrive, so neither waits for the app to
// load. Home takes this response instead of making its own request (see
// utils/earlyData.js). The image URLs built here must match
// sizedImageUrl/imageSrcSet in utils/imageUrl.js exactly, or the browser
// downloads the photo twice.
const EARLY_HOME_DATA = `(function () {
  if (location.pathname !== '/') return;
  try {
    // Signed-in requests carry a token header and are made by the app.
    if (localStorage.getItem('accessToken')) return;
    var saved = JSON.parse(localStorage.getItem('userLocation'));
    if (saved && saved.lat != null) return;
  } catch (e) { /* no saved location */ }
  if (!window.fetch || !window.URL) return;

  var api = ${JSON.stringify(API_URL)};
  var apiBase = ${JSON.stringify(API_ORIGIN)};
  var sized = function (url, width) {
    var u = new URL(url, location.origin);
    u.searchParams.set('w', String(width));
    if (url.indexOf('https://images.unsplash.com/') === 0) {
      u.searchParams.set('q', '70');
      u.searchParams.set('auto', 'format');
    }
    return u.toString();
  };

  window.__buyntraHomeShops = fetch(
    api + '/shops/search?lat=22.9734&lng=78.6569&radius=5000&sortBy=rating&limit=12',
    { mode: 'cors', credentials: 'same-origin' }
  )
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (body) {
      var shops = body && body.data && body.data.shops;
      var raw = shops && shops[0] && shops[0].images && shops[0].images[0] && shops[0].images[0].url;
      if (raw && raw.indexOf('data:') !== 0) {
        var url = raw.indexOf('http') === 0 ? raw : apiBase + (raw.charAt(0) === '/' ? '' : '/') + raw;
        if (url.indexOf('/media/') !== -1 || url.indexOf('https://images.unsplash.com/') === 0) {
          var link = document.createElement('link');
          link.rel = 'preload';
          link.as = 'image';
          link.href = sized(url, 800);
          link.setAttribute('imagesrcset', [480, 800, 1200].map(function (w) { return sized(url, w) + ' ' + w + 'w'; }).join(', '));
          link.setAttribute('imagesizes', '(min-width: 1280px) 1200px, 100vw');
          link.setAttribute('fetchpriority', 'high');
          document.head.appendChild(link);
        }
      }
      return body;
    })
    .catch(function () { return null; });
})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN" className="h-full antialiased">
      <body className={`${inter.className} min-h-full flex flex-col bg-white text-secondary-900`}>
        <Script id="early-home-data" strategy="beforeInteractive">
          {EARLY_HOME_DATA}
        </Script>
        <Providers>{children}</Providers>
        <noscript>
          {/* Not an <h1>: pages rendered on the server carry their own. */}
          <p><strong>Buyntra — local shops, products and services near you</strong></p>
          <p>Buyntra needs JavaScript to show shops near you. You can still browse:{" "}
            <a href="/shops">Shops</a>, <a href="/products">Products</a>,{" "}
            <a href="/services">Services</a>, <a href="/about">About</a>,{" "}
            <a href="/contact">Contact</a>.</p>
        </noscript>
      </body>
    </html>
  );
}
