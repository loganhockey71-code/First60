// Accept only fixed NWS alerts queries; never proxy arbitrary destinations.
const validZones = new Set(['NYC067','NYZ018']);
const cache = new Map();
const headers = {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers})}
export function weatherQuery(url){
 const zone=url.searchParams.get('zone');
 if(url.searchParams.size!==1)return null;
 if(zone&&validZones.has(zone))return 'zone='+zone;
 return null;
}
async function fetchAlerts(query){
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),6500);
 try{
  const res=await fetch('https://api.weather.gov/alerts/active?'+query,{headers:{'User-Agent':'First 60 Emergency Resources (https://first60-emergency.creoa-9160.chatgpt.site/)','Accept':'application/geo+json'},signal:ctl.signal});
  if(!res.ok)return {error:'Official National Weather Service feed unavailable',upstreamStatus:res.status};
  const data=await res.json();
  if(!Array.isArray(data?.features)||data.pagination?.next)return {error:'Incomplete or invalid official feed'};
  return {type:'FeatureCollection',features:data.features.map(f=>({id:f.id,properties:f.properties}))};
 } catch(e){return {error:'Official National Weather Service connection failed'}}finally{clearTimeout(timer)}
}
export async function handleWeather(url){
 const query=weatherQuery(url);if(!query)return json({error:'Invalid weather area'},400);
 // Cache only completed public zone JSON, not cross-request promises (Worker I/O).
 const hit=cache.get(query);
 if(hit&&Date.now()-hit.at<30000)return json(hit.data,hit.data.error?503:200);
 const result=await fetchAlerts(query);
 cache.set(query,{at:Date.now(),data:result});
 return json(result,result.error?503:200);

}
export default {async fetch(request){
 const url=new URL(request.url);if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
 if(url.pathname==='/api/weather')return handleWeather(url);
 const key=url.pathname==='/'?'index.html':url.pathname.slice(1),asset=ASSETS[key];
 if(!asset||!Object.hasOwn(ASSETS,key))return new Response('Not found',{status:404});
 return new Response(request.method==='HEAD'?null:asset[1],{headers:{'Content-Type':asset[0],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Permissions-Policy':'accelerometer=(self), gyroscope=(self), magnetometer=(self), geolocation=(self), camera=(self)'}});
}};
