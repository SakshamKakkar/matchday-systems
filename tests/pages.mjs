import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import worker from '../worker/index.js';

const get=path=>worker.fetch(new Request(new URL(path,'https://example.test')),{});
const readData=key=>JSON.parse(readFileSync('pages/'+key+'.json','utf8'));
const main=['/','/projects/','/source/','/experience/','/about/','/playground/','/arcade/'];
const routes=[...main,...readData('arcade').map(p=>'/arcade/'+p.slug+'/'),...readData('projects').map(p=>'/projects/'+p.id+'/'),
 ...readData('playground').map(p=>'/playground/'+(p.slug||p.name.toLowerCase())+'/')];

test('24 independently addressable pages, distinct titles and one active menu item each',async()=>{
 const titles=new Set(),targets=new Set();
 for(const path of routes){
   const r=await get(path);
   assert.equal(r.status,200,path);
   assert.match(r.headers.get('content-type'),/text\/html/);
   const html=await r.text();
   assert.doesNotMatch(html,/@@[A-Z]+@@/);
   assert.equal(html.match(/<h1>/g)?.length,1,path);
   assert.equal(html.match(/aria-current="page"/g)?.length,1,path);
   const section=path==='/'?'/':'/'+path.split('/')[1]+'/';
   assert.ok(html.includes('href="'+section+'" aria-current="page"'),path);
   titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
   for(const [,target] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g))targets.add(target);
   if(path.length>1)assert.equal((await get(path.slice(0,-1))).status,308);
 }
 assert.equal(titles.size,24);
 assert.equal(routes.length,24);
 for(const path of routes)assert.ok(targets.has(path),path);
 for(const target of targets){
   const r=await get(target);
   assert.ok(r.ok || (target.endsWith('.pdf') && r.status===302),target);
 }
 assert.equal((await get('/projects/not-found/')).status,404);
});
test('PDF unchanged when supplied with the local build',async()=>{
 const file='web/Saksham_Off_Product.pdf';
 const response=await get('/Saksham_Off_Product.pdf');
 if(existsSync(file))assert.deepEqual(Buffer.from(await response.arrayBuffer()),readFileSync(file));
 else assert.equal(response.headers.get('location'),'https://www.linkedin.com/in/sakshamkakkar/');
});
const cases=vm.runInNewContext(readFileSync('web/cases.js','utf8')+';({priceImpact,stressImpact,bestRoute,floorEdges})');
test('paywall break-even and baseline',()=>{
 const proposal=cases.priceImpact(85,6.5);
 assert.equal(proposal.change,4500);
 assert.equal(cases.priceImpact(100,5).change,0);
 assert.ok(Math.abs(cases.priceImpact(85,proposal.breakEven).change)<1e-6);
});
test('percentage points and provision coverage',()=>{
 assert.equal(cases.stressImpact(0,100).provision,0);
 assert.equal(cases.stressImpact(1,60).provision,60);
});
test('shortest route changes with a closed corridor',()=>{
 const {bestRoute,floorEdges}=cases;
 assert.equal(bestRoute(floorEdges,0,4).distance,42);
 assert.equal(bestRoute(floorEdges.filter(([a,b])=>a!==1||b!==5),0,4).distance,62);
 assert.equal(bestRoute([],0,4),null);
});

test('games have separate pages, a single Arcade tab and no engineering demo cards',async()=>{
 const shelf=await (await get('/arcade/')).text();
 const labs=await (await get('/playground/')).text();
 for(const g of readData('arcade')){
  const path='/arcade/'+g.slug+'/';
  assert.ok(shelf.includes('href="'+path+'"'));
  assert.ok(!labs.includes('href="'+path+'"'));
  const game=await (await get(path)).text();
  assert.match(game,/href="\/arcade\/" aria-current="page"/);
  assert.ok(game.includes('data-game="'+g.slug+'"'));
 }
});
test('Kit Pairs deals six pairs, and personal bests respect the scoring direction',()=>{
 const data=new Map();
 const localStorage={getItem:k=>data.get(k),setItem:(k,n)=>data.set(k,n)};
 const arc=vm.runInNewContext(readFileSync('web/arcade.js','utf8')+';({shuffledDeck,saveRecord,bestRecord})',{localStorage});
 for(let i=0;i<50;i++)assert.deepEqual([...arc.shuffledDeck()].sort(),[0,0,1,1,2,2,3,3,4,4,5,5]);
 for(const n of [12,8,14,10]){arc.saveRecord('kits-best',n,true);arc.saveRecord('pass-best',n)}
 assert.equal(arc.bestRecord('kits-best'),8);
 assert.equal(arc.bestRecord('pass-best'),14);
});

const cup=vm.runInNewContext(readFileSync('web/cup.js','utf8')+';({cupStep,cupTable,cupDraw,cupClubs})');
test('each club faces a distinct semi-final opponent and a finalist from the other tie',()=>{
 assert.equal(cup.cupClubs.length,4);
 for(let id=0;id<4;id++){
  for(const n of [0,.9]){
   const d=cup.cupDraw(id,()=>n);
   assert.equal(new Set([id,d.other,...d.pair]).size,4);
   assert.equal(d.finalist,d.pair[n===0?0:1]);
  }
 }
});
test('Club Cup scores only between the posts, rebounds on boards and limits striker movement',()=>{
 for(const [x,vx,side] of [[759,360,'home'],[1,-360,'away']]){
  for(const y of [80,210,350]){
   const s=cup.cupTable();
   Object.assign(s.ball,{x,y,vx});
   assert.equal(cup.cupStep(s,s.home,false),y===210?side:'post');
   if(y!==210)assert.ok(s.ball.vx*vx<0);
  }
 }
 const s=cup.cupTable();
 for(let i=0;i<180;i++)cup.cupStep(s,{x:800,y:-200},true);
 assert.equal(s.home.x,364);
 assert.equal(s.home.y,32);
 assert.ok(s.away.x>=396);
});
test('striker impact drives a moving ball and a stalled ball restarts',()=>{
 const s=cup.cupTable();
 s.ball.x=s.home.x+49;
 assert.equal(cup.cupStep(s,{x:350,y:210},false),'kick');
 assert.ok(s.ball.vx>0);
 const slow=cup.cupTable();
 for(let i=0;i<95;i++)cup.cupStep(slow,slow.home,false);
 assert.ok(Math.abs(slow.ball.vx)>200);
});
test('arcade awards 15 stars at the five best-score thresholds',()=>{
 const {starCount}=vm.runInNewContext(readFileSync('web/arcade.js','utf8')+';({starCount})');
 for(const [key,levels] of [['bins-best',[0,100,400,700]],['cup-best',[0,1,2,3]],['kits-best',[0,24,13,9]],['pen-best',[0,1,3,5]],['pass-best',[0,1,3,5]]]){
  levels.forEach((n,i)=>assert.equal(starCount(key,n),i));
 }
});
test('effects require a gesture and mute stops new sound sources',()=>{
 const events={},store=new Map(),button={setAttribute(){}};
 let count=0;
 const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
 const node=()=>({connect(n){return n},disconnect(){},gain:param,Q:{},frequency:param,start(){count++}});
 class AudioContext{
  sampleRate=8000;currentTime=0;
  createGain=node;createBiquadFilter=node;createBufferSource=node;
  createBuffer(){return {getChannelData:()=>new Float32Array(15000)}}
 }
 const document={querySelector:()=>button,addEventListener:(name,handler)=>events[name]=handler};
 const localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 const audio=vm.runInNewContext(readFileSync('web/effects.js','utf8')+';stadiumAudio',{window:{AudioContext},document,localStorage});
 audio.wire();audio.play('kick');assert.equal(count,0);
 events.pointerdown();
 for(const sound of ['kick','crowd','flip','whistle','post','miss','clap','tap']){
  const before=count;audio.play(sound);assert.ok(count>before);
 }
 const before=count;
 button.onclick();audio.play('crowd');assert.equal(count,before);
 assert.equal(store.get('arcade-audio'),'off');
 button.onclick();assert.ok(count>before);
});

const bins=vm.runInNewContext(readFileSync('web/top-bins.js','utf8')+';({fkSetup,fkDemoPlan,fkPoint,fkBlock,fkJudge,fkAward})');
test('Arcade opens the playable free kick directly with one audio switch and all five games',async()=>{
 for(const path of ['/arcade/','/arcade/top-bins/']){
  const html=await (await get(path)).text();
  assert.ok(html.includes('id="gameBoard" data-game="top-bins"'));
  assert.equal(html.match(/id="audioSwitch"/g).length,1);
  assert.equal(html.match(/data-stars=/g).length>=5,true);
  assert.ok(html.includes('/top-bins.js'));
 }
});
test('all 20 free kick demos clear the wall and bend onto target within player steering limits',()=>{
 for(let mode=0;mode<4;mode++)for(let round=0;round<5;round++){
  const set=bins.fkSetup(mode,round),demo=bins.fkDemoPlan(set);
  assert.ok(Math.abs(demo.bend)<=2.2);
  const u=9.15/set.dist;
  const at=f=>bins.fkPoint(set,demo,f,demo.bend*f*f);
  assert.ok(!bins.fkBlock(set,at(u),u));
  assert.equal(bins.fkJudge(set,at(1),set.side*1.98),'Bullseye!');
 }
});
test('Top Bins counts saves, blocks, posts, misses, goals and target bonuses',()=>{
 const set=bins.fkSetup(0,0);
 assert.ok(bins.fkBlock(set,{x:set.wall,z:1.3},.4));
 assert.equal(bins.fkAward('Blocked'),0);
 for(const [x,z,verdict,points] of [[-4,1,'Wide',0],[3.65,1,'Off the post',0],[0,2.47,'Crossbar',0],[0,2.9,'Over the bar',0],[0,1,'Saved',0],[2.85,.8,'Goal!',100],[2.91,1.88,'Bullseye!',200]]){
  const result=bins.fkJudge(set,{x,z},0);
  assert.equal(result,verdict);assert.equal(bins.fkAward(result),points);
 }
});
test('extra flight time raises the arc while wind and manual spin shift horizontal position',()=>{
 const set=bins.fkSetup(0,0),shot={x:1,height:2,speed:98};
 assert.ok(bins.fkPoint(set,{...shot,speed:72},.5).z>bins.fkPoint(set,shot,.5).z);
 assert.ok(bins.fkPoint({...set,wind:5},shot,1).x>1);
 assert.equal(bins.fkPoint(set,shot,1,-.5).x,.5);
});
