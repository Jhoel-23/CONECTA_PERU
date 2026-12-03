import {validarNuevoCliente} from '../utils/clientes.js';import {listarClientes} from '../repositories/usuarios.js';import {crearIdentidad,perfiles} from '../global/identidad.js';
export async function crearClienteAdministrado(datos){const d=validarNuevoCliente(datos);const id=await crearIdentidad(d,'sunarp');return (await perfiles(id)).accesos.sunarp;}
export const obtenerClientes=()=>listarClientes();
