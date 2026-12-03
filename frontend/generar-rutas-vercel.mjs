import { cp, mkdir, rm, access, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = path.join(root, '.vercel', 'output');
const dist = path.join(root, 'dist');

// La variable se lee al compilar, no al importar el repositorio.
function origenApi(value) {
  if (!value?.trim()) throw new Error('Configura API_URL en Environment Variables de Vercel.');
  let url;
  try { url = new URL(value.trim()); }
  catch { throw new Error('API_URL debe ser una URL HTTPS válida.'); }
  if (url.protocol !== 'https:' || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error('API_URL debe contener solo el origen HTTPS, sin /api, credenciales ni parámetros.');
  }
  return url.origin;
}
const api = origenApi(process.env.API_URL);
for (const file of ['index.html', 'sunarp/index.html', 'farmacia/index.html', 'sistema/pago.html']) {
  await access(path.join(dist, file));
}
const config = {
  version: 3,
  routes: [
    { src: '/(.*)', headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin',
      'X-Robots-Tag': 'noindex, nofollow'
    }, continue: true },
    { src: '^/api(?:/.*)?$', headers: { 'Cache-Control': 'private, no-store' }, continue: true },
    { src: '^/api$', dest: `${api}/api` },
    { src: '^/api/(.*)$', dest: `${api}/api/$1` },
    { src: '^/$', dest: '/index.html' },
    { src: '^/sunarp/?$', dest: '/sunarp/index.html' },
    { src: '^/farmacia/?$', dest: '/farmacia/index.html' },
    { handle: 'filesystem' }
  ]
};
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(dist, path.join(out, 'static'), { recursive: true });
await writeFile(path.join(out, 'config.json'), JSON.stringify(config, null, 2) + '\n');
console.log('Vercel Build Output API v3: rutas y frontend listos. API: ' + api);
