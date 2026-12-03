import {db} from '../config/db.js';
export {db,query} from '../config/db.js';
export async function tx(fn){
  const c=await db().connect();
  let destruir=false;
  try {await c.query('BEGIN');const r=await fn(c);await c.query('COMMIT');return r;}
  catch(e){try{await c.query('ROLLBACK');}catch{destruir=true;}throw e;}
  finally{c.release(destruir);}
}
