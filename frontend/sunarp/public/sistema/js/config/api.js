import {API_BASE_URL} from './api-entorno.js';
export async function api(ruta,{method='GET',body}={}){const r=await fetch(API_BASE_URL+ruta,{method,headers:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Error HTTP '+r.status);return d;}
