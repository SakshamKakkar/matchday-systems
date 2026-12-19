import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const dir=mkdtempSync(tmpdir()+'/stadium-'),workers=[],session=crypto.randomUUID();
async function boot(i){
 const worker=spawn(process.execPath,['local.mjs'],{env:{...process.env,PORT:String(4871+i),LAB_DB:dir+'/data.sqlite'}});
 workers.push(worker);worker.stderr.pipe(process.stderr);
 await Promise.race([once(worker.stdout,'data'),once(worker,'exit').then(()=>{throw Error('Could not start worker')})]);
}
async function stop(worker){if(worker.exitCode===null&&!worker.killed){const closed=once(worker,'exit');worker.kill();await closed}}
async function send(i,data){
 const start=performance.now();
 let retries=0;
 for(;;){
  const res=await fetch('http://127.0.0.1:'+(4871+i)+'/api/stadium',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({session,...data})});
  const body=await res.json();
  if(res.status===503&&retries<6){retries++;continue}
  assert.ok(res.ok,body.error);
  return {...body,retries,ms:+(performance.now()-start).toFixed(2)};
 }
}
try{
 await boot(0);await boot(1);
 const responses=await Promise.all(Array.from({length:100},(_,i)=>send(i%2,{action:'join',fan:'F'+i,seat:7})));
 const sample=await send(0,{action:'read'});
 assert.equal(sample.state.holds.length,1);assert.equal(sample.state.queue.length,99);
 const token=sample.state.holds[0].token;
 await send(0,{action:'authorize',token});await stop(workers[0]);
 const recover=await send(1,{action:'read'});assert.equal(recover.state.orders.length,1);
 const replay=await Promise.all(Array.from({length:20},()=>send(1,{action:'settle',token})));
 assert.ok(replay.every(r=>r.state.sales.length===1));
 assert.equal(new Set(replay.map(r=>r.state.sales[0].receipt)).size,1);
 const times=responses.map(r=>r.ms).sort((a,b)=>a-b);
 const report={environment:'Two local Node '+process.version+' processes, shared file-backed SQLite, loopback HTTP',clients:100,seatsContested:1,holds:sample.state.holds.length,waiting:sample.state.queue.length,p50_ms:times[49],p95_ms:times[94],retries:responses.reduce((s,r)=>s+r.retries,0),settlementAttemptsAfterShutdown:replay.length,uniqueReceipts:1};
 console.log(report);writeFileSync('results/stadium.json',JSON.stringify({...report,times},null,2));
}finally{await Promise.all(workers.map(stop));rmSync(dir,{recursive:true,force:true})}
