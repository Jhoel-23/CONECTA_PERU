import { API_BASE_URL } from '../config/api-entorno.js';
let actual=null;try{const r=await fetch(API_BASE_URL+'/auth/me');if(r.ok)actual=(await r.json()).usuario}catch{}
// La sesión real vive en cookie HttpOnly; los roles siempre se verifican en backend.
export function rutaInicioSegunRol(rol){return {cliente:'registro.html',empleado:'panel.html',administrador:'panel.html',cajero:'caja.html'}[rol]||'/';}
export function obtenerSesion(){return actual;}
export function exigirSesion(roles=[]){if(!actual){location.replace('/sistema/login.html');return null}if(roles.length&&!roles.includes(actual.rol)){location.replace('/');return null}return actual;}
export const exigirRol=(...roles)=>exigirSesion(roles);
export async function cerrarSesion(){const r=await fetch('/api/global/logout',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok){alert('No se pudo cerrar la sesión. Reintenta.');return}actual=null;location.href='/';}
async function enviar(ruta,body){const r=await fetch(API_BASE_URL+'/auth/'+ruta,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json();if(r.status===401)return null;if(!r.ok)throw Error(d.error);return d.usuario;}
export async function iniciarSesion(correo,password){actual=await enviar('login',{correo,password});return actual;}
export async function registrarUsuario(nombre,correo,password){return enviar('registro',{nombre,correo,password});}
