// Run the same Worker code with a small SQLite/D1 adapter.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import { Readable } from 'node:stream';
import worker from './worker/index.js';
const sqlite=new DatabaseSync(process.env.LAB_DB||'local.sqlite');
sqlite.exec(readFileSync('drizzle/0000_labs.sql','utf8'));
sqlite.exec('PRAGMA busy_timeout=5000');
const DB={prepare(sql){
  const query=sqlite.prepare(sql);
  return {bind(...args){
    return {
      first:async()=>query.get(...args),
      run:async()=>({meta:query.run(...args)})
    };
  }};
}};
http.createServer(async(req,res)=>{
  try{
    const body=[];
    for await (const chunk of req){body.push(chunk);if(Buffer.concat(body).length>2048){res.writeHead(413).end();return}}
    const request=new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,
      body:body.length?Buffer.concat(body):undefined});
    const response=await worker.fetch(request,{DB});
    const headers=Object.fromEntries(response.headers.entries());
    if(headers.location?.startsWith('http://localhost/'))headers.location=headers.location.slice('http://localhost'.length);
    res.writeHead(response.status,headers);
    if(!response.body||req.method==='HEAD'){res.end();return}
    const stream=Readable.fromWeb(response.body);
    res.on('close',()=>stream.destroy());
    stream.pipe(res);
  }catch(err){console.error(err);if(res.headersSent){res.destroy();return}res.writeHead(500).end('Request failed')}
}).listen(Number(process.argv.includes("--port")?process.argv[process.argv.indexOf("--port")+1]:process.env.PORT||4173),process.env.LAB_HOST||'127.0.0.1',()=>console.log('Matchday ready'));

