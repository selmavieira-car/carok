// Guarda os arquivos do CarOK no celular para ele abrir sem internet.
const VERSAO = 'carok-1.0.1';
const ARQUIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'estilo.css', 'app.js', 'leitor.js', 'avisos.json',
  'logo.webp', 'icone-192.png', 'icone-512.png', 'icone-mascara-512.png', 'apple-touch-icon.png',
  'atkinson-hyperlegible-latin-400-normal.woff2', 'atkinson-hyperlegible-latin-700-normal.woff2',
  'pdf.min.mjs', 'pdf.worker.min.mjs', 'notificacao_exemplo.pdf'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Primeiro tenta a internet (para pegar atualizações); sem internet, usa o que está guardado.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
