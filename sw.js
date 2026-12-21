/* Offline mode for the Spec coach apps on GitHub Pages.
   The first visit saves the apps, specs and photos on the phone, so they open
   behind the bar with no signal. Pages and code are fetched fresh when there is a
   signal (falling back to the saved copy after a short wait); photos and fonts come
   from the saved copy first. Bump VERSION when files are removed or renamed. */
const VERSION = 'spec-v1';
const CORE = [
  './',
  'index.html',
  'manager.html',
  'app.js',
  'team.js',
  'data.js',
  'photos.js',
  'config.js',
  'sync.js',
  'brand.css',
  'shell.js',
  'team-store.js',
  'manager-tools.js',
  'wholesale.js',
  'coach.css',
  'coach-store.js',
  'coach.js',
  'vendor/supabase.js',
  'bar.webmanifest',
  'manager.webmanifest',
  'icons/bar-180.png',
  'icons/bar-192.png',
  'icons/bar-512.png',
  'icons/manager-180.png',
  'icons/manager-192.png',
  'icons/manager-512.png'
];
const EXTRA = [
  'img/amaretto-sour.jpg',
  'img/aperol-spritz.jpg',
  'img/appletini.jpg',
  'img/arnold-palmer.jpg',
  'img/aviation.jpg',
  'img/b-52.jpg',
  'img/bellini.jpg',
  'img/between-the-sheets.jpg',
  'img/black-russian.jpg',
  'img/blood-and-sand.jpg',
  'img/bloody-mary.jpg',
  'img/boulevardier.jpg',
  'img/bramble.jpg',
  'img/brandy-alexander.jpg',
  'img/brandy-crusta.jpg',
  'img/caipirinha.jpg',
  'img/caipiroska.jpg',
  'img/champagne-cocktail.jpg',
  'img/clover-club.jpg',
  'img/cosmopolitan.jpg',
  'img/cuba-libre.jpg',
  'img/daiquiri.jpg',
  'img/eggnog.jpg',
  'img/el-presidente.jpg',
  'img/espresso-martini.jpg',
  'img/french-75.jpg',
  'img/french-martini.jpg',
  'img/gimlet.jpg',
  'img/gin-and-tonic.jpg',
  'img/godfather.jpg',
  'img/grasshopper.jpg',
];
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    // One missing file must not stop offline mode, so each file is saved on its own.
    await Promise.all([...CORE, ...EXTRA].map(u => c.add(u).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

const put = async (req, res) => {
  if (res && (res.ok || res.type === 'opaque')) {
    const c = await caches.open(VERSION);
    await c.put(req, res.clone());
  }
  return res;
};

// Fresh from the network, or the saved copy if the network is slow or down.
const networkFirst = async (req, wait = 3000) => {
  const net = fetch(req).then(r => put(req, r));
  net.catch(() => {});
  const saved = caches.match(req, {ignoreSearch: req.mode === 'navigate'});
  const timeout = new Promise(r => setTimeout(r, wait));
  try {
    const r = await Promise.race([net, timeout.then(() => saved)]);
    if (r) return r;
    return await net;
  } catch (e) {
    return (await saved) || (req.mode === 'navigate' ? caches.match('index.html') : Response.error());
  }
};

// The saved copy straight away, refreshed in the background.
const savedFirst = async (e, req) => {
  const saved = await caches.match(req);
  const net = fetch(req).then(r => put(req, r)).catch(() => null);
  if (saved) { e.waitUntil(net); return saved; }
  return (await net) || Response.error();
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.mode === 'navigate' || /\.(html|js|webmanifest|json)$/.test(url.pathname) && !url.pathname.includes('/vendor/')) {
      e.respondWith(networkFirst(req));
    } else {
      e.respondWith(savedFirst(e, req));
    }
  } else if (FONT_HOSTS.includes(url.hostname)) {
    e.respondWith(savedFirst(e, req));
  }
  // Everything else (the team database, YouTube, Spotify) goes straight to the network.
});
