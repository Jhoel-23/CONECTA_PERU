// Configuración de despliegue de Vercel. No interviene en npm run dev local.
// API_URL se configura por proyecto y entorno en Vercel, sin editar el código.
function obtenerOrigenApi() {
  const raw = process.env.API_URL?.trim();
  if (!raw) throw new Error('Falta API_URL en Environment Variables de Vercel.');
  let url;
  try { url = new URL(raw); }
  catch { throw new Error('API_URL debe ser una URL HTTPS válida.'); }
  if (url.protocol !== 'https:' || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error('API_URL debe contener solo el origen HTTPS del backend (sin /api ni credenciales).');
  }
  return url.origin;
}
const apiOrigin = obtenerOrigenApi();

export const config = {
  "framework": null,
  "installCommand": "npm run instalar",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": `${apiOrigin}/api/:path*`
    },
    {
      "source": "/sunarp",
      "destination": "/sunarp/index.html"
    },
    {
      "source": "/farmacia",
      "destination": "/farmacia/index.html"
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "X-Content-Type-Options",
          "value": "nosniff"
        },
        {
          "key": "X-Frame-Options",
          "value": "DENY"
        },
        {
          "key": "Referrer-Policy",
          "value": "same-origin"
        },
        {
          "key": "X-Robots-Tag",
          "value": "noindex, nofollow"
        }
      ]
    },
    {
      "source": "/api/:path*",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "private, no-store"
        }
      ]
    }
  ]
};
