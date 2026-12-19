function json(data,status=200){
  return Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
}
async function mutate(db,lab,p) {
  if(typeof p?.session!=='string'||!(/^[a-f0-9-]{36}$/).test(p.session))return json({error:'Invalid sandbox'},400);
  const id=lab+'-'+p.session;
  for(let attempt=0;attempt<12;attempt++){
    const current=await db.prepare('SELECT rev,body FROM labs WHERE id=?').bind(id).first();
    const now=Date.now();
    const before=current?.body;
    const s=before?JSON.parse(before):lab==="stadium"?newSale():initial(lab);
    let msg;
    try{
      msg=({seat:reserve,ledger:pay,cache,stadium})[lab](s,p,now);
    }catch(err){return json({error:err.message},409)}
    const body=JSON.stringify(s);
    let rev=current?.rev||0;
    if(body!==before){
      const result=current?
        await db.prepare('UPDATE labs SET body=?,rev=rev+1 WHERE id=? AND rev=?').bind(body,id,rev).run():
        await db.prepare('INSERT OR IGNORE INTO labs(id,rev,body) VALUES(?,1,?)').bind(id,body).run();
      if(!result.meta.changes){
        await new Promise(resolve=>setTimeout(resolve,Math.random()*20));
        continue;
      }
      rev++;
    }
    return json({state:s,now,rev,msg,...(lab==='ledger'?reconcile(s):{})});
  }
  return json({error:'Busy. Retry this operation.'},503);
}
async function handle(request,env){
  const url=new URL(request.url),path=url.pathname;
  if(['/playground/penalty','/playground/penalty/'].includes(path))return Response.redirect(new URL('/arcade/penalty/',url).href,308);
  if(path==='/api/stream')return streamMatch(request,url);
  if(path==='/api/match')return json(fixture);
  if(['/api/seat','/api/cache','/api/ledger','/api/stadium'].includes(path)){
    if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Send JSON'},400);
    const text=await request.text();
    if(text.length>2048)return json({error:'Request too large'},413);
    let p;
    try{p=JSON.parse(text)}catch{return json({error:'Invalid JSON'},400)}
    return mutate(env.DB,path.slice(5),p);
  }
  if(!path.endsWith('/') && assets[path+'/index.html']){
    url.pathname+='/';
    return Response.redirect(url.toString(),308);
  }
  const asset=assets[path.endsWith('/')?path+'index.html':path];
  if(!asset && path==='/Saksham_Off_Product.pdf')return Response.redirect('https://www.linkedin.com/in/sakshamkakkar/',302);
  if(!asset)return new Response('Not found',{status:404});
  const headers={'Content-Type':asset[0],'X-Content-Type-Options':'nosniff'};
  if(path.endsWith('.zip'))headers['Content-Disposition']='attachment; filename="matchday-kit.zip"';
  return new Response(Uint8Array.from(atob(asset[1]),ch=>ch.charCodeAt(0)),{headers});
}
export default {fetch:handle};

