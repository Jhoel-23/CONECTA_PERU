import {autenticarEntidad} from '../global/identidad.js';import {HttpError} from '../utils/validaciones.js';
export const autenticar=autenticarEntidad('sunarp');
export const roles=(...permitidos)=>(req,res,next)=>permitidos.includes(req.usuario?.rol)?next():next(new HttpError(403,'No tienes permiso para esta operación.'));
