import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {writeFileSync} from 'node:fs';
import {platform,arch} from 'node:os';
const port=Number(process.env.TEST_PORT||4781);
const server=spawn(process.execPath,['local.mjs'],{env:{...process.env,LAB_DB:':memory:',PORT:String(port)}});
server.stderr.pipe(process.stderr);
const base='http://127.0.0.1:'+port;
await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Server startup failed')})]);
test.after(()=>server.kill());
function lab(name){
  const session=crypto.randomUUID();
  return async data=>{
    const r=await fetch(base+'/api/'+name,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({session,...data})});
    return {...await r.json(),status:r.status};
  };
}
test('100 attempts, one seat and a deduplicated waitlist',async()=>{
  const call=lab('seat');
  const results=await Promise.all(Array.from({length:100},async(_,i)=>{
    const start=performance.now();
    const r=await call({action:'hold',fan:'ABCDEF'[i%6]});
    return {ms:+(performance.now()-start).toFixed(2),status:r.status,msg:r.msg};
  }));
  const times=results.map(r=>r.ms).sort((a,b)=>a-b);
  const winners=results.filter(r=>r.msg==='Hold granted').length;
  const stats={platform:platform()+' '+arch(),node:process.version,workload:'100 concurrent local HTTP requests, six fan IDs, SQLite in memory, single Node process',p50_ms:times[49],p95_ms:times[94],winners};
  assert.equal(winners,1);
  assert.ok(results.every(r=>r.status===200));
  const {state:s}=await call({action:'read'});
  assert.equal(s.queue.length,5);
  assert.equal((await call({action:'confirm',...s.holder,ticket:'invalid'})).status,409);
  const failed=await call({action:'fail',...s.holder});
  assert.equal(failed.state.holder.fan,s.queue[0]);
  const confirmed=await call({action:'confirm',...failed.state.holder});
  assert.equal(confirmed.state.sale.fan,s.queue[0]);
  assert.equal((await call({action:'hold',fan:'C'})).status,409);
  console.log(stats);
  writeFileSync('results/seat.json',JSON.stringify({...stats,results}));
});
test('24 retries, one receipt, refund and risk rules',async()=>{
  const call=lab('ledger'),p={action:'pay',id:'one',amount:50000};
  const responses=await Promise.all(Array.from({length:24},()=>call(p)));
  assert.equal(responses.filter(r=>r.msg==='Payment posted').length,1);
  assert.ok(responses.every(r=>r.wallet===150000&&r.club===50000&&r.balanced));
  assert.equal((await call({...p,amount:100})).status,409);
  assert.equal((await call({...p,id:'big',amount:120000})).status,409);
  const reverse={action:'refund',ref:p.id,id:'two',amount:p.amount};
  assert.equal((await call(reverse)).wallet,200000);
  assert.equal((await call({...reverse,id:'three'})).status,409);
});
test('LRU and expiry',async()=>{
  const call=lab('cache'),run=async command=>(await call({command})).msg;
  for(const k of 'abcde')await run('SET '+k+' 9');
  assert.equal(await run('GET a'),'9');
  assert.equal(await run('SET f 1 EX 1'),'OK · evicted b');
  await new Promise(r=>setTimeout(r,1100));
  assert.equal(await run('GET f'),'(nil)');
});
test('stream resumes after event 29',async()=>{
  const events=await (await fetch(base+'/api/match')).json();
  assert.equal(events.length,30);
  const body=await (await fetch(base+'/api/stream',{headers:{'Last-Event-ID':'29'}})).text();
  assert.deepEqual(JSON.parse(body.split('data: ')[1]),events.at(-1));
});
test('source zip and site assets',async()=>{
  for(const path of ['/','/matchday-kit.zip','/site.js','/style.css']){
    const response=await fetch(base+path);
    assert.equal(response.status,200);
    assert.ok((await response.arrayBuffer()).byteLength>1000);
  }
});


test('former penalty links reach the Arcade and trailing slash redirects work locally',async()=>{
 for(const path of ['/playground/penalty','/playground/penalty/','/arcade/penalty']){
  const r=await fetch(base+path);
  assert.equal(r.status,200);
  assert.equal(r.url,base+'/arcade/penalty/');
  assert.match(await r.text(),/data-game="penalty"/);
 }
});
