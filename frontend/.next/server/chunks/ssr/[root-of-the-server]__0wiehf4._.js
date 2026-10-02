module.exports=[68515,a=>{"use strict";let b="https://www.buyntra.in",c="Buyntra",d="Buyntra — Discover Local Shops, Products & Services Near You",e="Buyntra helps you find shops, products and services near you. Browse local stores, check what is in stock, and order or book from businesses in your area.",f={url:`${b}/buyntra-logo.png`,width:512,height:512,alt:"Buyntra logo"},g=[/^\/$/,/^\/(shops|products|services)(\/[^/]+)?\/?$/,/^\/products\/c\/[^/]+(\/[^/]+)?\/?$/,/^\/locations(\/[^/]+){0,3}\/?$/,/^\/(about|contact|faq|sell|shipping-returns|privacy|terms)\/?$/],h=(a,b,c=`${b}s`)=>`${a} ${1===a?b:c}`,i=(a,b=3)=>a.length<=b?a.join(", "):`${a.slice(0,b).join(", ")} and ${a.length-b} more`;a.s(["DEFAULT_DESCRIPTION",0,e,"DEFAULT_IMAGE",0,f,"DEFAULT_TITLE",0,d,"SITE_NAME",0,c,"SITE_URL",0,b,"STATIC_PAGES",0,{"/":{title:d,description:e},"/shops":{title:"Shops Near You",description:"Browse local shops near you on Buyntra — groceries, electronics, fashion, pharmacies and more, grouped by category and distance."},"/products":{title:"Products From Shops Near You",description:"Browse products from shops within your chosen radius on Buyntra. See prices and stock, then order from a store near you."},"/services":{title:"Local Services Near You",description:"Find and book local services on Buyntra — salons, repairs, home services and more from providers in your area."},"/about":{title:"About Buyntra",description:"Buyntra bridges the gap between offline shops and online customers, so neighbourhood stores are visible and discoverable online."},"/contact":{title:"Contact Buyntra",description:"Get in touch with the Buyntra team for help with orders, bookings or listing your shop. Email support@buyntra.in."},"/faq":{title:"Frequently Asked Questions",description:"Answers to common questions about using Buyntra — for customers ordering from local shops and for shop owners selling on Buyntra."},"/sell":{title:"Sell on Buyntra — List Your Shop",description:"List your shop on Buyntra and reach customers nearby. Manage products, stock, orders and service bookings from one dashboard."},"/shipping-returns":{title:"Shipping & Returns",description:"How store delivery works on Buyntra, and what to do if something is not right with your order."},"/privacy":{title:"Privacy Policy",description:"How Buyntra collects, uses and protects your personal data."},"/terms":{title:"Terms of Service",description:"Plain-language terms for using the Buyntra platform, for customers and shop owners."}},"canonicalUrl",0,(a="/")=>{let c=a.split(/[?#]/)[0].replace(/\/+$/,"");return`${b}${c||"/"}`},"categoryPageMeta",0,(a,b)=>{let d=b?.name||a?.name||"Products",e=b?b.productCount:a?.productCount,f=b?`${b.name} – ${a.name} From Shops Near You`:`${d} From Shops Near You`,g=Number.isFinite(e)&&e>0?` (${e} ${1===e?"product":"products"} listed)`:"";return{title:f,description:!b&&a?.description?.trim()||`Shop ${d} from local stores on ${c}${g}. Compare prices, check stock and order from a store near you.`,hasProducts:Number.isFinite(e)&&e>0}},"formatTitle",0,a=>a?a.includes(c)?a:`${a} | ${c}`:d,"isIndexablePath",0,a=>g.some(b=>b.test(a)),"locationPageMeta",0,(a,b)=>{if(!a?.level){let b=a?.states||[],d=b.reduce((a,b)=>a+b.cities.length,0);return{title:"Shops & Services by Location",description:d?`Find local shops, products and services on ${c} by state and city — ${h(d,"city","cities")} across ${h(b.length,"state")}.`:`Find local shops, products and services on ${c} by state and city.`}}let{counts:d={}}=a,e=d.products?`, with ${h(d.products,"product")} listed`:"";if("state"===a.level){let b=i((a.cities||[]).map(a=>a.name));return{title:`Shops & Products in ${a.state.name}`,description:`Browse ${h(d.shops,"local shop")} in ${b}, ${a.state.name} on ${c}${e}.`}}if("city"===a.level){let f=`${a.city.name}, ${a.state.name}`,g=i((a.categories||[]).map(a=>b(a.value))),j=d.services?` and ${h(d.services,"service")}`:"";return{title:d.services?`Shops, Products & Services in ${f}`:`Shops & Products in ${f}`,description:`${h(d.shops,"local shop")} in ${a.city.name} on ${c}${g?` (${g})`:""}${e}${j}.`}}let f=b(a.category.value);return{title:`${f} in ${a.city.name}, ${a.state.name}`,description:`${h(d.shops,`${f} shop`)} in ${a.city.name} on ${c}${e}.`}}])},97062,a=>{a.v({className:"inter_8222cbbe-module__WHv6ba__className"})},52596,(a,b,c)=>{let{createClientModuleProxy:d}=a.r(2497);a.n(d("[project]/frontend/node_modules/next/dist/client/script.js <module evaluation>"))},51062,(a,b,c)=>{let{createClientModuleProxy:d}=a.r(2497);a.n(d("[project]/frontend/node_modules/next/dist/client/script.js"))},75552,a=>{"use strict";a.i(52596);var b=a.i(51062);a.n(b)},52625,(a,b,c)=>{b.exports=a.r(75552)},61947,a=>{"use strict";a.s(["default",()=>b]);let b=(0,a.i(2497).registerClientReference)(function(){throw Error("Attempted to call the default export of [project]/frontend/src/components/Providers.tsx <module evaluation> from the server, but it's on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.")},"[project]/frontend/src/components/Providers.tsx <module evaluation>","default")},29623,a=>{"use strict";a.s(["default",()=>b]);let b=(0,a.i(2497).registerClientReference)(function(){throw Error("Attempted to call the default export of [project]/frontend/src/components/Providers.tsx from the server, but it's on the client. It's not possible to invoke a client function from the server, it can only be rendered as a Component or passed to props of a Client Component.")},"[project]/frontend/src/components/Providers.tsx","default")},71940,a=>{"use strict";a.i(61947);var b=a.i(29623);a.n(b)},35829,a=>{"use strict";var b=a.i(18332),c=a.i(97062);let d={className:c.default.className,style:{fontFamily:"'Inter', 'Inter Fallback'",fontStyle:"normal"}};null!=c.default.variable&&(d.variable=c.default.variable);var e=a.i(52625),f=a.i(71940),g=a.i(68515);let h={metadataBase:new URL(g.SITE_URL),title:g.DEFAULT_TITLE,description:g.DEFAULT_DESCRIPTION,manifest:"/site.webmanifest",icons:{icon:[{url:"/favicon.ico",sizes:"48x48"},{url:"/buyntra-logo-192.png",type:"image/png",sizes:"192x192"}],apple:"/buyntra-logo-192.png"}},i="https://shopnear-bd.kodeneurons.in/api/v1".replace("/api/v1","")||"http://localhost:3000",j=`(function () {
  if (location.pathname !== '/') return;
  try {
    // Signed-in requests carry a token header and are made by the app.
    if (localStorage.getItem('accessToken')) return;
    var saved = JSON.parse(localStorage.getItem('userLocation'));
    if (saved && saved.lat != null) return;
  } catch (e) { /* no saved location */ }
  if (!window.fetch || !window.URL) return;

  var api = ${JSON.stringify("https://shopnear-bd.kodeneurons.in/api/v1")};
  var apiBase = ${JSON.stringify(i)};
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
})();`;a.s(["default",0,function({children:a}){return(0,b.jsx)("html",{lang:"en",className:"h-full antialiased",children:(0,b.jsxs)("body",{className:`${d.className} min-h-full flex flex-col bg-white text-secondary-900`,children:[(0,b.jsx)(e.default,{id:"early-home-data",strategy:"beforeInteractive",children:j}),(0,b.jsx)(f.default,{children:a}),(0,b.jsxs)("noscript",{children:[(0,b.jsx)("h1",{children:"Buyntra — local shops, products and services near you"}),(0,b.jsxs)("p",{children:["Buyntra needs JavaScript to show shops near you. You can still browse:"," ",(0,b.jsx)("a",{href:"/shops",children:"Shops"}),", ",(0,b.jsx)("a",{href:"/products",children:"Products"}),","," ",(0,b.jsx)("a",{href:"/services",children:"Services"}),", ",(0,b.jsx)("a",{href:"/about",children:"About"}),","," ",(0,b.jsx)("a",{href:"/contact",children:"Contact"}),"."]})]})]})})},"metadata",0,h,"viewport",0,{themeColor:"#2563eb"}],35829)},36399,a=>{a.n(a.i(35829))}];

//# sourceMappingURL=%5Broot-of-the-server%5D__0wiehf4._.js.map