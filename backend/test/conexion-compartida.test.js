import test from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import {db,query} from '../src/config/db.js';
import {central,q,transaction} from '../src/global/identidad.js';
import {db as farDb,query as farQuery,tx} from '../src/farmacia/db.js';
import {app} from '../src/app.js';

test('Un pool compartido, sin search_path de arranque; endpoints y transacciones simulados',async()=>{
 process.env.DATABASE_URL='postgresql://test:test@localhost/test';
 const pool=db();
 assert.equal(pool,central());assert.equal(pool,farDb());
 assert.equal(pool.options.options,undefined);
 const seen=[];const orig=pg.Pool.prototype.query,origC=pg.Pool.prototype.connect;
 const rows=a=>({rows:a,rowCount:a.length});
 const fake=async(sql,args=[])=>{seen.push(sql);assert.equal(pool.options.options,undefined);if(sql.includes('FROM public.farmacia_productos'))return rows([{id:1,stock:20}]);if(sql.includes('FROM public.farmacia_categorias'))return rows([{id:1,nombre:'Demo'}]);if(sql.includes('FROM public.sunarp_citas'))return rows([{id:1}]);return rows([]);};
 pg.Pool.prototype.query=function(...a){assert.equal(this,pool);return fake(...a)};
 pg.Pool.prototype.connect=async function(){assert.equal(this,pool);return {query:fake,release(){}}};
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 try{
  const base='http://127.0.0.1:'+server.address().port;
  for(const [endpoint,id] of [['/api/farmacia/productos',1],['/api/farmacia/categorias',1]]){const r=await fetch(base+endpoint);assert.equal(r.status,200);assert.equal((await r.json())[0].id,id);}
  await query('SELECT id FROM public.sunarp_citas');await q('SELECT id FROM public.usuarios_globales');await farQuery('SELECT id FROM public.farmacia_pedidos');
  await tx(async c=>c.query('INSERT simulated farmacia'));await transaction(async c=>c.query('INSERT simulated identidad'));
  await assert.rejects(tx(async()=>{throw Error('simulated failure')}),/simulated failure/);
  assert.ok(seen.includes('ROLLBACK'));assert.ok(seen.includes('COMMIT'));
 }finally{pg.Pool.prototype.query=orig;pg.Pool.prototype.connect=origC;server.closeAllConnections();await new Promise(r=>server.close(r));await pool.end();}
});
