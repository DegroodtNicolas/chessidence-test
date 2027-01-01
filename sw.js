/**
 * Keeps the site for later, without network: the page, its icons and the encrypted file, exactly as they are published. Nothing here is
 * ever decrypted: the key stays in the page (entry/index.html). With a network, the newest version is shown; if it takes more than four
 * seconds, the kept one is, and the newest waits for the next time.
 */
const CACHE = 'chessidence-1', FILES = ['./', 'chessidence.bin', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];

const fetchAndKeep = async (name) => {
  const r = await fetch(name, { cache: 'no-cache' });
  if (!r.ok) throw Error(String(r.status));
  await (await caches.open(CACHE)).put(name, r.clone());
  return r;
};
self.addEventListener('install', (e) => e.waitUntil(Promise.all(FILES.map(fetchAndKeep)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

async function answer(e, name) {
  const kept = await (await caches.open(CACHE)).match(name), fresh = fetchAndKeep(name);
  if (!kept) return fresh;
  e.waitUntil(fresh.catch(() => undefined));
  return Promise.race([fresh, new Promise((ok) => setTimeout(() => ok(kept), 4000))]).catch(() => kept);
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url), root = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || url.origin !== root.origin) return; // the opinions go to Google by themselves
  const path = url.pathname.slice(root.pathname.length), name = e.request.mode === 'navigate' || path === 'index.html' ? './' : path;
  if (FILES.includes(name)) e.respondWith(answer(e, name));
});
