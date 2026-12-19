import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
const files=path=>readFileSync('../website/'+path,'utf8');
const data=new Map();
const app=vm.runInNewContext(files('browser-engine.js')+';MatchdayLocal',{
 localStorage:{getItem:key=>data.get(key),setItem:(key,val)=>data.set(key,val)},
 crypto,navigator:{},setInterval,clearInterval
});
const post=(lab,action,args={})=>app.call(lab,{session:'local',action,...args});
test('GitHub Pages build is self-contained',()=>{
 const load=key=>JSON.parse(readFileSync('pages/'+key+'.json','utf8'));
 const routes=['','projects/','about/','experience/','source/','playground/','arcade/',
 ...load('projects').map(p=>'projects/'+p.id+'/'),...load('playground').map(p=>'playground/'+(p.slug||p.name.toLowerCase())+'/'),...load('arcade').map(p=>'arcade/'+p.slug+'/')];
 assert.equal(routes.length,24);
 for(const route of routes){
  const html=files(route+'index.html');
  assert.match(html,/browser-engine\.js/);
  for(const [,asset] of html.matchAll(/(?:href|src)="\/([^"#]*)/g))assert.ok(existsSync('../website/'+asset+(asset.endsWith('/')||!asset?'index.html':'')),asset);
 }
 for(const script of ['labs.js','match.js','stadium.js'])assert.doesNotMatch(files(script),/\/api\/|new EventSource/);
});
test('stadium queue and recovery',async()=>{
 await Promise.all(Array.from({length:8},(_,i)=>post('stadium','join',{seat:7,fan:'F'+i})));
 const {state}=await post('stadium','read');
 assert.equal(state.holds.length,1);assert.equal(state.queue.length,7);
 const token=state.holds[0].token;
 await post('stadium','authorize',{token});
 await post('stadium','settle',{token});
 assert.equal((await post('stadium','settle',{token})).state.sales.length,1);
});
test('seat, cache and ledger',async()=>{
 await Promise.all([...'ABCDEF'].map(fan=>post('seat','hold',{fan})));
 assert.equal((await post('seat','read')).state.queue.length,5);
 await post('cache','exec',{command:'SET match 2-1'});
 assert.equal((await post('cache','exec',{command:'GET match'})).msg,'2-1');
 const args={id:'ref-1',amount:50000};
 await post('ledger','pay',args);
 const receipt=await post('ledger','pay',args);
 assert.ok(receipt.balanced);assert.equal(receipt.wallet,150000);assert.equal(receipt.state.journal.length,1);
});
test('fixture playback resumes at next shot',async()=>{
 const event=await new Promise(resolve=>{
  const source=app.stream(29);
  source.onmessage=e=>{source.close();resolve(JSON.parse(e.data))};
 });
 assert.equal(event.seq,30);
});
