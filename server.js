const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {handle}=require('./lib/service');
const root=path.resolve('public');const types={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.json':'application/json;charset=utf-8','.webp':'image/webp','.jpeg':'image/jpeg','.jpg':'image/jpeg','.png':'image/png'};
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');
 try{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/api/event'){
   res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
   if(req.method!=='POST'){res.writeHead(405);return res.end(JSON.stringify({ok:false,error:'POST only'}));}
   let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>64000){res.writeHead(413);return res.end(JSON.stringify({ok:false,error:'Payload terlalu besar'}));}}
   let body;try{body=JSON.parse(raw)}catch{res.writeHead(400);return res.end(JSON.stringify({ok:false,error:'JSON tidak valid'}));}
   const r=await handle(body,req.headers.authorization,{local:true});res.writeHead(r.status);return res.end(JSON.stringify(r.body));
  }
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end();}
  const name=url.pathname==='/'?'/index.html':url.pathname==='/admin'?'/admin.html':url.pathname==='/admin/rekap'?'/reports.html':url.pathname==='/settings'?'/settings.html':decodeURIComponent(url.pathname);
  const target=path.resolve(root,'.'+name);if(!target.startsWith(root+path.sep)||!fs.existsSync(target)||!fs.statSync(target).isFile()){res.writeHead(404);return res.end('Not found');}
  res.setHeader('Content-Type',types[path.extname(target)]||'application/octet-stream');res.setHeader('Cache-Control','no-cache');if(req.method==='HEAD')return res.end();fs.createReadStream(target).pipe(res);
 }catch(e){res.writeHead(500);res.end('Server error');}
});
server.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('Bluewell: http://localhost:'+(process.env.PORT||3000)+' | Admin: /admin | Rekap: /admin/rekap | Settings: /settings | '+(process.env.GAS_URL?'GAS remote':'LOCAL DEMO storage (.local/state.json)')));
