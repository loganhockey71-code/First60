import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const {default:worker,weatherQuery}=await import('../dist/server/index.js');
const req=(p)=>new Request('https://first60.test'+p);
assert.equal(weatherQuery(new URL('https://first60.test/api/weather?zone=NYC067')),'zone=NYC067');
assert.equal(weatherQuery(new URL('https://first60.test/api/weather?point=43.0481,-76.1474')),null);
assert.equal(weatherQuery(new URL('https://first60.test/api/weather?point=99.0000,-76.1474')),null);
assert.equal(weatherQuery(new URL('https://first60.test/api/weather?url=https://example.com')),null);
for(const name of await fs.readdir('public')){
 const r=await worker.fetch(req('/'+name));assert.equal(r.status,200,name);
 assert.equal(await r.text(),await fs.readFile('public/'+name,'utf8'),name);
}
assert.equal((await worker.fetch(req('/missing'))).status,404);
assert.equal((await worker.fetch(req('/api/weather?url=https://example.com'))).status,400);
const saved=globalThis.fetch;let headers;
try{
 globalThis.fetch=async(url,opts)=>{headers=opts.headers;assert.match(url,/^https:\/\/api.weather.gov\/alerts\/active\?/);return new Response(JSON.stringify({features:[]}))};
 const valid=await worker.fetch(req('/api/weather?zone=NYC067'));assert.equal(valid.status,200);assert.deepEqual((await valid.json()).features,[]);assert.match(headers['User-Agent'],/First 60/);
 globalThis.fetch=async()=>new Response('Unavailable',{status:503});
 const bad=await worker.fetch(req('/api/weather?zone=NYZ018'));assert.equal(bad.status,503);assert.match((await bad.json()).error,/unavailable/i);
 globalThis.fetch=async()=>new Response(JSON.stringify({features:[],pagination:{next:'next'}}));
 assert.equal((await worker.fetch(req('/api/weather?point=43.0481,-76.1474'))).status,400);
 assert.equal((await worker.fetch(req('/api/weather?zone=NYZ018'))).status,503);
}finally{globalThis.fetch=saved}
console.log('PASS: weather proxy validation, official source headers, failure handling, and all static asset responses.');
