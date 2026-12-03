// Catálogo LEON ROJO: guarda la app en la tablet para usarla sin señal.
// Cambie VERSION cada vez que suba una versión nueva del catálogo.
const VERSION = 'lr-catalogo-2026-12-03f';
const BASE = ['./', './index.html', './manifest.json', './icon-maskable-512.png', './icon-192.png', './icon-512.png',
  './img/abrillantador.webp', './img/acril.webp', './img/aguarras.webp', './img/alguiacid.webp', './img/alquitran.webp', './img/alux.webp', './img/arjibond.webp', './img/arjibor.webp', './img/arjicromo.webp', './img/aromatizante.webp', './img/azulejos.webp', './img/bicromato.webp', './img/canfin.webp', './img/cemento.webp', './img/ceraautos.webp', './img/ceramica.webp', './img/cerapasta.webp', './img/cerapisos.webp', './img/cloro12.webp', './img/cloro3.webp', './img/cloro4.webp', './img/clorogranulado.webp', './img/cloropastilla.webp', './img/colablanca.webp', './img/coolant.webp', './img/cover.webp', './img/creolina.webp', './img/cristales.webp', './img/desatorador.webp', './img/desatoradornc.webp', './img/desengrasante.webp', './img/desinfectante.webp', './img/desoxidante.webp', './img/detergenteliq.webp', './img/detergentepolvo.webp', './img/ebonol.webp', './img/envases.webp', './img/envasesatom.webp', './img/espiritu.webp', './img/formalina.webp', './img/grasa.webp', './img/jabonmanos.webp', './img/jabonvajillas.webp', './img/kontrol.webp', './img/llantilux1000.webp', './img/llantilux80.webp', './img/logo.webp', './img/masilla.webp', './img/muriatico29.webp', './img/muriatico36.webp', './img/pentacella.webp', './img/pentacells.webp', './img/polish.webp', './img/potasa.webp', './img/quitagrasa.webp', './img/removedor.webp', './img/restaurador.webp', './img/shampoo.webp', './img/sodaash.webp', './img/suavizante.webp', './img/sulfatoaluminio.webp', './img/sulfatocobre.webp', './img/tapagoteras.webp', './img/thinner.webp', './img/vinagrelimon.webp', './img/vinagremanzana.webp', './img/vinagrenaranja.webp'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej('timeout'), ms));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const url = new URL(r.url);
  // WhatsApp y otros enlaces externos: no se tocan
  if (url.origin !== location.origin && !/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) return;
  if (r.mode === 'navigate' || url.pathname.endsWith('/index.html')) {
    // Con señal: trae la versión más nueva (máx. 4 s). Sin señal: la guardada.
    e.respondWith(
      Promise.race([fetch(r), timeout(4000)])
        .then(res => { const cp = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', cp)); return res; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  e.respondWith(
    caches.match(r).then(hit => hit || fetch(r).then(res => {
      const cp = res.clone(); caches.open(VERSION).then(c => c.put(r, cp)); return res;
    }))
  );
});
