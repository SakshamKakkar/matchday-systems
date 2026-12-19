import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const get=(files,names)=>vm.runInNewContext(files.map(name=>readFileSync(name,'utf8')).join('\n')+'\n;({'+names+'})',{crypto});
const {detectBlobs,visionTracker}=get(['web/vision.js'],'detectBlobs,visionTracker');
const {sampleSquad,trainingData,embedPlayer,scoutModels}=get(['web/scout.js','web/pro.js'],'sampleSquad,trainingData,embedPlayer,scoutModels');
const {newSale,stadium}=get(['core/stadium.js'],'newSale,stadium');

test('PitchVision segments teams, rejects noise and reconnects after one missing frame',()=>{
 const colours=[[210,9,10],[18,40,220],[233,235,10]];
 function sample(delta){
  const data=new Uint8ClampedArray(320*180*4);
  function blob(x,y,n,team){
    for(let j=y;j<y+n;j++)for(let i=x;i<x+n;i++)data.set(colours[team],(320*j+i)*4);
  }
  blob(5,9,1,0);blob(24+delta,28,7,0);blob(240-delta,51,7,1);blob(160,90,3,2);
  return detectBlobs(data,320,180,colours,20);
 }
 const track=visionTracker(),first=track(sample(0));
 assert.equal(first.length,3);
 assert.equal(new Set(first.map(t=>t.team)).size,3);
 track(sample(5));
 assert.equal(track([]).length,0);
 const found=track(sample(15));
 for(const tr of first)assert.equal(found.find(o=>o.team===tr.team).id,tr.id);
 assert.equal(found.find(o=>o.team===1).vx,5);
});
test('ScoutIQ Pro embeds eleven features and reports holdout error only',()=>{
 const m=scoutModels(),pool=sampleSquad(),holdout=trainingData().slice(480);
 assert.equal(holdout.length,120);
 for(const p of pool){
   assert.equal(embedPlayer(p).length,11);
   const {fee,rating}=m.predict(p);
   assert.ok(Number.isFinite(fee)&&fee>0&&rating<=100&&rating>=0);
 }
 for(const [index,field,label] of [[0,'fee','fee'],[1,'rating','next']]){
   const err=holdout.reduce((s,p)=>s+Math.abs(m.predict(p)[field]-p[label]),0)/120;
   assert.equal(m.mae[index],err);
 }
});
test('StadiumOS enforces admission limits and rejects expired tokens',()=>{
 const sale=newSale();
 for(const [i,seat] of [1,1,2,3,4,5].entries())stadium(sale,{action:'join',fan:'F'+i,seat},0);
 assert.equal(sale.holds.length,4);
 assert.equal(sale.queue.length,2);
 const token=sale.holds[0].token;
 stadium(sale,{action:'read'},45000);
 assert.equal(sale.holds.length,2);
 assert.equal(sale.holds[0].fan,'F1');
 assert.throws(()=>stadium(sale,{action:'authorize',token},45001),/expired/);
 assert.equal(sale.orders.length,0);
});
