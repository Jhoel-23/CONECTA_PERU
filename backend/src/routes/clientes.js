import {Router} from 'express';import {crearIdentidad,perfiles} from '../global/identidad.js';
import {autenticar,roles} from '../middlewares/auth.js';
import {asincrono} from '../middlewares/error.js';
import {listarClientes,altaCliente} from '../controllers/clientes.js';
const r=Router();
// Solo administradores: evita exponer datos de ciudadanos a visitantes o empleados.
r.use(autenticar,roles('administrador'));
r.get('/',asincrono(listarClientes));
r.post('/',asincrono(altaCliente));
r.post('/personal',asincrono(async(req,res)=>{const id=await crearIdentidad(req.body,'sunarp',{rol:req.body.rol||'cliente',turno:req.body.turno||null});res.status(201).json({usuario:(await perfiles(id)).accesos.sunarp});}));
export default r;
