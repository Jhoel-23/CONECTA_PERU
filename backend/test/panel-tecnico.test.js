import test from 'node:test';
import assert from 'node:assert/strict';
import {renderPanel,urlPortal,panelTecnico} from '../src/public/panel-tecnico.js';
const env={NODE_ENV:'production',PUBLIC_ORIGIN:'https://api.example.com',PUBLIC_ORIGINS:'https://portal.example.com',FRONTEND_URL:'https://portal.example.com/'};
test('panel original adaptado y enlace portable',()=>{
 const h=renderPanel(env);assert.match(h,/Conecta Perú API/);assert.match(h,/SUNARP · FarmaCorp/);assert.match(h,/href="https:\/\/portal.example.com"/);assert.match(h,/fetch\('\/api\/salud'/);assert.doesNotMatch(h,/__NAV_PORTAL__|__HERO_PORTAL__|conecta-peru.onrender.com/);
});
test('no permite enlaces sin configurar ni orígenes ajenos',()=>{
 for(const url of ['', 'javascript:alert(1)','https://otro.example.com','https://portal.example.com/login','http://portal.example.com']){
  const e={...env,FRONTEND_URL:url};assert.equal(urlPortal(e),null);assert.match(renderPanel(e),/Portal web pendiente de configurar/);
 }
});
test('respuesta HTML privada de caché y sin secretos',()=>{
 const headers={};let body;const res={set(k,v){headers[k]=v;return this},type(v){headers.type=v;return this},send(v){body=v;return this}};
 panelTecnico({},res,e=>{throw e});assert.equal(headers.type,'html');assert.equal(headers['Cache-Control'],'no-store');assert.doesNotMatch(body,/DATABASE_URL|postgresql:\/\//);
});
