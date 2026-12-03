import { cp, mkdir, rm, access, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('.', import.meta.url));
const out = path.join(root, 'dist');
const sun = path.join(root, 'sunarp', 'dist');
const far = path.join(root, 'farmacia', 'dist');
const portal = path.join(root, 'portal');
// Fallar antes de tocar la salida si falta alguna compilación.
for (const f of [path.join(portal,'index.html'),path.join(portal,'portal.js'),path.join(portal,'portal.css'),path.join(sun,'index.html'),path.join(sun,'sistema','pago.html'),path.join(sun,'assets'),path.join(far,'index.html')]) await access(f);
await rm(out,{recursive:true,force:true});
await mkdir(out,{recursive:true});
// Solo archivos públicos; jamás copiar .env, SQL, ni el backend.
for (const name of ['index.html','portal.js','portal.css']) await cp(path.join(portal,name),path.join(out,name));
await cp(sun,path.join(out,'sunarp'),{recursive:true});
await cp(far,path.join(out,'farmacia'),{recursive:true});
// Alias históricos que usa SUNARP en los enlaces absolutos.
await cp(path.join(sun,'sistema'),path.join(out,'sistema'),{recursive:true});
await cp(path.join(sun,'assets'),path.join(out,'assets'),{recursive:true});
await writeFile(path.join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
console.log('Conecta Perú: frontend estático preparado en frontend/dist');
