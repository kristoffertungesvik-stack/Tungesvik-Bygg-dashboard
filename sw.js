/* Kontrollsenter – service worker: gjer appen installerbar og lar skalet opne utan nett.
   Eigne filer: nettet først (maks 4 s), lagra kopi som reserve. Bibliotek frå CDN: lagra kopi først.
   GitHub-API-et (dataa) blir ALDRI lagra her. */
const VER = 'ks-v1', APP = 'ks-app-' + VER, LIB = 'ks-lib-' + VER;
const SKAL = ['./', 'index.html', 'css/app.css', 'js/main.js', 'js/util.js', 'js/data.js', 'js/gh.js', 'js/store.js', 'js/ui.js',
  'js/views/index.js', 'js/views/felles.js', 'js/views/oversikt.js', 'js/views/seksjonar.js', 'js/views/varer.js', 'js/views/okonomi.js',
  'js/views/rapportar.js', 'js/views/logg.js', 'js/views/ferdig.js', 'js/views/innst.js',
  'logo.svg', 'logo-mork.svg', 'ikon-192.png', 'ikon-512.png', 'favicon-32.png', 'manifest.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(APP).then(c => c.addAll(SKAL)).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ks-') && ![APP, LIB].includes(n)).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || /(^|\.)github(usercontent)?\.com$/.test(u.hostname) && u.hostname !== location.hostname) return;
  if (u.hostname === 'cdn.jsdelivr.net'){
    e.respondWith(caches.open(LIB).then(c => c.match(r).then(h => h || fetch(r).then(s => { if (s.ok) c.put(r, s.clone()); return s; }))));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(APP);
    try{
      const s = await Promise.race([fetch(r), new Promise((_, nei) => setTimeout(() => nei(new Error('treg')), 4000))]);
      if (s.ok) c.put(r, s.clone());
      return s;
    }catch(x){
      return (await c.match(r, {ignoreSearch: true})) || (r.mode === 'navigate' ? await c.match('index.html') : undefined) || Response.error();
    }
  })());
});
