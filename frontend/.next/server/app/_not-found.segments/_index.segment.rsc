1:"$Sreact.fragment"
2:I[77878,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],""]
4:I[48337,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],"default"]
5:I[32035,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],"default"]
6:I[91168,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js"],"default"]
7:I[83291,["/_next/static/chunks/3wdvvcuiq-76m.js","/_next/static/chunks/0r-mxieczvfpp.js","/_next/static/chunks/0fv5zmztfu5c4.js","/_next/static/chunks/1ecmr2x0f-fr-.js","/_next/static/chunks/21p-i82-2u343.js","/_next/static/chunks/37iptu_j0mnp0.js","/_next/static/chunks/0rlp4tdo6h-xn.js"],"default"]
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
})();8:[["$","h1",null,{"children":"Buyntra — local shops, products and services near you"}],["$","p",null,{"children":["Buyntra needs JavaScript to show shops near you. You can still browse:"," ",["$","a",null,{"href":"/shops","children":"Shops"}],", ",["$","a",null,{"href":"/products","children":"Products"}],","," ",["$","a",null,{"href":"/services","children":"Services"}],", ",["$","a",null,{"href":"/about","children":"About"}],","," ",["$","a",null,{"href":"/contact","children":"Contact"}],"."]}]]
0:{"rsc":["$","$1","c",{"children":[[["$","link","0",{"rel":"stylesheet","href":"/_next/static/chunks/1w01yj7pdkodj.css","precedence":"next"}],["$","link","1",{"rel":"stylesheet","href":"/_next/static/chunks/3c_h87c6zo1_w.css","precedence":"next"}],["$","script","script-0",{"src":"/_next/static/chunks/3wdvvcuiq-76m.js","async":true}],["$","script","script-1",{"src":"/_next/static/chunks/0r-mxieczvfpp.js","async":true}],["$","script","script-2",{"src":"/_next/static/chunks/0fv5zmztfu5c4.js","async":true}],["$","script","script-3",{"src":"/_next/static/chunks/1ecmr2x0f-fr-.js","async":true}],["$","script","script-4",{"src":"/_next/static/chunks/21p-i82-2u343.js","async":true}],["$","script","script-5",{"src":"/_next/static/chunks/37iptu_j0mnp0.js","async":true}]],["$","html",null,{"lang":"en","className":"h-full antialiased","children":["$","body",null,{"className":"inter_8222cbbe-module__WHv6ba__className min-h-full flex flex-col bg-white text-secondary-900","children":[["$","$L2",null,{"id":"early-home-data","strategy":"beforeInteractive","children":"$3"}],["$","$L4",null,{"children":["$","$L5",null,{"parallelRouterKey":"children","template":["$","$L6",null,{}],"notFound":[["$","$L7",null,{}],[]]}]}],["$","noscript",null,{"children":"$8"}]]}]}]]}],"isPartial":false,"staleTime":300,"varyParams":null,"buildId":"3sL4XRsFE1RF7PwKXp3aQ"}
