import test from 'node:test';
import assert from 'node:assert/strict';
import { origenValido, origenesPermitidos } from '../src/middlewares/origen.js';
import { app } from '../src/app.js';
test('Orígenes explícitos, normalización y rechazo de comodines',()=>{
  assert.equal(origenValido('https://conecta-peru.onrender.com/'),'https://conecta-peru.onrender.com');
  assert.equal(origenValido('*'),null);
  assert.equal(origenValido('https://example.test/api'),null);
  assert.equal(origenValido('https://example.test@evil.test'),null);
  assert.deepEqual([...origenesPermitidos({NODE_ENV:'production',PUBLIC_ORIGIN:'https://conecta-peru.onrender.com/',PUBLIC_ORIGINS:'https://demo.vercel.app, *'})],['https://conecta-peru.onrender.com','https://demo.vercel.app']);
  assert.equal(origenesPermitidos({NODE_ENV:'production'},'evil.test').size,0);
});
test('HTTP API_ONLY: health, origen permitido y bloqueo de escrituras externas',async()=>{
  const old={...process.env};
  Object.assign(process.env,{NODE_ENV:'production',API_ONLY:'true',PUBLIC_ORIGIN:'https://conecta-peru.onrender.com',PUBLIC_ORIGINS:'https://demo.vercel.app'});
  const server=app.listen(0,'127.0.0.1'); await new Promise(r=>server.once('listening',r));
  const base='http://127.0.0.1:'+server.address().port;
  try {
    const home=await fetch(base+'/');assert.equal(home.status,200);assert.match(home.headers.get('content-type'),/text\/html/);assert.match(await home.text(),/Conecta Perú API/);
    assert.equal((await fetch(base+'/api/salud')).status,200);
    assert.equal((await fetch(base+'/farmacia/')).status,404);
    const post=(origin,site='same-origin',type='application/json')=>fetch(base+'/api/global/logout',{method:'POST',headers:{Origin:origin,'Sec-Fetch-Site':site,'Content-Type':type},body:'{}'});
    for(const domain of ['https://demo.vercel.app','https://conecta-peru.onrender.com']){
      const r=await post(domain);assert.equal(r.status,200);assert.match(r.headers.get('set-cookie'),/HttpOnly/i);assert.match(r.headers.get('set-cookie'),/Secure/i);assert.match(r.headers.get('set-cookie'),/SameSite=Strict/i);assert.match(r.headers.get('cache-control'),/no-store/);
    }
    assert.equal((await post('https://evil.test')).status,403);
    assert.equal((await post('https://demo.vercel.app','cross-site')).status,403);
    assert.equal((await post('https://demo.vercel.app','same-origin','text/plain')).status,415);
  }finally{for(const k of Object.keys(process.env))if(!(k in old))delete process.env[k];Object.assign(process.env,old);server.closeAllConnections();await new Promise(r=>server.close(r));}
});
