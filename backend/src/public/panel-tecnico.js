import { readFileSync } from 'node:fs';
import { origenValido, origenesPermitidos } from '../middlewares/origen.js';
const plantilla = readFileSync(new URL('./panel.html', import.meta.url), 'utf8');
// La dirección del portal se configura en Render; no hay dominios fijos.
export function urlPortal(env = process.env) {
  const url = origenValido(env.FRONTEND_URL || '');
  if (!url || (env.NODE_ENV === 'production' && !url.startsWith('https://'))) return null;
  if (!origenesPermitidos(env).has(url)) return null;
  return url;
}
export function renderPanel(env = process.env) {
  const url = urlPortal(env);
  // URL.origin validado; además se escapa para usarlo como atributo HTML.
  const href = url?.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const nav = href ? `<a class="portal" href="${href}" target="_blank" rel="noopener noreferrer">Abrir portal ↗</a>` : '';
  const hero = href ? `<a class="btn primary" href="${href}" target="_blank" rel="noopener noreferrer">Acceder al portal ↗</a>` : '<span class="btn ghost">Portal web pendiente de configurar</span>';
  return plantilla.replace('__NAV_PORTAL__',()=>nav).replace('__HERO_PORTAL__',()=>hero);
}
export function panelTecnico(_req,res,next) {
  try { res.set('Cache-Control','no-store'); res.set('X-Robots-Tag','noindex, nofollow'); res.type('html').send(renderPanel()); }
  catch (err) { next(err); }
}
