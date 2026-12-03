import {db,query} from '../src/config/db.js';
import {central} from '../src/global/identidad.js';
import {db as farmaciaDb,query as farmaciaQuery} from '../src/farmacia/db.js';
const tablas=['usuarios_globales','sesiones_globales','sunarp_usuarios','sunarp_citas','sunarp_historial_estados','sunarp_pagos','farmacia_usuarios','farmacia_categorias','farmacia_productos','farmacia_lotes','farmacia_pedidos','farmacia_detalle_pedidos','farmacia_reservas','farmacia_pagos_comercio','farmacia_historial','farmacia_pedidos_delivery','farmacia_pagos_historicos'];
let pool;
try {
  pool=db();
  if (pool!==central()||pool!==farmaciaDb()) throw Error('Las entidades no comparten el pool.');
  const {rows:[info]}=await query('SELECT current_database() AS base_de_datos');
  console.log('Base:',info.base_de_datos,'| Pool compartido: OK');
  const {rows}=await query("SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name=ANY($1::text[])",[tablas]);
  const presentes=new Set(rows.map(r=>r.table_name));
  const reporte=[];
  for(const t of tablas){
    if(!presentes.has(t)){reporte.push({tabla:t,registros:'FALTA'});process.exitCode=1;continue;}
    const {rows:[r]}=await query(`SELECT count(*)::int AS registros FROM public.${t}`);
    reporte.push({tabla:t,registros:r.registros});
  }
  console.table(reporte);
  const catalogo=await farmaciaQuery(`SELECT p.id,COALESCE((SELECT sum(l.stock) FROM public.farmacia_lotes l WHERE l.producto_id=p.id AND l.vencimiento>CURRENT_DATE),0)::int stock FROM public.farmacia_productos p JOIN public.farmacia_categorias c ON c.id=p.categoria_id WHERE p.activo`);
  const citas=await query('SELECT id,estado,estado_pago,monto_calculado FROM public.sunarp_citas LIMIT 1');
  console.log('FarmaCorp catálogo: OK | productos activos:',catalogo.rowCount);
  console.log('SUNARP consulta de citas: OK | filas de muestra:',citas.rowCount);
  const {rows:triggers}=await query("SELECT tgname FROM pg_trigger WHERE tgrelid IN (to_regclass('public.sunarp_citas'),to_regclass('public.sunarp_pagos')) AND NOT tgisinternal ORDER BY tgname");
  console.log('Disparadores SUNARP:',triggers.map(t=>t.tgname).join(', '));
  const requeridos=['sunarp_c24_actualizar_verificacion','sunarp_c24_aplicar_pago','sunarp_c24_proteger_auditoria','sunarp_c24_proteger_solicitud','sunarp_c24_validar_pago'];
  const faltan=requeridos.filter(t=>!triggers.some(x=>x.tgname===t));
  if(faltan.length){console.error('Faltan disparadores:',faltan.join(', '));process.exitCode=1;}
  console.log('Diagnóstico de lectura finalizado. No se modificaron registros.');
} catch(e){console.error('Diagnóstico fallido. SQLSTATE:',e.code||e.name,'tabla:',e.table||'-','columna:',e.column||'-');process.exitCode=1;}
finally {if(pool)await pool.end();}
