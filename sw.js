// Офлайн-кэш оболочки. Перед выкладкой поднять SHELL; новый файл — дописать в SHELL_FILES.
const SHELL = 'veterok-shell-v1';
const SHELL_FILES = [
  './', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'css/app.css',
  'js/main.js', 'js/breath-core.js', 'js/mic.js', 'js/scene.js', 'js/sail.js', 'js/rhythm.js',
  'js/sound.js', 'js/store.js', 'js/i18n.js',
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
});
