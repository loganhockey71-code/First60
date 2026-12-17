import http from 'node:http';
import './build.mjs';
const worker=(await import('../dist/server/index.js')).default;
const index=process.argv.indexOf('--port');const port=Number(index>=0?process.argv[index+1]:process.env.PORT||4173);
http.createServer(async(req,res)=>{
 try{const out=await worker.fetch(new Request('http://localhost:'+port+req.url,{method:req.method}));res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()))}
 catch{res.writeHead(500);res.end('Preview unavailable')}
}).listen(port,'0.0.0.0',()=>console.log('First 60 preview on '+port));
