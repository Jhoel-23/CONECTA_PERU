import 'dotenv/config';
import crypto from 'node:crypto';import bcrypt from 'bcryptjs';import {db} from '../config/db.js';
const err=(status,message)=>Object.assign(new Error(message),{status});
export const central=db;
export const q=(s,a=[])=>central().query(s,a);
export async function transaction(fn){const c=await central().connect();let destruir=false;try{await c.query('BEGIN');const r=await fn(c);await c.query('COMMIT');return r}catch(e){try{await c.query('ROLLBACK')}catch{destruir=true}throw e}finally{c.release(destruir)}}
export const normalize=v=>String(v??'').trim().toLowerCase();
export function validarRegistro(d){const nombre=String(d.nombre??'').trim(),correo=normalize(d.correo??d.email),password=d.password??d.clave,dni=String(d.dni??'').trim()||null;if(nombre.length<3||nombre.length>120||correo.length>120||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)||typeof password!=='string'||password.length<10||Buffer.byteLength(password,'utf8')>72||dni&&!/^\d{8}$/.test(dni))throw err(400,'Nombre, correo, DNI opcional de 8 dígitos y contraseña de 10 a 72 bytes válidos.');return {nombre,correo,password,dni};}
export const entidades=origen=>origen==='global'?['sunarp','farmacia']:['sunarp','farmacia'].includes(origen)?[origen]:[];
export async function crearIdentidad(d,origen,{rol='cliente',turno=null}={}){const v=validarRegistro(d);const es=entidades(origen);if(!es.length||!['cliente','administrador','empleado','cajero'].includes(rol)||origen==='global'&&rol!=='cliente')throw err(400,'Rol u origen inválido.');if(turno&&!['manana','tarde','noche-madrugada'].includes(turno))throw err(400,'Turno inválido.');const hash=await bcrypt.hash(v.password,12);return transaction(async c=>{await c.query('SELECT pg_advisory_xact_lock(hashtext($1))',[v.correo]);const e=(await c.query('SELECT origen FROM public.usuarios_globales WHERE correo=$1',[v.correo])).rows;if(e.some(x=>x.origen==='global'||x.origen===origen)||origen==='global'&&e.length)throw err(409,'Correo ya registrado. Ingresa con tu cuenta existente; no se vinculan cuentas sin autorización.');const ids={sunarp:null,farmacia:null};for(const entidad of es){const r=await c.query(`INSERT INTO public.${entidad}_usuarios(nombre,correo,contrasena,rol,dni,turno) VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,[v.nombre,v.correo,'SSO-DESHABILITADO-'+crypto.randomUUID(),rol,v.dni,turno]);ids[entidad]=r.rows[0].id;}const id=crypto.randomUUID();await c.query('INSERT INTO public.usuarios_globales(id,correo,clave_hash,origen,sunarp_id,farmacia_id) VALUES($1,$2,$3,$4,$5,$6)',[id,v.correo,hash,origen,ids.sunarp,ids.farmacia]);return id;});}
export async function perfiles(id){const r=(await q(`SELECT i.id,i.correo,i.origen,s.id s_id,s.nombre s_nombre,s.correo s_correo,s.rol s_rol,s.turno s_turno,s.dni s_dni,f.id f_id,f.nombre f_nombre,f.correo f_correo,f.rol f_rol,f.turno f_turno,f.dni f_dni FROM public.usuarios_globales i LEFT JOIN public.sunarp_usuarios s ON s.id=i.sunarp_id LEFT JOIN public.farmacia_usuarios f ON f.id=i.farmacia_id WHERE i.id=$1 AND i.activo`,[id])).rows[0];if(!r)return null;const accesos={};for(const [ent,p] of [['sunarp','s'],['farmacia','f']])if(r[p+'_id']!=null)accesos[ent]={id:r[p+'_id'],nombre:r[p+'_nombre'],correo:r[p+'_correo'],email:r[p+'_correo'],rol:r[p+'_rol'],turno:r[p+'_turno'],dni:r[p+'_dni']};return {id:r.id,correo:r.correo,origen:r.origen,accesos,nombre:accesos.sunarp?.nombre||accesos.farmacia?.nombre};}
const huella=t=>crypto.createHash('sha256').update(t).digest('hex');const cookieName='conecta_sid';const cookieOptions=()=>({httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',path:'/'});
function token(req){const m=(req.headers.cookie||'').match(/(?:^|;\s*)conecta_sid=([a-f0-9]{64})(?:;|$)/);return m?.[1];}
export async function abrirSesion(req,res,id){const old=token(req),t=crypto.randomBytes(32).toString('hex');await transaction(async c=>{if(old)await c.query('DELETE FROM public.sesiones_globales WHERE huella=$1',[huella(old)]);await c.query('DELETE FROM public.sesiones_globales WHERE expira<=now()');await c.query("INSERT INTO public.sesiones_globales(huella,usuario_id,expira) VALUES($1,$2,now()+interval '4 hours')",[huella(t),id]);});res.cookie(cookieName,t,{...cookieOptions(),maxAge:14400000});return perfiles(id);}
export async function cerrarSesion(req,res){const t=token(req);if(t)await q('DELETE FROM public.sesiones_globales WHERE huella=$1',[huella(t)]);res.clearCookie(cookieName,cookieOptions());}
export async function sesion(req){const t=token(req);if(!t)throw err(401,'Inicia sesión.');const r=(await q('SELECT usuario_id FROM public.sesiones_globales WHERE huella=$1 AND expira>now()',[huella(t)])).rows[0];if(!r)throw err(401,'Sesión vencida.');const u=await perfiles(r.usuario_id);if(!u)throw err(401,'Cuenta no disponible.');return u;}
export function autenticarEntidad(entidad){return async(req,res,next)=>{try{const g=await sesion(req);const u=g.accesos[entidad];if(!u)throw err(403,'No tienes acceso a esta entidad.');req.usuario=u;req.user=u;req.identidad=g;next()}catch(e){next(e)}}}
export async function entrar(d,origen){const correo=normalize(d.correo??d.email),password=d.password??d.clave;if(correo.length>120||typeof password!=='string'||Buffer.byteLength(password,'utf8')>72)throw err(401,'Credenciales incorrectas.');const rs=(await q('SELECT id,origen,clave_hash,sunarp_id,farmacia_id FROM public.usuarios_globales WHERE correo=$1 AND activo',[correo])).rows;const candidatos=rs.filter(x=>origen==='global'||x[origen+'_id']!=null).filter(x=>!d.entidad||origen!=='global'||x[d.entidad+'_id']!=null);const matches=[];for(const x of candidatos)if(await bcrypt.compare(password,x.clave_hash))matches.push(x);if(!matches.length)throw err(401,'Credenciales incorrectas o cuenta sin acceso.');if(matches.length>1)throw err(409,'Hay dos cuentas independientes con esas credenciales. Selecciona SUNARP o FARMACIA en el acceso global.');return matches[0].id;}

// La identidad de la sesión es la única que puede cambiar su contraseña.
export async function cambiarClave(req,res){
 const u=await sesion(req);
 const {actual,nueva,confirmacion}=req.body||{};
 if(typeof actual!=='string'||!actual.length||Buffer.byteLength(actual,'utf8')>72||typeof nueva!=='string'||nueva.length<10||Buffer.byteLength(nueva,'utf8')>72||nueva!==confirmacion)throw err(400,'Ingresa la clave actual y confirma una nueva de al menos 10 caracteres y máximo 72 bytes.');
 await transaction(async c=>{
  const {rows}=await c.query('SELECT clave_hash FROM public.usuarios_globales WHERE id=$1 AND activo FOR UPDATE',[u.id]);
  if(!rows[0])throw err(401,'Cuenta no disponible.');
  if(!await bcrypt.compare(actual,rows[0].clave_hash))throw err(400,'La contraseña actual es incorrecta.');
  if(await bcrypt.compare(nueva,rows[0].clave_hash))throw err(400,'La nueva contraseña debe ser diferente de la actual.');
  const hash=await bcrypt.hash(nueva,12);
  await c.query('UPDATE public.usuarios_globales SET clave_hash=$1 WHERE id=$2',[hash,u.id]);
  await c.query('DELETE FROM public.sesiones_globales WHERE usuario_id=$1',[u.id]);
 });
 res.clearCookie(cookieName,cookieOptions());
}

// Edita únicamente los perfiles locales vinculados a la identidad autenticada.
export async function cambiarNombre(req){
 const u=await sesion(req);
 const raw=req.body?.nombre;
 if(typeof raw!=='string'||/[\x00-\x1f\x7f-\x9f]/u.test(raw))throw err(400,'Ingresa un nombre válido.');
 const nombre=raw.trim().replace(/ +/g,' ');
 if([...nombre].length<3||[...nombre].length>120)throw err(400,'El nombre debe tener entre 3 y 120 caracteres.');
 await transaction(async c=>{
  const {rows}=await c.query('SELECT sunarp_id,farmacia_id FROM public.usuarios_globales WHERE id=$1 AND activo FOR UPDATE',[u.id]);
  const cuenta=rows[0];
  if(!cuenta)throw err(401,'Cuenta no disponible.');
  if(cuenta.sunarp_id==null&&cuenta.farmacia_id==null)throw err(403,'No tienes perfiles habilitados.');
  for(const entidad of ['sunarp','farmacia']){
   const id=cuenta[entidad+'_id'];
   if(id==null)continue;
   const r=await c.query(`UPDATE public.${entidad}_usuarios SET nombre=$1 WHERE id=$2`,[nombre,id]);
   if(r.rowCount!==1)throw err(409,'No se encontró el perfil vinculado. No se guardaron cambios.');
  }
 });
 return perfiles(u.id);
}

// Completa el DNI faltante sin reemplazar datos existentes ni vincular otras cuentas.
export async function registrarDni(req){
 const u=await sesion(req);
 const raw=req.body?.dni;
 if(typeof raw!=='string'||!/^\d{8}$/.test(raw.trim())||raw.trim()==='00000000')throw err(400,'Ingresa un DNI válido de 8 dígitos.');
 const dni=raw.trim();
 await transaction(async c=>{
  const {rows}=await c.query('SELECT sunarp_id,farmacia_id FROM public.usuarios_globales WHERE id=$1 AND activo FOR UPDATE',[u.id]);
  const cuenta=rows[0];
  if(!cuenta)throw err(401,'Cuenta no disponible.');
  const perfilesLocales=[];
  for(const entidad of ['sunarp','farmacia']){
   const id=cuenta[entidad+'_id'];if(id==null)continue;
   const r=await c.query(`SELECT id,rol,dni FROM public.${entidad}_usuarios WHERE id=$1 FOR UPDATE`,[id]);
   if(r.rows.length!==1)throw err(409,'No se encontró el perfil vinculado.');
   if(r.rows[0].rol!=='cliente')throw err(403,'Solo los clientes pueden completar su DNI desde el perfil.');
   perfilesLocales.push({entidad,id,dni:String(r.rows[0].dni??'').trim()});
  }
  if(!perfilesLocales.length)throw err(403,'No tienes perfiles de cliente habilitados.');
  if(perfilesLocales.some(p=>p.dni&&p.dni!==dni))throw err(409,'Ya existe un DNI diferente en tu cuenta. Solicita una revisión al administrador.');
  const faltantes=perfilesLocales.filter(p=>!p.dni);
  if(!faltantes.length)throw err(409,'Tu DNI ya está registrado.');
  for(const p of faltantes){
   const r=await c.query(`UPDATE public.${p.entidad}_usuarios SET dni=$1 WHERE id=$2 AND rol='cliente' AND (dni IS NULL OR btrim(dni)='')`,[dni,p.id]);
   if(r.rowCount!==1)throw err(409,'El perfil cambió durante la operación. Intenta nuevamente.');
  }
 });
 return perfiles(u.id);
}
