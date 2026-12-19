import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const {sampleSquad,readSquad,rankPlayers}=vm.runInNewContext(readFileSync('web/scout.js','utf8')+';({sampleSquad,readSquad,rankPlayers})');
const pool=sampleSquad();
test('CSV and sample squad agree',()=>{
 assert.deepEqual(readSquad(readFileSync('web/players.csv','utf8')),pool);
 assert.throws(()=>readSquad('malformed'));
});
test('scout excludes reference, respects age, role and budget',()=>{
 const shortlist=rankPlayers(pool,pool[0],'High press',25,'Winger',30,'fit');
 assert.ok(shortlist.length);
 assert.ok(shortlist.every((p,i)=>p.role==='Winger'&&p.age<=30&&p.price<=25&&(!i||p.fit<=shortlist[i-1].fit)));
 assert.equal(rankPlayers(pool,pool[0],'Balanced',100,'Any',50,'similar').length,35);
});
test('identical profile scores 100',()=>{
 const twin={...pool[0],name:'Other'};
 const result=rankPlayers([...pool,twin],pool[0],'Counterattack',100,'Any',50,'similar');
 assert.equal(result[0].similar,100);
});
const {reserve,initial}=vm.runInNewContext(readFileSync('core/engine.js','utf8')+';({reserve,initial})',{crypto});
test('seat expiry boundary and stale confirmation',()=>{
 const state=initial('seat');
 reserve(state,{action:'hold',fan:'A'},0);
 const old={...state.holder};
 reserve(state,{action:'hold',fan:'B'},29999);
 assert.equal(state.holder.fan,'A');
 reserve(state,{action:'read'},30000);
 assert.equal(state.holder.fan,'B');
 assert.throws(()=>reserve(state,{...old,action:'confirm'},30001));
});
