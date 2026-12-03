import 'dotenv/config';
import pg from 'pg';
let pool;
// Una única instancia por proceso para todas las entidades. No se envía
// search_path en el mensaje de arranque (incompatible con algunos poolers).
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url || url.includes('USUARIO:CONTRASENA')) {
    throw Object.assign(new Error('Configura DATABASE_URL en backend/.env'), {status:503});
  }
  if (!pool) {
    pool = new pg.Pool({
      connectionString: url,
      ssl: process.env.DB_SSL === 'false' ? false : {rejectUnauthorized:true},
      max: 10,
      connectionTimeoutMillis: 8000,
      idleTimeoutMillis: 30000
    });
    pool.on('error', e => console.error('[NEON] Conexión inactiva:', e.code || e.name));
  }
  return pool;
}
export const query = (sql,args=[]) => db().query(sql,args);
