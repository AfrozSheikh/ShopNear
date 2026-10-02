1:"$Sreact.fragment"
2:I[77878,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],""]
4:I[48337,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],"default"]
5:I[32035,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],"default"]
6:I[91168,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],"default"]
7:I[83291,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js","/_next/static/chunks/0rlp4tdo6h-xn.js"],"default"]
11:I[75115,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],"default",1]
:HL["/_next/static/chunks/1w01yj7pdkodj.css","style"]
:HL["/_next/static/chunks/3c_h87c6zo1_w.css","style"]
3:T7ef,(function () {
  if (location.pathname !== '/') return;
  try {
    // Signed-in requests carry a token header and are made by the app.
    if (localStorage.getItem('accessToken')) return;
    var saved = JSON.parse(localStorage.getItem('userLocation'));
    if (saved && saved.lat != null) return;
  } catch (e) { /* no saved location */ }
  if (!window.fetch || !window.URL) return;

  var api = "https://shopnear-bd.kodeneurons.in/api/v1";
  var apiBase = "https://shopnear-bd.kodeneurons.in";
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
})();8:[["$","h1",null,{"children":"Buyntra — local shops, products and services near you"}],["$","p",null,{"children":["Buyntra needs JavaScript to show shops near you. You can still browse:"," ","$L9",", ","$La",","," ","$Lb",", ","$Lc",","," ","$Ld","."]}]]
0:{"P":null,"c":["","_not-found"],"q":"","i":false,"f":[[["",{"children":["/_not-found",{"children":["__PAGE__",{}]}]},"$undefined","$undefined",16],[["$","$1","c",{"children":[[["$","link","0",{"rel":"stylesheet","href":"/_next/static/chunks/1w01yj7pdkodj.css","precedence":"next","crossOrigin":"$undefined","nonce":"$undefined"}],["$","link","1",{"rel":"stylesheet","href":"/_next/static/chunks/3c_h87c6zo1_w.css","precedence":"next","crossOrigin":"$undefined","nonce":"$undefined"}],["$","script","script-0",{"src":"/_next/static/chunks/3wdvvcuiq-76m.js","async":true,"nonce":"$undefined"}],["$","script","script-1",{"src":"/_next/static/chunks/0r-mxieczvfpp.js","async":true,"nonce":"$undefined"}],["$","script","script-2",{"src":"/_next/static/chunks/0fv5zmztfu5c4.js","async":true,"nonce":"$undefined"}],["$","script","script-3",{"src":"/_next/static/chunks/1ecmr2x0f-fr-.js","async":true,"nonce":"$undefined"}],["$","script","script-4",{"src":"/_next/static/chunks/21p-i82-2u343.js","async":true,"nonce":"$undefined"}],["$","script","script-5",{"src":"/_next/static/chunks/37iptu_j0mnp0.js","async":true,"nonce":"$undefined"}]],["$","html",null,{"lang":"en","className":"h-full antialiased","children":["$","body",null,{"className":"inter_8222cbbe-module__WHv6ba__className min-h-full flex flex-col bg-white text-secondary-900","children":[["$","$L2",null,{"id":"early-home-data","strategy":"beforeInteractive","children":"$3"}],["$","$L4",null,{"children":["$","$L5",null,{"parallelRouterKey":"children","error":"$undefined","errorStyles":"$undefined","errorScripts":"$undefined","template":["$","$L6",null,{}],"templateStyles":"$undefined","templateScripts":"$undefined","notFound":[["$","$L7",null,{}],[]],"forbidden":"$undefined","unauthorized":"$undefined"}]}],["$","noscript",null,{"children":"$8"}]]}]}]]}],{"children":[["$","$1","c",{"children":[null,["$","$L5",null,{"parallelRouterKey":"children","error":"$undefined","errorStyles":"$undefined","errorScripts":"$undefined","template":["$","$L6",null,{}],"templateStyles":"$undefined","templateScripts":"$undefined","notFound":"$undefined","forbidden":"$undefined","unauthorized":"$undefined"}]]}],{"children":["$Le",{},null,false,null]},null,false,"$@f"]},null,false,null],"$L10",false]],"m":"$undefined","G":["$11",["$L12","$L13"]],"S":true,"h":null,"s":"$undefined","l":"$undefined","p":"$undefined","d":"$undefined","b":"3sL4XRsFE1RF7PwKXp3aQ"}
14:I[64381,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],"OutletBoundary"]
15:"$Sreact.suspense"
18:I[64381,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],"ViewportBoundary"]
1a:I[64381,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],"MetadataBoundary"]
9:["$","a",null,{"href":"/shops","children":"Shops"}]
a:["$","a",null,{"href":"/products","children":"Products"}]
b:["$","a",null,{"href":"/services","children":"Services"}]
c:["$","a",null,{"href":"/about","children":"About"}]
d:["$","a",null,{"href":"/contact","children":"Contact"}]
e:["$","$1","c",{"children":[["$","$L7",null,{}],[["$","script","script-0",{"src":"/_next/static/chunks/0rlp4tdo6h-xn.js","async":true,"nonce":"$undefined"}]],["$","$L14",null,{"children":["$","$15",null,{"name":"Next.MetadataOutlet","children":"$@16"}]}]]}]
17:[]
f:"$W17"
10:["$","$1","h",{"children":[["$","meta",null,{"name":"robots","content":"noindex"}],["$","$L18",null,{"children":"$L19"}],["$","div",null,{"hidden":true,"children":["$","$L1a",null,{"children":["$","$15",null,{"name":"Next.Metadata","children":"$L1b"}]}]}],["$","meta",null,{"name":"next-size-adjust","content":""}]]}]
12:["$","link","0",{"rel":"stylesheet","href":"/_next/static/chunks/1w01yj7pdkodj.css","precedence":"next","crossOrigin":"$undefined","nonce":"$undefined"}]
13:["$","link","1",{"rel":"stylesheet","href":"/_next/static/chunks/3c_h87c6zo1_w.css","precedence":"next","crossOrigin":"$undefined","nonce":"$undefined"}]
19:[["$","meta","0",{"charSet":"utf-8"}],["$","meta","1",{"name":"viewport","content":"width=device-width, initial-scale=1"}],["$","meta","2",{"name":"theme-color","content":"#2563eb"}]]
1c:I[12843,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],"IconMark"]
16:null
1b:[["$","title","0",{"children":"Page not found | Buyntra"}],["$","meta","1",{"name":"description","content":"Buyntra helps you find shops, products and services near you. Browse local stores, check what is in stock, and order or book from businesses in your area."}],["$","link","2",{"rel":"manifest","href":"/site.webmanifest","crossOrigin":"$undefined"}],["$","meta","3",{"name":"robots","content":"noindex, follow"}],["$","link","4",{"rel":"icon","href":"/favicon.ico?favicon.40gdpfn5wc3nq.ico","sizes":"48x48","type":"image/x-icon"}],["$","link","5",{"rel":"icon","href":"/favicon.ico","sizes":"48x48"}],["$","link","6",{"rel":"icon","href":"/buyntra-logo-192.png","type":"image/png","sizes":"192x192"}],["$","link","7",{"rel":"apple-touch-icon","href":"/buyntra-logo-192.png"}],["$","$L1c","8",{}]]
