// Servidor del Hub Discover Naviback para Railway. Sin dependencias.
// Sirve las dos páginas del hub en abierto: sin usuario ni contraseña, a pedido del cliente (2026-12-15).
// Quien tenga el link puede verlo; noindex evita que los buscadores lo listen.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 8080;

const loadPage = filename => {
  const body = fs.readFileSync(path.join(__dirname, 'public', filename));
  const etag = '"' + crypto.createHash('sha256').update(body).digest('hex').slice(0, 16) + '"';
  return { body, etag };
};
const INDEX = loadPage('index.html');
const RESULTS = loadPage('resultados.html');
const PAGES = new Map([
  ['/', INDEX], ['/index.html', INDEX],
  ['/resultados', RESULTS], ['/resultados.html', RESULTS],
]);

const HEADERS = {
  'Content-Security-Policy': [
    "default-src 'none'",
    "script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/",
    "style-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/ https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://server.arcgisonline.com https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/",
    "connect-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000',
};


http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }
  if (req.headers['x-forwarded-proto'] === 'http') {   // Railway: forzar HTTPS
    res.writeHead(301, { Location: 'https://' + req.headers.host + (req.url || '/') }); return res.end();
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, HEADERS); return res.end(); }
  const page = PAGES.get(url);
  if (!page) { res.writeHead(404, { ...HEADERS, 'Content-Type': 'text/plain' }); return res.end('No encontrado'); }
  if (req.headers['if-none-match'] === page.etag) { res.writeHead(304, { ...HEADERS, ETag: page.etag }); return res.end(); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', ETag: page.etag });
  res.end(req.method === 'HEAD' ? undefined : page.body);
}).listen(PORT, () => console.log('Hub Discover Naviback en puerto ' + PORT));
