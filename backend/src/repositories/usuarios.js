import {query} from '../config/db.js';
const PUBLICOS='id,nombre,correo,rol,turno,dni';
export async function porId(id){const r=await query(`SELECT ${PUBLICOS} FROM public.sunarp_usuarios WHERE id=$1`,[id]);return r.rows[0]||null;}

// Datos administrativos mínimos: jamás devolver hashes de contraseñas.
export async function listarClientes(){
 const r=await query(`SELECT id,nombre,correo,rol,dni,fecha_registro
 FROM public.sunarp_usuarios WHERE rol='cliente' ORDER BY id DESC LIMIT 100`);
 return r.rows;
}
