import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'dist');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png'};
http.createServer(async (req,res)=>{
  try {
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end('Method not allowed');return;}
    const url=new URL(req.url,'http://127.0.0.1:8080');
    const name=decodeURIComponent(url.pathname);
    const target=resolve(root,'.'+(name==='/'?'/index.html':name));
    if(!target.startsWith(root+sep)){res.writeHead(403);res.end('Forbidden');return;}
    const data=await readFile(target);
    res.writeHead(200,{'Content-Type':mime[extname(target)]||'application/octet-stream','Cache-Control':'no-cache','Content-Length':data.length});
    res.end(req.method==='HEAD'?undefined:data);
  } catch(_){res.writeHead(404);res.end('Not found');}
}).listen(8080,'127.0.0.1',()=>console.log('BenchCue: http://127.0.0.1:8080'));
