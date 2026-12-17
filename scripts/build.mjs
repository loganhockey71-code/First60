import fs from 'node:fs/promises';
const MIME={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',webmanifest:'application/manifest+json',txt:'text/plain; charset=utf-8'};
const assets={};
for(const name of await fs.readdir('public')){
 const ext=name.split('.').pop();if(!MIME[ext])throw Error('Unrecognized asset '+name);
 assets[name]=[MIME[ext],await fs.readFile('public/'+name,'utf8')];
}
await fs.rm('dist',{recursive:true,force:true});
await fs.mkdir('dist/server',{recursive:true});await fs.mkdir('dist/.openai',{recursive:true});
await fs.writeFile('dist/server/index.js','const ASSETS='+JSON.stringify(assets)+';\n'+await fs.readFile('worker/index.js','utf8'));
try{await fs.copyFile('.openai/hosting.json','dist/.openai/hosting.json')}catch(error){if(error.code!=='ENOENT')throw error}
console.log('Worker built with '+Object.keys(assets).length+' offline assets');
