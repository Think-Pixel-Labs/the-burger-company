import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
// Dev/audit server: serves the repo with gzip, like GitHub Pages does.
const root = process.argv[2];
const port = Number(process.argv[3] || 8081); const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.json':'application/json','.xml':'application/xml','.webmanifest':'application/manifest+json','.txt':'text/plain','.ico':'image/x-icon'};
http.createServer((req,res)=>{ let p=decodeURIComponent(req.url.split('?')[0]); if(p.endsWith('/')) p+='index.html'; const f=path.join(root,p);
  if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);return res.end('nf');}
  const ext=path.extname(f); const h={'Content-Type':types[ext]||'application/octet-stream','Cache-Control':'max-age=600'}; let buf=fs.readFileSync(f);
  if(['.html','.css','.js','.json','.xml','.svg','.webmanifest','.txt'].includes(ext)){ h['Content-Encoding']='gzip'; buf=zlib.gzipSync(buf); }
  res.writeHead(200,h); res.end(buf); }).listen(port,()=>console.log('up on',port));
