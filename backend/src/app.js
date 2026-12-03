import 'dotenv/config';import express from 'express';import path from 'node:path';import {fileURLToPath} from 'node:url';
import servicios from './routes/servicios.js';import solicitudes from './routes/solicitudes.js';import gestion from './routes/gestion.js';import caja from './routes/caja.js';import pasarela from './routes/pasarela.js';import comprobantes from './routes/comprobantes.js';import clientes from './routes/clientes.js';import farmacia from './farmacia/routes.js';import {global,authRoutes} from './global/routes.js';import {sesion} from './global/identidad.js';import {errores} from './middlewares/error.js';
const root=fileURLToPath(new URL('../../',import.meta.url));const app=express();app.disable('x-powered-by');
// La API conserva sus permisos y cookies. Vercel usa rutas /api del mismo origen.
import {protegerApi} from './middlewares/origen.js';
import {panelTecnico} from './public/panel-tecnico.js';
app.use((req,res,next)=>{res.set('X-Content-Type-Options','nosniff');res.set('Referrer-Policy','same-origin');res.set('X-Frame-Options','DENY');next();});
app.use(protegerApi);app.use(express.json({limit:'64kb'}));
app.get('/api/salud',(_r,res)=>res.json({ok:true,servicio:'Conecta Perú'}));app.get('/api/sunarp/salud',(_r,res)=>res.json({ok:true,servicio:'SUNARP'}));
app.use('/api/global',global);app.use('/api/sunarp/auth',authRoutes('sunarp'));app.use('/api/farmacia/auth',authRoutes('farmacia'));
for(const [p,r] of Object.entries({servicios,solicitudes,gestion,caja,pasarela,comprobantes,clientes}))app.use('/api/sunarp/'+p,r);app.use('/api/farmacia',farmacia);
app.use('/api',(_r,res)=>res.status(404).json({error:'Ruta inexistente.'}));
// En Render, API_ONLY=true evita publicar el frontend. En local se conserva el modo integrado.
app.use((req,res,next)=>{
  if(process.env.API_ONLY!=='true')return next();
  if(req.method==='GET' && req.path==='/')return panelTecnico(req,res,next);
  return res.status(404).json({error:'Ruta inexistente en el servidor API.'});
});
app.use(async(req,res,next)=>{const entity=/^\/(sunarp|sistema)(?:\/|$)/.test(req.path)?'sunarp':/^\/farmacia(?:\/|$)/.test(req.path)?'farmacia':null;const page= !path.extname(req.path)||req.path.endsWith('.html');if(!entity||!page||!req.headers.cookie?.includes('conecta_sid='))return next();try{const u=await sesion(req);if(!u.accesos[entity])return res.status(403).send('Tu cuenta no tiene acceso a esta entidad. <a href="/">Volver al portal</a>');next()}catch(e){if(e.status===401)return next();next(e)}});
const sun=path.join(root,'frontend/sunarp/dist');const far=path.join(root,'frontend/farmacia/dist');app.use('/sunarp',express.static(sun));app.use('/sistema',express.static(path.join(sun,'sistema')));app.use('/assets',express.static(path.join(sun,'assets')));app.use('/farmacia',express.static(far));app.use('/',express.static(path.join(root,'frontend/portal')));app.use((_r,res)=>res.status(404).send('Página no encontrada. <a href="/">Ir al portal</a>'));app.use(errores);export {app};
