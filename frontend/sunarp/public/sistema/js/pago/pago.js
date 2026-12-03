import { exigirRol } from '../auth/auth.js';
import { $, iniciarInterfaz, errorAmigable } from '../comun/ui.js';
import { api } from '../config/api.js';
import { formatearSoles } from '../registro/tarifario.js';
const u = exigirRol('cliente');
if (u) {
  iniciarInterfaz(u);
  const sel = $('registro'), tarjeta = $('form-tarjeta'), billetera = $('form-billetera');
  let activo = false, ocupado = false, actual = null, version = 0, completado = false;
  function mensaje(texto, tipo='info') { const el=$('mensaje-pago'); el.textContent=texto; el.className='mensaje mensaje--'+tipo; }
  function render() {
    const mostrar = activo && actual?.estado_pago==='pendiente' && !completado;
    const metodo=document.querySelector('input[name=metodo]:checked').value;
    tarjeta.hidden=!mostrar || metodo!=='tarjeta'; billetera.hidden=!mostrar || metodo!=='billetera';
    sel.disabled=ocupado;
    document.querySelectorAll('#form-tarjeta button, #form-billetera button, input[name=metodo]').forEach(e=>e.disabled=ocupado);
  }
  async function seleccionar() {
    const v=++version; actual=null; completado=false; $('ver-comprobante').hidden=true;
    $('resumen-monto').textContent='—'; $('resumen-paginas').textContent=''; mensaje(''); render();
    if(!sel.value) return;
    try {
      const {solicitud}=await api('/pasarela/solicitudes/'+encodeURIComponent(sel.value));
      if(v!==version)return;
      actual=solicitud;
      if(!actual || actual.estado_pago!=='pendiente') {mensaje('La solicitud no está pendiente o no está disponible.','error');return;}
      $('resumen-monto').textContent=formatearSoles(actual.monto_calculado);
      $('resumen-paginas').textContent=`${actual.paginas} página(s) · ${actual.codigo_seguimiento}`;
    } catch(e) {if(v===version)mensaje(errorAmigable(e),'error');}
    finally {if(v===version)render();}
  }
  async function iniciar() {
    try {
      const config=await api('/pasarela/configuracion'); activo=config.simuladorActivo===true;
      const aviso=$('estado-pasarela'); aviso.textContent=activo?'Modo académico: pagos simulados registrados en Neon. No se realizan cargos reales.':'Pago de prueba desactivado. Puedes pagar en caja.'; aviso.className='estado-pasarela estado-pasarela--'+(activo?'activo':'inactivo');
      const {solicitudes}=await api('/pasarela/pendientes');
      sel.replaceChildren(new Option('Selecciona una solicitud',''));
      for(const s of solicitudes)sel.add(new Option(`${s.codigo_seguimiento} — ${formatearSoles(s.monto_calculado)}`,s.id));
      const id=new URLSearchParams(location.search).get('id');
      if(id && solicitudes.some(s=>String(s.id)===id))sel.value=id;
      await seleccionar();
      if(!solicitudes.length)mensaje('No tienes solicitudes pendientes de pago.');
      else if(id&&!sel.value)mensaje('La solicitud del enlace no está pendiente o no pertenece a tu cuenta.','error');
    }catch(e){activo=false;render();mensaje(errorAmigable(e),'error');$('estado-pasarela').textContent='No se pudo comprobar la disponibilidad de la pasarela.';}
  }
  async function pagar(e) {
    e.preventDefault(); if(ocupado||!activo||completado||actual?.estado_pago!=='pendiente')return;
    const id=Number(actual.id); ocupado=true; render(); mensaje('Registrando operación académica…');
    try {
      const resultado=await api('/pasarela/demo',{method:'POST',body:{solicitudId:id}});
      if(resultado.aprobado!==true||!resultado.codigo)throw Error('No se confirmó la operación.');
      completado=true; actual.estado_pago='pagado';
      mensaje('Pago simulado registrado: '+resultado.codigo+'. Sin cargo real. Pendiente de revisión de caja.','exito');
      const a=$('ver-comprobante');a.href='comprobante.html?op='+encodeURIComponent(resultado.codigo);a.hidden=false;
      sel.options[sel.selectedIndex].disabled=true;
    }catch(e){mensaje(errorAmigable(e)+' Revisa Mis solicitudes antes de reintentar.','error');}
    finally{ocupado=false;render();}
  }
  tarjeta.addEventListener('submit',pagar); billetera.addEventListener('submit',pagar);
  sel.addEventListener('change',seleccionar); document.querySelectorAll('input[name=metodo]').forEach(el=>el.addEventListener('change',render));
  render(); iniciar();
}
