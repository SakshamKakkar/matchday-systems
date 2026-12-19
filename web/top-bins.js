// Positions are metres. The camera looks down the kick line from behind the ball.
const fkClamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
function fkSetup(mode,round){
 const side=[1,-1,1,-1,1][round];
 return {mode,round,dist:[23,25,21,26,24][round],side,
  wall:-side*[.83,.62,.32,.13,.5][round],
  wind:[0,5,-7,9][mode]*[1,-1,.75,1,-1][round],
  target:[2.91*side,[1.88,1.68,.7,1.93,1.42][round]]};
}
function fkPoint(set,shot,u,drift=0){
 const duration=set.dist/(shot.speed/3.6),time=duration*u;
 const g=9.81,climb=shot.height-.11+g*duration*duration*.5;
 const gust=set.mode===3?1.1*Math.sin(Math.PI*u)*set.side:0;
 return {x:shot.x*u+.17*set.wind*time*time+drift+gust*u*u,
  z:.11+climb*u-.5*g*time*time,d:u*set.dist};
}
// Start outside the corner, then curve inward within the player's spin limit.
function fkDemoPlan(set){
 const speed=106,duration=set.dist/(speed/3.6);
 const breeze=.17*set.wind*duration*duration;
 const x=set.side*(set.side*breeze>0?3.68:4.4);
 return {x,height:set.target[1],speed,bend:set.target[0]-x-breeze};
}
function fkJudge(set,p,keeper){
 if(Math.abs(p.x)>3.77)return 'Wide';
 if(p.z>2.55)return 'Over the bar';
 if(Math.abs(p.x)>3.55)return 'Off the post';
 if(p.z>2.33)return 'Crossbar';
 if(p.z<.1)return 'Short';
 if(Math.abs(keeper-p.x)<.76&&p.z<2.08)return 'Saved';
 if(Math.hypot(p.x-set.target[0],p.z-set.target[1])<=.51)return 'Bullseye!';
 return 'Goal!';
}
const fkAward=result=>result==='Bullseye!'?200:result==='Goal!'?100:0;
const fkProject=(set,p)=>{
 const scale=56*1.34/(.34+p.d/set.dist);
 return [480+p.x*scale,258+(1.13-p.z)*scale,scale];
};
function fkWall(set){return Array.from({length:set.mode>1?4:3},(_,i)=>set.wall+(i-(set.mode>1?1.5:1))*.54)}
function fkJump(set,u){return set.mode===0?0:Math.max(0,Math.sin(Math.PI*(u-.19)/.44))*(set.mode===1?.2:.38)}
function fkBlock(set,p,u){
 return p.z<=1.88+fkJump(set,u)&&fkWall(set).some(x=>Math.abs(x-p.x)<.34);
}
function fkPaint(c){
 const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
 const line=(x,y,X,Y,color,width=2)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=width;c.strokeStyle=color;c.stroke()};
 const poly=(points,color)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
 const grad=(y,Y,colors)=>{const g=c.createLinearGradient(0,y,0,Y);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g};
 const glow=(x,y,r,col)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'#ffffff00');dot(x,y,r,g)};
 const label=(t,x,y,size,col)=>{c.font='bold '+size+'px Grotesk, sans-serif';c.fillStyle=col;c.textAlign='center';c.fillText(t,x,y)};
 return {box,dot,line,poly,grad,glow,label};
}
function fkStadium(c,mode){
 const {box,dot,line,poly,grad,glow,label}=fkPaint(c);
 let seed=732;
 const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};
 const night=mode>=2;
 const sky=[['#453482','#b25193','#fc8767','#ffd583'],['#165cac','#5ec1df','#ffdeab'],['#100e3d','#303478','#8b659b'],['#141f36','#36465c','#708199']][mode];
 box(0,0,960,203,grad(0,160,sky));
 if(night)for(let i=0;i<135;i++)dot(rand()*960,rand()*129,rand()*1.3,'#f3ffffaf');
 glow(674,101,143,night?'#c0dafa4f':'#ffcd7899');
 dot(674,101,night?19:38,night?'#f5f6fa':'#fff2b1');
 for(let i=0;i<30;i++){
  const x=rand()*950,y=20+rand()*105,w=rand()*128;
  poly([[x,y],[x+w*.4,y-6],[x+w*.82,y-5],[x+w,y],[x+w*1.28,y+2],[x-w*.18,y+2]],night?'#d3d6ff14':'#ffe6cb38');
 }
 for(let i=0;i<72;i++){
  const x=rand()*960,y=104+rand()*56,w=15+rand()*32;
  box(x,y,w,90,'#3e3359');
  if(i%3===0)line(x+8,y,x+8,y-19,'#34243f',2);
  for(let k=0;k<4;k++)box(x+rand()*w,y+rand()*28,3,3,'#ffd8a485');
 }
 // Curving stands, roof ribs, coloured terraces and floodlight towers.
 const bowl=x=>143-76*Math.pow((x-480)/480,2);
 for(let x=0;x<960;x+=2){
  const y=bowl(x);
  box(x,y,2.1,300-y,'#191731');box(x,y-5,2.1,5,'#32254d');box(x,y+4,2.1,3,'#f6c689');
  box(x,y+20,2.1,2,'#68619a');box(x,y+(276-y)*.49,2.1,7,'#93285c');
  box(x,y+(276-y)*.49+7,2.1,3,'#fca977');
 }
 for(let x=-4;x<966;x+=39){
  const y=bowl(x);
  line(x,y-7,x+19,y-19,'#2a2146',3);line(x+19,y-19,x+39,bowl(x+39)-7,'#2a2146',3);
  line(x+19,y-19,x+58,bowl(x+39)-19,'#2a2146',2);
  dot(x,y+5,3,'#fff6cf');
 }
 const shirts=['#ffce69','#d94874','#5d61ba','#a185bf','#a43e74','#fc8269','#f6e2cf','#4a4275'];
 for(let i=0;i<7500;i++){
  const x=rand()*960,y=bowl(x)+25+rand()*(251-bowl(x));
  if(Math.abs(y-bowl(x)-(276-bowl(x))*.49-5)<7||Math.abs(x%120-60)<5)continue;
  c.globalAlpha=.3+rand()*.67;box(x,y,2+rand()*3,2+rand()*3,shirts[Math.floor(rand()*shirts.length)]);
 }
 c.globalAlpha=1;
 for(const x of [105,855]){
  c.save();c.translate(x,56);c.rotate(x<480?.14:-.14);
  box(-6,2,12,108,'#242040');box(-61,-24,122,48,'#211933');
  for(let i=0;i<9;i++)for(let j=0;j<3;j++){box(-56+i*13,-18+j*13,9,9,'#fffce7')}
  glow(0,0,96,'#fff9c491');glow(0,0,190,'#e3eaff40');
  c.restore();
  poly([[x-48,70],[x+48,70],[x<480?545:415,367],[x<480?158:802,370]],'#fff5d713');
 }
 box(0,275,960,26,'#251840');
 for(let x=0;x<960;x+=160){
  box(x+1,276,157,23,x%320===0?'#9e194e':'#30225f');label(x%320===0?'MATCHDAY':'★   SK   ★',x+80,293,15,'#fff0c5');
 }
 box(0,301,960,239,grad(301,540,['#65b641','#238458','#156044']));
 for(let i=-7;i<7;i+=2){
  poly([[480+i*72,301],[480+(i+1)*72,301],[480+(i+1)*235,540],[480+i*235,540]],'#0b644031');
 }
 for(let i=0;i<3500;i++){
  const x=rand()*960,y=303+rand()*237;box(x,y,1+rand()*3,1+rand()*2,rand()>.6?'#c0ed762e':'#0d3d352a');
 }
 line(0,321,960,321,'#daffcbaf',3);
 line(0,349,960,349,'#f4ffdfba',3);
 line(0,407,960,407,'#ffffffa3',4);
 c.beginPath();c.ellipse(480,406,244,54,0,0,Math.PI);c.strokeStyle='#ffffffbf';c.lineWidth=4;c.stroke();
 // Projected goal and inset net.
 box(276,185,408,135,'#13223855');
 for(let x=286;x<680;x+=12)line(x,187,x,318,'#e2fbff70',1.5);
 for(let y=190;y<320;y+=10)line(278,y,682,y,'#efffff7d',1.25);
 for(const dir of [-1,1]){
  const x=480+dir*205;
  line(x,185,x-dir*22,202,'#d7ded8',3);line(x-dir*22,202,x-dir*22,314,'#bcced1',3);
  line(x,321,x,184,'#fafbff',8);line(x+dir*5,321,x+dir*5,188,'#1d3c5677',2);
 }
 line(271,184,689,184,'#fff',8);line(276,189,683,189,'#cad5ed',2);
}
function fkFootballer(c,x,y,scale,keeper,pose,t,jump=0,tone=0){
 // Joint angles are tied to the dive, landing and wall jump.
 const {box,dot,line,poly}=fkPaint(c);
 const body=keeper?'#fed72e':'#d72d57',dark=keeper?'#242342':'#192958',skin=['#d68a55','#9b5338','#f2ad76','#bb7046'][tone%4];
 c.save();c.translate(x,y);c.scale(scale/100,scale/100);
 c.fillStyle='#10233760';c.beginPath();c.ellipse(0,1,43,6,0,0,Math.PI*2);c.fill();
 c.translate(0,-jump*100);
 const d=Math.abs(pose);
 if(keeper){c.translate(0,-(83+d*24));c.rotate(pose*1.13);c.translate(0,83)}
 c.lineCap='round';
 for(const sign of [-1,1]){
  const knee=sign*(keeper?24:15),foot=sign*(keeper?38:20);
  line(sign*11,-70,knee,-44,skin,15);line(knee,-44,foot,-9,keeper?'#453770':'#fff5dd',14);
  line(knee,-44,knee+sign*1.5,-38,body,15);
  line(foot,-6,foot+sign*8,-4,'#211733',10);line(foot,-3,foot+sign*9,-2,'#fdac42',3);
 }
 poly([[-22,-92],[22,-92],[25,-56],[3,-55],[0,-69],[-4,-55],[-24,-57]],dark);
 const sway=Math.sin(t*3.5+tone)*1.7;
 c.translate(0,sway+(keeper?6:0));
 for(const sign of [-1,1]){
  const elbow=sign*(keeper?45:29),hand=sign*(keeper?68:7);
  const armY=keeper?-98-49*d:-100,handY=keeper?-90-89*d:-83;
  line(sign*20,-131,elbow,armY,skin,14);line(elbow,armY,hand,handY,skin,12);
  line(sign*18,-131,elbow*.89,armY-7,body,19);
  line(elbow*.89,armY-9,elbow*.89,armY-6,dark,19);
  if(keeper){dot(hand,handY,11,'#f1f5fe');line(hand,handY,hand+6*sign,handY-8,'#f1f5fe',9)}
 }
 box(-9,-154,18,22,skin);
 poly([[-26,-136],[-10,-144],[0,-136],[10,-144],[26,-136],[20,-85],[-21,-85]],body);
 poly([[-19,-132],[-11,-139],[-15,-91],[18,-91],[20,-85],[-21,-85]],'#25154035');
 if(!keeper){box(-5,-131,10,40,'#ffecd7');line(-26,-103,-3,-82,skin,12);line(26,-103,3,-82,skin,12)}
 dot(12,-125,4,dark);dot(0,-161,17,skin);
 poly([[-17,-161],[-18,-173],[-9,-181],[7,-181],[17,-175],[17,-159],[11,-170],[-8,-168]],'#271a2b');
 for(const side of [-1,1]){dot(7*side,-159,1.8,'#271a2b');line(side*4,-164,side*10,-166,'#281832',2)}
 line(-4,-151,4,-151,'#552e29',2);c.restore();
}
function fkBall(c,x,y,r,angle){
 const {dot,poly}=fkPaint(c);
 c.save();c.translate(x,y);c.rotate(angle);c.scale(r/24,r/24);
 dot(0,0,24.8,'#182435');dot(0,0,24,'#fffdf6');
 for(let i=0;i<5;i++){
  c.rotate(Math.PI*2/5);
  poly([[-7,-22],[0,-24],[7,-22],[5,-17],[-5,-17]],'#211e39');
  poly([[-1,-17],[1,-17],[1,-6],[-1,-6]],'#211e39');
 }
 poly([[0,-9],[9,-3],[5,8],[-5,8],[-9,-3]],'#211e39');
 const g=c.createRadialGradient(-8,-9,4,0,0,24);g.addColorStop(0,'#ffffff30');g.addColorStop(.68,'#11374e00');g.addColorStop(1,'#15244666');dot(0,0,24,g);
 c.restore();
}
function topBins(root){
 root.innerHTML=`<div class="fkLeft">
  <div class="fkViewport"><canvas width="1440" height="810" tabindex="0" aria-label="Free kick. Tap the goal or use arrow keys to aim. Press Space to shoot, then hold left or right to curl."></canvas>
   <div class="fkTag" id="fkTag" hidden></div>
  </div>
  <div class="fkStats">${['Attempt','Distance','Wind','Points'].map((s,i)=>`<div><small>${s}</small><strong id="fkStat${i}"></strong></div>`).join('')}</div>
  <div class="fkMoves"><button id="fkLeft" class="btn" aria-label="Curl left">Curl left</button><button id="fkKick" class="btn solid">Shoot</button><button id="fkRight" class="btn">Curl right</button></div>
  <div role="status" id="fkNote"></div></div>
  <div class="fkPanel"><div class="fkHead"><b>Conditions</b><button id="fkRestart">Restart</button></div>
   <div class="fkModes">${['Calm','Crosswind','Night','Downpour'].map((s,i)=>`<button type="button" data-weather="${i}">${s}<small></small></button>`).join('')}</div>
   <p id="fkInfo"></p>
   <label>Aim <output id="fkOutX"></output><input type="range" min="-4.5" max="4.5" step=".05" id="fkX" aria-label="Horizontal aim"></label>
   <label>Height <output id="fkOutY"></output><input type="range" min=".1" max="3.2" step=".05" id="fkY" aria-label="Aim height"></label>
   <label>Power <output id="fkOutV"></output><input type="range" min="65" max="118" step="1" id="fkV" aria-label="Shot speed"></label>
   <p>Tap the net to aim. Shoot, then hold left or right to curl. Earn 100 for a goal or 200 for the gold ring.</p>
   <div class="fkExtras"><button id="fkDemo" class="btn" data-icon="play">Watch demo</button><b data-record="bins-best" data-unit=" pts"></b></div>
   <div class="nextStar" data-next="bins-best"></div>
  </div>`;
 const $=id=>root.querySelector('#fk'+id),canvas=root.querySelector('canvas'),c=canvas.getContext('2d');
 const back=document.createElement('canvas');back.width=canvas.width;back.height=canvas.height;
 const bg=back.getContext('2d');bg.scale(1.5,1.5);c.scale(1.5,1.5);
 const {dot,line,box,glow}=fkPaint(c),modes=[...root.querySelectorAll('[data-weather]')],controls=[$('X'),$('Y'),$('V')];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let round,mode,set,shot,points,phase,spin,drift,u,keeper,planned,result,last=0,t=0,pre=0,fly=[],elapsed=0,watch=false,backup;
 const pressing=new Set();
 const fieldKey=()=> 'bins-condition-'+mode;
 const tips=['A dotted guide follows your aim. Less power gives the ball more time to rise over the wall.','The wind pushes the ball sideways. Aim into it or steer after you shoot.','The wall jumps higher under the lights. The keeper dives further.','Rain hides the guide and the wind gusts. Read the direction before you shoot.'];
 const wind=()=>set.wind===0?'Still':Math.abs(set.wind)+' m/s '+(set.wind>0?'right':'left');
 function stats(){
  [round+1+' / 5',set.dist+' m',wind(),points+' pts'].forEach((value,i)=>$('Stat'+i).textContent=value);
 }
 function aim(){
  shot={x:+$('X').value,height:+$('Y').value,speed:+$('V').value};
  $('OutX').textContent=shot.x?Math.abs(shot.x).toFixed(2)+' m '+(shot.x>0?'right':'left'):'Centre';
  $('OutY').textContent=shot.height.toFixed(2)+' m';
  $('OutV').textContent=shot.speed+' km/h';
 }
 function resetBall(){
  u=spin=drift=elapsed=pre=0;result='';keeper=0;planned=null;fly=[];pressing.clear();
  $('Tag').hidden=true;
 }
 function sync(){
  const live=phase==='flight',ready=phase==='aim';
  for(const el of controls)el.disabled=!ready;
  $('Kick').disabled=live||watch;
  $('Kick').textContent=ready?'Shoot':live?'In flight':round===4?'Play again':'Next kick';
  for(const b of [$('Left'),$('Right')]){
   b.disabled=(!ready&&!live)||watch;
   const direction=b===$('Left')?-1:1;
   const engaged=(ready||live)&&(pressing.has(direction)||pre===direction);
   b.classList.toggle('engaged',engaged);b.setAttribute('aria-pressed',engaged);
  }
  $('Demo').textContent=watch?'End demo':'Watch demo';
  $('Demo').disabled=live&&!watch;
  modes.forEach((b,i)=>{b.setAttribute('aria-pressed',i===mode);b.disabled=live||watch;
   const record=bestRecord('bins-condition-'+i);
   b.querySelector('small').textContent=record?record+' pts':'—';
  });
 }
 function ready(){
  phase='aim';watch=false;resetBall();set=fkSetup(mode,round);
  $('X').value=round===0?2.45:set.side*1.1;
  $('Y').value=1.75;$('V').value=89;
  $('Info').textContent=tips[mode];
  $('Note').textContent='Aim for the gold ring. Tap a curl button to set spin before shooting.';
  aim();sync();stats();
 }
 function fresh(i){
  if(mode!==i){bg.save();fkStadium(bg,i);bg.restore()}
  mode=i;round=points=0;ready();
 }
 function restore(){
  watch=false;phase=backup.phase;shot=backup.shot;
  resetBall();
  pre=backup.pre;u=backup.u;drift=backup.drift;keeper=backup.keeper;result=backup.result;fly=backup.fly;elapsed=backup.elapsed;
  $('Note').textContent=backup.note;$('Tag').hidden=!result;$('Tag').textContent=backup.tag;sync();
 }
 function kick(demo=false){
  if(phase==='flight')return;
  if(demo){
   backup={phase,pre,shot,u,drift,keeper,result,fly,elapsed,note:$('Note').textContent,tag:$('Tag').textContent};
   watch=true;resetBall();
   shot=fkDemoPlan(set);
  }
  phase='flight';elapsed=0;spin=drift=0;
  const view=canvas.getBoundingClientRect();
  if(view.top<112||view.bottom>innerHeight-97)canvas.scrollIntoView({block:'center',behavior:'instant'});
  $('Note').textContent=demo?'Demo · Watch the curve into the corner.':'Hold left or right now to bend the shot.';
  stadiumAudio.play('kick');sync();
 }
 function action(){
  if(watch)return;if(phase==='aim')kick();
  else if(phase==='result'){
   if(round===4)fresh(mode);else{round++;ready()}
  }
 }
 function finish(outcome){
  phase='result';result=outcome;elapsed=0;pressing.clear();
  const award=fkAward(result);
  if(!watch){
   points+=award;stats();saveRecord('bins-best',points);saveRecord(fieldKey(),points);paintRecords();
  }
  $('Tag').hidden=false;
  $('Tag').textContent=(watch?'Demo · ':'')+outcome+(!watch&&award?'  +'+award:'');
  $('Note').textContent=watch?'Demo complete. Your score is unchanged.':round===4?'Full time · '+points+' points from five shots.':
   ({'Blocked':'Try less power for more height over the wall.','Saved':'Try a late curl away from the keeper.','Wide':'Allow for the wind and use less curl.','Over the bar':'Lower your aim a little.'}[result]||outcome+'  '+points+' points so far.');
  stadiumAudio.play(award?'crowd':outcome==='Saved'?'clap':outcome==='Blocked'?'kick':outcome==='Off the post'||outcome==='Crossbar'?'post':'miss');
  sync();

 }
 function step(dt){
  const prev=u;
  u=Math.min(1,u+dt/(watch?2.7:2.22*89/shot.speed));
  const du=u-prev;
  const steer=Number(pressing.has(1))-Number(pressing.has(-1));
  if(watch)drift=shot.bend*u*u;
  else{
   const input=steer||pre;
   spin+=input*du*4.4;
   drift+=spin*du;
  }
  const p=fkPoint(set,shot,u,drift);
  if(!fly.length||fly.at(-1).d<p.d-.32)fly.push(p);
  if(u>.49&&planned===null)planned=fkClamp(p.x/u,-1,1)*(mode>=2?1.98:1.64);
  if(planned!==null)keeper=planned*Math.sin(fkClamp((u-.49)/.51,0,1)*1.57);
  if(prev*set.dist<9.15&&p.d>=9.15&&fkBlock(set,p,u)){finish('Blocked');return}
  if(u>=1)finish(fkJudge(set,p,keeper));
 }
 function ring(x,y,r,col){
  c.strokeStyle=col;c.lineWidth=4;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();
 }
 function draw(){
  c.drawImage(back,0,0,960,540);
  if(!reduced){
   for(let i=0;i<32;i++){
    const x=(i*123+73)%960,y=171+(i*81)%95;
    if(Math.sin(t*3.4+i*11)>.934){glow(x,y,11,'#ffffffc9');dot(x,y,2,'white')}
   }
  }
  const tx=480+set.target[0]*56,ty=321-set.target[1]*56;
  const r=26+(reduced?0:Math.sin(t*4)*2);
  dot(tx,ty,r,'#ffca2266');ring(tx,ty,r,'#ffe448');ring(tx,ty,r*.49,'#fffbce');dot(tx,ty,5,'#ffdb26');
  const idle=phase==='aim'&&!reduced;
  const pose=keeper/2.05;
  fkFootballer(c,480+keeper*56+(idle?Math.sin(t*2)*15:0),320,.56*100,true,pose,reduced?0:t);
  const wallD=fkProject(set,{x:0,z:0,d:9.15});
  fkWall(set).forEach((x,i)=>fkFootballer(c,480+x*wallD[2],wallD[1],wallD[2],false,0,reduced?0:t,fkJump(set,u),i+1));
  if(phase==='aim'){
   const endX=480+shot.x*56,endY=321-shot.height*56;
   if(mode<2)for(let i=1;i<=24;i++){
    const f=(i+(reduced?0:t*2%1))/25;
    const p=fkPoint({...set,wind:0},shot,f,pre*2.2*f*f);
    const [x,y]=fkProject(set,p);
    dot(x,y,5-f*2.8,'#15203590');dot(x,y,4.2-f*2.8,'#fffad1');
   }
   ring(endX,endY,12,'#1c1b33');ring(endX,endY,9,'#fff');
   for(const d of [-1,1]){
    line(endX+11*d,endY,endX+21*d,endY,'#fff',3);
    line(endX,endY+11*d,endX,endY+21*d,'#fff',3);
   }
  }
  if(phase!=='aim'){
   for(let i=Math.max(0,fly.length-18);i<fly.length;i++){
    const [x,y]=fkProject(set,fly[i]);c.globalAlpha=(1-(fly.length-i)/19)*.8;dot(x,y,4,'#fff5ac');
   }
   c.globalAlpha=1;
  }
  const p=fkPoint(set,shot,u,drift),[x,y,s]=fkProject(set,p);
  const radius=Math.max(7,s*.125);
  c.fillStyle='#0c282a77';c.beginPath();c.ellipse(x,y+p.z*s+2,radius*1.28,radius*.31,0,0,Math.PI*2);c.fill();
  fkBall(c,x,y,radius,u*18+drift);
  if(mode===3){
   for(let i=0;i<170;i++){
    const f=reduced?0:t,x=((i*139+f*set.wind*30)%1060+1060)%1060-50,y=(i*61+f*840)%580;
    line(x,y,x+set.wind*.6,y+15,'#dfedff63',1.6);
   }
  }
 }
 function frame(now){
  const dt=Math.min(.1,(now-last)/1000);
  if(phase!=='flight'&&dt<1/30){requestAnimationFrame(frame);return}
  last=now;
  if(!document.hidden&&!document.querySelector('dialog[open],#captain.expanded')&&canvas.getBoundingClientRect().bottom>0&&canvas.getBoundingClientRect().top<innerHeight){
   t+=dt;
   if(phase==='flight'){
    const n=Math.ceil(dt*120);
    for(let k=0;k<n&&phase==='flight';k++)step(dt/n);
   }else if(phase==='result'&&watch){elapsed+=dt;if(elapsed>1.6)restore()}
   draw();
  }
  requestAnimationFrame(frame);
 }
 controls.forEach(b=>b.oninput=aim);
 $('Kick').onclick=action;
 $('Restart').onclick=()=>fresh(mode);
 $('Demo').onclick=()=>watch?restore():kick(true);
 modes.forEach((b,i)=>b.onclick=()=>{if(mode!==i)fresh(i)});
 function bend(d,on){
  if(watch||phase==='result')return;
  if(phase==='aim'){
   if(!on)return;
   pre=pre===d?0:d;
   $('Note').textContent=pre?'Curl set. Tap again to clear it or steer during the shot.':'Aim for the gold ring. Tap a curl button to set spin before shooting.';
  }else{
   if(on){pressing.add(d);pre=0}else pressing.delete(d);
  }
  sync();
 }
 for(const d of [-1,1]){
  const b=$(d<0?'Left':'Right');
  b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);bend(d,true)};
  b.onlostpointercapture=()=>bend(d,false);
  b.onclick=e=>{if(e.detail===0&&phase==='aim')bend(d,true)};
  b.oncontextmenu=e=>e.preventDefault();
 }
 function point(e){
  if(phase!=='aim')return;
  const rect=canvas.getBoundingClientRect();
  $('X').value=((e.clientX-rect.left)*960/rect.width-480)/56;
  $('Y').value=(321-(e.clientY-rect.top)*540/rect.height)/56;
  aim();
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point(e)};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))point(e)};
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('dialog[open],#captain.expanded')||watch)return;
  if(e.target.tagName==='INPUT'&&phase==='aim'&&e.code!=='Space')return;
  if(!['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return;
  const rect=canvas.getBoundingClientRect();
  if(rect.bottom<110||rect.top>innerHeight)return;
  if(e.code==='Space'&&e.target.tagName==='BUTTON'&&e.target!==$('Kick'))return;
  e.preventDefault();
  if(e.code==='Space'){if(!e.repeat)action();return}
  if(phase==='flight'){if(e.code==='ArrowLeft'||e.code==='ArrowRight')bend(e.code==='ArrowLeft'?-1:1,true);return}
  if(phase==='aim'){
   const axis=e.code==='ArrowUp'||e.code==='ArrowDown'?$('Y'):$('X');
   axis.value=+axis.value+(['ArrowUp','ArrowRight'].includes(e.code)?.1:-.1);aim();
  }
 });
 window.addEventListener('keyup',e=>{const d=e.code==='ArrowLeft'?-1:e.code==='ArrowRight'?1:0;if(d&&pressing.has(d))bend(d,false)});
 window.addEventListener('blur',()=>{pressing.clear();pre=0;sync()});
 fresh(0);requestAnimationFrame(frame);
}
