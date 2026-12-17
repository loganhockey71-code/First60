const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
let storage={},now=Date.now();const ctx=vm.createContext({console,Date,localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v},navigator:{onLine:true},esc:s=>String(s),document:{getElementById:()=>null},setTimeout,clearTimeout,AbortController});
vm.runInContext(fs.readFileSync('public/alerts.js','utf8'),ctx);
ctx.sample={features:[{id:'a',properties:{event:'Tornado Warning',status:'Actual',messageType:'Alert',severity:'Extreme',urgency:'Immediate',expires:new Date(now+3600000).toISOString(),headline:'Test fixture',instruction:'Take cover',areaDesc:'Onondaga'}}]};
assert.equal(vm.runInContext('cleanAlerts(sample).length',ctx),1);
assert.equal(vm.runInContext('alertAction("Tornado Warning").guide',ctx),'tornado');
assert.equal(vm.runInContext('alertAction("Flash Flood Warning").guide',ctx),'flood');
assert.equal(vm.runInContext('cleanAlerts(sample, Date.now()+7200000).length',ctx),0);
assert.throws(()=>vm.runInContext('cleanAlerts({})',ctx));
vm.runInContext('weatherState={kind:"cached",at:Date.now(),alerts:cleanAlerts(sample)}',ctx);
assert.match(vm.runInContext('weatherPanel()',ctx),/Saved alerts · not live/);
vm.runInContext('weatherState={kind:"cached",at:Date.now(),alerts:[]}',ctx);
assert.match(vm.runInContext('weatherPanel()',ctx),/Live alerts unavailable/);
assert.doesNotMatch(vm.runInContext('weatherPanel()',ctx),/No active alerts reported/);
vm.runInContext('weatherState.kind="live"',ctx);
assert.match(vm.runInContext('weatherPanel()',ctx),/No active alerts reported/);
ctx.navigator.onLine=false;assert.match(vm.runInContext('weatherPanel()',ctx),/Live alerts unavailable/);
assert.equal(vm.runInContext('severeWarning(cleanAlerts(sample)[0])',ctx),true);
assert.equal(vm.runInContext('severeWarning({event:"Tornado Watch",severity:"Severe",urgency:"Immediate"})',ctx),false);
assert.match(vm.runInContext('weatherPanel()',ctx),/Official county alerts/);
assert.match(vm.runInContext('smsAlertCard()',ctx),/sms:333111\?body=ONONDAGA/);
assert.match(vm.runInContext('smsAlertCard()',ctx),/carrier message and data rates may apply/);
assert.match(vm.runInContext('smsAlertCard()',ctx),/No location access needed/);
assert.match(vm.runInContext('weatherPanel()',ctx),/only while First 60 is open/);
console.log('PASS: alert parsing, tornado/flood actions, expiry, cached warning, offline and unknown states.');

const fixture={features:[]};const requests=[];
ctx.navigator.onLine=true;
ctx.fetch=async url=>{requests.push(url);if(url.startsWith('./api/'))throw Error('Gateway unreachable');return {ok:true,json:async()=>fixture}};
(async()=>{
 const data=await vm.runInContext("fetchWeatherZone('NYC067')",ctx);assert.equal(data.length,0);assert.deepEqual(requests,['./api/weather?zone=NYC067','https://api.weather.gov/alerts/active?zone=NYC067']);
 requests.length=0;ctx.fetch=async url=>{requests.push(url);return {ok:false,json:async()=>({upstreamStatus:429})}};
 await assert.rejects(vm.runInContext("fetchWeatherZone('NYC067')",ctx));assert.equal(requests.length,1);
 console.log('PASS: SMS instructions, carrier caveat, and direct official-feed fallback without retrying rate-limited NWS requests.');
})().catch(e=>{console.error(e);process.exitCode=1})
