// Orígenes explícitos: Vercel sirve el frontend y reenvía /api al backend.
// No se abre CORS ni se confía en X-Forwarded-Host suministrado por el cliente.
export function origenValido(value) {
  try {
    const u = new URL(value.trim());
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password ||
        u.pathname !== '/' || u.search || u.hash) return null;
    return u.origin;
  } catch { return null; }
}
export function origenesPermitidos(env = process.env, host = '') {
  const raw = [env.PUBLIC_ORIGIN, env.PUBLIC_ORIGINS].filter(Boolean).join(',');
  const allowed = new Set(raw.split(',').map(origenValido).filter(Boolean));
  if (!allowed.size && env.NODE_ENV !== 'production') {
    const local = origenValido('http://' + host);
    if (local) allowed.add(local);
  }
  return allowed;
}
export function protegerApi(req, res, next) {
  if (!/^\/api(?:\/|$)/i.test(req.path)) return next();
  res.set('Cache-Control', 'private, no-store');
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  const site = req.get('sec-fetch-site');
  if ((origin && !origenesPermitidos(process.env, req.get('host')).has(origin)) ||
      site === 'cross-site' || site === 'same-site' ||
      (!origin && site && site !== 'none')) {
    return res.status(403).json({error:'Origen no permitido.'});
  }
  if (!req.is('application/json')) return res.status(415).json({error:'Usa JSON.'});
  next();
}
