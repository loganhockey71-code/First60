const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const context=vm.createContext({console,Intl,Date,Math,localStorage:{getItem:()=>null},document:{createElement:()=>({getContext:()=>null})}});
for(const f of ['data','syracuse','roads','routing','status','pack','directions','diy'])vm.runInContext(fs.readFileSync('public/'+f+'.js','utf8'),context,{filename:f});
const fixtures=vm.runInContext('facilities',context);
assert.equal(vm.runInContext("scheduled(facilities[0],new Date('2026-12-17T03:00:00Z'))",context),true)
assert.equal(vm.runInContext("scheduled(facilities[0],new Date('2026-12-17T17:00:00Z'))",context),false)
assert.match(vm.runInContext("localStatus(facilities[0],new Date('2026-12-17T03:00:00Z')).label",context),/not confirmed/);
assert.match(vm.runInContext("called.warm={status:'open',time:new Date('2026-12-17T03:00:00Z').getTime()};localStatus(facilities[0],new Date('2026-12-17T03:30:00Z')).label",context),/not confirmed/);
assert.equal(vm.runInContext("shortestStreetRoute({lat:0,lon:0},facilities[0])",context),null);
for(const f of fixtures){context.destination=f;const r=vm.runInContext('shortestStreetRoute(facilities[0],destination)',context);assert.ok(r&&Number.isFinite(r.meters),f.id+' route')}
for(const asset of vm.runInContext('PACK_ASSETS',context)){assert.ok(fs.existsSync('public/'+asset),'cache asset '+asset)}
assert.equal(vm.runInContext('turnType(0,90)',context),'Turn right onto');
assert.equal(vm.runInContext('turnType(90,0)',context),'Turn left onto');
assert.equal(vm.runInContext('turnType(359,1)',context),'Continue onto');
for(const f of fixtures){context.destination=f;const r=vm.runInContext('shortestStreetRoute(facilities[0],destination)',context);assert.ok(r.steps.every(s=>Number.isFinite(s.entryBearing)&&Number.isFinite(s.exitBearing)&&s.meters>=0));}
const starts=['intake','upstate','stjoe','men','scc','heart'].map(id=>fixtures.find(f=>f.id===id));let routeCount=0;
for(const start of starts)for(const target of fixtures){context.start=start;context.destination=target;const path=vm.runInContext('shortestStreetRoute(start,destination)',context);assert.ok(path&&Number.isFinite(path.meters),start.id+' -> '+target.id);assert.ok(path.steps.every(s=>Number.isFinite(s.entryBearing)&&Number.isFinite(s.exitBearing)));routeCount++}
// Confirm each guide renders offline and no route depends on unavailable sensors.
vm.runInContext(`const main={innerHTML:''},esc=s=>String(s),$=()=>null;showDIY('')`,context);
assert.match(vm.runInContext('main.innerHTML',context),/Make a snow scoop/);
const guideIds=vm.runInContext('diyGuides.map(g=>g.id)',context);
for(const id of guideIds){context.guideId=id;vm.runInContext('showDIY(guideId)',context);const markup=vm.runInContext('main.innerHTML',context);assert.equal((markup.match(/<li>/g)||[]).length,3);assert.match(markup,/What you need/);assert.match(markup,/Stay safe/)}
vm.runInContext("currentPlan=shortestStreetRoute(facilities.find(f=>f.id==='stjoe'),facilities.find(f=>f.id==='upstate'));stepIndex=0",context);
assert.match(vm.runInContext('routeStepMarkup()',context),/Next step/);
assert.doesNotMatch(vm.runInContext('routeStepMarkup()',context),/compass|motion/i);
const ui=['app','survival','directions'].map(f=>fs.readFileSync('public/'+f+'.js','utf8')).join(' ');
assert.doesNotMatch(ui,/compass|requestCompassPermission/i);
assert.ok(vm.runInContext("PACK_ASSETS.includes('./diy.js')",context));
console.log('PASS: hours and expiry, '+routeCount+' landmark-to-facility routes, turn calculations, '+guideIds.length+' offline DIY guides, and complete cache asset inventory');

const footer=fs.readFileSync('public/index.html','utf8').match(/<footer>(.*?)<\/footer>/s)[1];assert.match(footer,/data-view="diy"/);console.log('PASS: DIY bottom navigation');

assert.equal(vm.runInContext("routeBlocked(facilities[0],new Date('2026-12-17T17:00:00Z'))",context),true);
assert.equal(vm.runInContext("called.warm={status:'open',time:new Date('2026-12-17T17:00:00Z').getTime()};routeBlocked(facilities[0],new Date('2026-12-17T17:15:00Z'))",context),false);
assert.equal(vm.runInContext("routeBlocked(facilities[0],new Date('2026-12-17T17:30:00Z'))",context),true);
assert.equal(vm.runInContext("called.warm={status:'full',time:new Date('2026-12-17T03:00:00Z').getTime()};routeBlocked(facilities[0],new Date('2026-12-17T03:05:00Z'))",context),true);
console.log('PASS: shelter route protection, phone confirmation and expiry');
