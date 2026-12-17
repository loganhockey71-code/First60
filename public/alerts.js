// Official NWS alerts for Onondaga County; no GPS coordinates are sent.
const weatherZones=['NYC067','NYZ018'],weatherStore='first60-nws-onondaga-v1',weatherMaxAge=6*60*1000;
let weatherNotifyMessage='',weatherRefreshMessage='';
let weatherState={kind:'checking',at:0,alerts:[]},weatherBusy=false,weatherLastTry=0;
function cleanAlerts(data,now=Date.now()){
 if(!data||!Array.isArray(data.features)||data.pagination?.next)throw Error('Invalid weather feed');
 return data.features.flatMap(f=>{
  const p=f.properties;if(!p||typeof p.event!=='string'||typeof p.expires!=='string'||!Number.isFinite(Date.parse(p.expires)))throw Error('Invalid alert');
  if(p.status!=='Actual'||p.messageType==='Cancel'||Date.parse(p.expires)<=now)return [];
  return [{id:String(f.id||p.id||p.event),event:p.event.slice(0,150),severity:String(p.severity||''),urgency:String(p.urgency||''),expires:p.expires,headline:String(p.headline||'').slice(0,500),instruction:String(p.instruction||'').slice(0,12000),area:String(p.areaDesc||'').slice(0,500)}];
 });
}
function alertAction(event){
 const e=event.toLowerCase();
 if(e.includes('tornado warning'))return {text:'Take cover in a sturdy building, lowest floor, away from windows.',guide:'tornado'};
 if(e.includes('tornado watch'))return {text:'Be ready to take cover. Keep weather alerts on.',guide:'tornado'};
 if(e.includes('flood'))return {text:'Move to higher ground if threatened. Never enter floodwater.',guide:'flood'};
 if(e.includes('thunderstorm')||e.includes('lightning'))return {text:'Get inside a sturdy building. Stay away from windows.',guide:'thunderstorm'};
 if(e.includes('winter')||e.includes('snow')||e.includes('blizzard')||e.includes('ice storm')||e.includes('cold')||e.includes('freeze')||e.includes('wind chill'))return {text:'Stay warm and avoid unnecessary travel.',guide:'winter'};
 if(e.includes('wind'))return {text:'Stay inside and away from windows. Avoid downed lines.',guide:'thunderstorm'};
 return {text:'Read the official alert and follow local instructions.',guide:null};
}
function mergeAlerts(groups){return [...new Map(groups.flat().map(a=>[a.id,a])).values()].sort((a,b)=>({Extreme:0,Severe:1,Moderate:2,Minor:3}[a.severity]??4)-({Extreme:0,Severe:1,Moderate:2,Minor:3}[b.severity]??4))}
function loadWeatherCache(){try{let x=JSON.parse(localStorage.getItem(weatherStore)||'null');if(x&&Number.isFinite(x.at)&&x.at<=Date.now()&&Array.isArray(x.alerts)){weatherState={kind:'cached',at:x.at,alerts:x.alerts.filter(a=>a&&typeof a.event==='string'&&Date.parse(a.expires)>Date.now())}}}catch{}}
loadWeatherCache();
function weatherTime(n){return new Date(n).toLocaleTimeString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})}
const officialNwsAlerts='https://forecast.weather.gov/showsigwx.php?warncounty=NYC067&warnzone=NYZ018';
function smsAlertUrl(){return /iPad|iPhone|iPod/.test(navigator.userAgent||'')?'sms:333111&body=ONONDAGA':'sms:333111?body=ONONDAGA'}
function smsAlertCard(){
 const smsUrl=smsAlertUrl();
 return '<section class="sms-alert-card"><h2>Get alerts when First 60 is closed</h2><p>New York State emergency texts · Onondaga County</p><div class="sms-instruction"><span>Text</span><strong>ONONDAGA</strong><span>to</span><strong>333111</strong></div><a class="primary full" href="'+smsUrl+'">Open text message</a><button class="secondary full" data-action="copy-alert-code">Copy ONONDAGA</button><p id="sms-copy-status" class="mini" role="status"></p><p class="mini">Send the message yourself to subscribe. Registration is free; carrier message and data rates may apply. Cell service required. No location access needed.</p><p class="mini">To stop, text STOP to 333111.</p><a href="https://www.dhses.ny.gov/emergency-alerts" target="_blank" rel="noopener">Official New York alert service</a></section>';
}
async function copyAlertCode(){const el=document.getElementById('sms-copy-status');if(!el)return;try{await navigator.clipboard.writeText('ONONDAGA');el.textContent='Copied ONONDAGA. Text it to 333111.'}catch{el.textContent='Type ONONDAGA in a text to 333111.'}}
function weatherNotificationControls(){
 const supported=typeof Notification!=='undefined'&&'serviceWorker' in navigator;
 const status=supported?Notification.permission:'unsupported';
 return '<details class="weather-settings"><summary>Emergency notifications</summary><p><strong>Browser notifications:</strong> work only while First 60 is open and connected. Use the official state text service for closed-app alerts.</p><a href="https://www.weather.gov/wrn/wea" target="_blank" rel="noopener">Official phone alert information</a><p>First 60 can check warnings only while open and connected.</p>'+(status==='default'?'<button class="secondary small-control" data-action="weather-notify">Enable open-app notifications</button>':status==='granted'?'<p>Open-app notifications allowed.</p>':status==='denied'?'<p>Browser notifications blocked. Change site permissions in your browser.</p>':'<p>Browser notifications unavailable on this device.</p>')+(weatherNotifyMessage?'<p role="status">'+esc(weatherNotifyMessage)+'</p>':'')+'</details>';
}
function severeWarning(a){return /warning/i.test(a.event)&&(a.severity==='Extreme'||a.severity==='Severe'||a.urgency==='Immediate')}
async function notifyWeather(alerts){
 if(typeof Notification==='undefined'||Notification.permission!=='granted'||!navigator.serviceWorker?.controller)return;
 let seen={};try{seen=JSON.parse(localStorage.getItem('first60-alert-notified-v1')||'{}')||{}}catch{}
 for(const id of Object.keys(seen))if(seen[id]<Date.now())delete seen[id];
 const registration=await navigator.serviceWorker.getRegistration();if(!registration)return;
 for(const a of alerts.filter(severeWarning)){
  if(seen[a.id]||Date.parse(a.expires)<=Date.now())continue;
  try{await registration.showNotification(a.event,{body:alertAction(a.event).text,tag:'first60-'+a.id,icon:'./icon.svg',data:{url:'./#home'}});seen[a.id]=Date.parse(a.expires);localStorage.setItem('first60-alert-notified-v1',JSON.stringify(seen))}catch{}
 }
}
async function enableWeatherNotifications(){
 try{if(typeof Notification==='undefined'||!('serviceWorker' in navigator))throw Error();const status=await Notification.requestPermission();weatherNotifyMessage=status==='granted'?'Allowed while First 60 is open.':'Notifications not allowed.';if(status==='granted'&&weatherState.kind==='live'&&navigator.onLine&&Date.now()-weatherState.at<weatherMaxAge)notifyWeather(weatherState.alerts).catch(()=>{});}
 catch{weatherNotifyMessage='Notifications unavailable. Use phone emergency alerts.'}updateWeather();
}
function weatherPanel(){const now=Date.now(),scope='Onondaga County',fresh=weatherState.kind==='live'&&navigator.onLine&&now-weatherState.at<weatherMaxAge,active=weatherState.alerts.filter(a=>Date.parse(a.expires)>now);let top=active.length?(fresh?'Weather alerts':'Saved alerts · not live'):(fresh?'No active alerts reported':weatherBusy?'Checking alerts…':'Live alerts unavailable');if(typeof view!=='undefined'&&view==='home'){return '<button class="home-alert '+(active.length?'home-alert-warning':'')+'" data-view="alerts"><span><strong>'+esc(active.length?(fresh?'Warning: ':'Saved warning: ')+active[0].event:top)+'</strong><small>'+esc(active.length?alertAction(active[0].event).text:'Onondaga County')+'</small></span><span class="home-alert-link">Alerts</span></button>'}let footer=fresh?'Checked '+weatherTime(weatherState.at)+' · '+scope:weatherState.at?'Last check '+weatherTime(weatherState.at)+' · Not current':scope+' · check official alerts';return '<section class="weather-panel '+(active.length?'weather-warning':'')+'"><div class="weather-top"><strong>'+esc(top)+'</strong><button class="secondary small-control" data-action="weather-refresh" '+(weatherBusy?'disabled':'')+'>Refresh</button></div>'+active.map(a=>{const action=alertAction(a.event);return '<div class="weather-event"><strong>'+esc(a.event)+'</strong><p>'+esc(action.text)+'</p>'+(action.guide?'<button class="secondary small-control" data-view="guide/'+action.guide+'">Safety steps</button>':'')+'<details><summary>Official warning</summary><p>'+esc(a.headline)+'</p><p class="official-instruction">'+esc(a.instruction||'Follow local emergency instructions.')+'</p><p>Area: '+esc(a.area)+' · Expires '+weatherTime(Date.parse(a.expires))+'</p></details></div>'}).join('')+(weatherRefreshMessage?'<p class="mini" role="status">'+esc(weatherRefreshMessage)+'</p>':'')+'<div class="weather-foot"><span>'+esc(footer)+'</span><a href="'+officialNwsAlerts+'" target="_blank" rel="noopener">Official county alerts (online)</a></div>'+weatherNotificationControls()+'</section>'}
function updateWeather(){const el=document.getElementById('weather-panel');if(el){const settingsOpen=el.querySelector('.weather-settings')?.open;el.innerHTML=weatherPanel();if(settingsOpen&&el.querySelector('.weather-settings'))el.querySelector('.weather-settings').open=true}const strip=document.getElementById('weather-urgent');if(strip){const active=weatherState.alerts.filter(a=>Date.parse(a.expires)>Date.now());const fresh=weatherState.kind==='live'&&navigator.onLine&&Date.now()-weatherState.at<weatherMaxAge;strip.innerHTML=!el&&active.length?'<button data-view="alerts">'+(fresh?'Weather warning: ':'Saved weather alert: ')+esc(active[0].event)+' · View</button>':'';strip.hidden=!!el||!active.length}}
async function requestAlertFeed(url,timeout=8500){
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),timeout);
 try{const r=await fetch(url,{headers:{Accept:'application/geo+json'},cache:'no-store',signal:ctl.signal});let data;try{data=await r.json()}catch{throw Error('Invalid response')}
 if(!r.ok){const e=Error('Weather feed unavailable');e.upstream=Number(data?.upstreamStatus||0);throw e}
 return cleanAlerts(data)
 }finally{clearTimeout(timer)}
}
async function fetchWeatherZone(zone){
 const q='zone='+encodeURIComponent(zone);
 try{return await requestAlertFeed('./api/weather?'+q)}
 catch(e){
  // Do not retry NWS when it actually returned a block/rate-limit/outage response.
  if(e.upstream)throw e;
  // If the hosting gateway itself is unavailable, use the same official NWS API directly.
  return requestAlertFeed('https://api.weather.gov/alerts/active?'+q)
 }
}
async function refreshWeather(force=false){
 if(weatherBusy)return;
 if(!navigator.onLine){weatherState.kind='cached';weatherRefreshMessage='Offline. Live alerts need a connection.';updateWeather();return}
 if(Date.now()-weatherLastTry<(force?30000:2*60*1000)){if(force){weatherRefreshMessage='Please wait up to 30 seconds before checking again.';updateWeather()}return}
 weatherLastTry=Date.now();weatherRefreshMessage='';weatherBusy=true;updateWeather();
 try{
  const requests=weatherZones.map(fetchWeatherZone);
  const settled=await Promise.allSettled(requests),successful=settled.filter(x=>x.status==='fulfilled').map(x=>x.value);
  if(successful.length===requests.length){
   weatherState={kind:'live',at:Date.now(),alerts:mergeAlerts(successful)};
   try{localStorage.setItem(weatherStore,JSON.stringify(weatherState))}catch{}
   notifyWeather(weatherState.alerts).catch(()=>{});
  }else{weatherState={...weatherState,kind:'cached',alerts:mergeAlerts([weatherState.alerts,...successful])};weatherRefreshMessage='Check the official county alerts link if the live feed cannot connect.'}
 }catch{weatherState.kind='cached';weatherRefreshMessage='Check official county alerts.'}
 finally{weatherBusy=false;updateWeather()}
}
function initWeather(){refreshWeather();setInterval(()=>{if(!document.hidden){updateWeather();refreshWeather()}},30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateWeather();refreshWeather()}});window.addEventListener('online',()=>refreshWeather(true));window.addEventListener('offline',()=>{weatherState.kind='cached';updateWeather()})}
