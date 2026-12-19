// Club Cup. All artwork is drawn here using simple geometric kit patterns.
const cupClubs=[
 {name:'Barça',abbr:'BAR',kit:'#2447a5',trim:'#bb1949',accent:'#ffdc54'},
 {name:'Real Madrid',abbr:'RMA',kit:'#fffdf4',trim:'#dfb351',accent:'#49318c'},
 {name:'Arsenal',abbr:'ARS',kit:'#df1935',trim:'#ffffff',accent:'#fff'},
 {name:'PSG',abbr:'PSG',kit:'#102554',trim:'#f6294d',accent:'#fff'}
];
function clubShirt(i){
 const club=cupClubs[i],band=club.trim;
 const detail=[
  '<path d="M28 24H39V88H28ZM50 22H61V88H50ZM71 24H74V88H71Z"/>',
  '<path fill="#5d4293" d="M17 20L34 14 37 17 15 25ZM83 20L66 14 63 17 85 25Z"/><path d="M26 80H74V85H26Z"/>',
  '<path d="M18 19L28 16 26 43 20 51 3 39ZM82 19L72 16 74 43 80 51 97 39Z"/>',
  '<path fill="#fff" d="M40 20H60V88H40Z"/><path d="M43 20H57V88H43Z"/>'
 ][i];
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M36 11Q50 22 64 11L81 17 97 39 80 51 74 44V90H26V44L20 51 3 39 19 17Z" fill="${club.kit}" stroke="#1e1938" stroke-width="4" stroke-linejoin="round"/>
 <g fill="${band}">${detail}</g><path d="M34 12Q50 34 66 12M10 33L25 44M90 33L75 44" stroke="${band}" stroke-width="5" fill="none"/>
 <path d="M28 45L34 39V81H72V87H28Z" opacity=".14"/>
 <circle cx="64" cy="34" r="4" fill="${club.accent}"/><text x="50" y="68" font-family="Grotesk, sans-serif" font-weight="700" text-anchor="middle" fill="${club.accent}" stroke="${club.kit}" stroke-width="4" paint-order="stroke" font-size="28">${[10,7,8,9][i]}</text></svg>`;
}
function cupCover(){
 const trophy=`<g stroke="#2d163d" stroke-linejoin="round" stroke-width="4"><path d="M174 63H140Q141 123 186 123M226 63H260Q259 123 214 123" stroke="#ffca47" stroke-width="11" fill="none"/>
 <path d="M187 112H213L209 151L228 164V179H172V164L191 151Z" fill="#efa234"/><path d="M161 45H239Q238 127 200 127Q162 127 161 45Z" fill="#ffd653"/><path d="M171 53Q175 102 188 107L184 53Z" fill="#fffaac" stroke="none"/>
 <path d="M200 60L206 74L221 76L210 87L213 102L200 95L187 102L190 87L179 76L194 74Z" fill="#fffadd" stroke-width="2"/>
 <path d="M164 169H236V195H164Z" fill="#2d163d"/><path d="M176 176H224V187H176Z" fill="#ffdb52" stroke="none"/></g>`;
 return `<svg viewBox="0 0 400 232" aria-hidden="true"><rect width="400" height="232" fill="#392366"/>${repeat(22,i=>`<path d="M200 125L-50 102V141Z" transform="rotate(${i*360/22} 200 125)" fill="#ffd8ff" opacity=".10"/>`)}
 ${repeat(35,i=>`<rect x="${i*53%393}" y="${i*97%224}" width="4" height="9" fill="${['#faf48b','#f265ac','#5ff7bd'][i%3]}" transform="rotate(${i*47} ${i*53%393} ${i*97%224})"/>`)}
 ${trophy}${[[63,63,-12],[332,63,12],[83,165,12],[311,165,-12]].map(([x,y,a],i)=>`<g transform="translate(${x} ${y}) rotate(${a})">${clubShirt(i).replace('<svg ','<svg x="-53" y="-53" width="106" height="106" ')}</g>`).join('')}</svg>`;
}
const limitCup=(x,a,b)=>Math.max(a,Math.min(b,x));
function cupDraw(id,random=Math.random){
 const other=id^1;
 const pair=id<2?[2,3]:[0,1];
 return {id,other,pair,finalist:pair[random()<.5?0:1]};
}
function cupTable(){
 return {home:{x:155,y:210},away:{x:605,y:210},ball:{x:380,y:210,vx:0,vy:0,rotation:0},clock:0,slow:0,contact:0};
}
// The playing area is 760 by 420. Resolve contacts at a fixed 120 Hz.
function cupStep(s,aim,final,dt=1/120){
 const b=s.ball,h=s.home,a=s.away;
 s.clock+=dt;s.contact-=dt;
 let sound='';
 const move=(p,x,y,speed,left,right)=>{
  const dx=limitCup(x,left,right)-p.x,dy=limitCup(y,32,388)-p.y;
  const factor=Math.min(1,speed*dt/(Math.hypot(dx,dy)||1));
  p.vx=dx*factor/dt;p.vy=dy*factor/dt;
  p.x+=p.vx*dt;p.y+=p.vy*dt;
 };
 move(h,aim.x,aim.y,590,32,364);
 const push=b.x>390&&b.vx>-200;
 const error=(final?22:42)*Math.sin(s.clock*3.45);
 const tx=push?b.x+14:620,ty=push?b.y+error*.55:210+(b.y-210)*.7+error;
 move(a,tx,ty,final?315:245,396,728);
 b.x+=b.vx*dt;b.y+=b.vy*dt;b.rotation+=dt*(b.vx+b.vy*.5)/36;
 for(const player of [h,a]){
  const dx=b.x-player.x,dy=b.y-player.y,d=Math.hypot(dx,dy);
  if(d>=48)continue;
  const nx=d?dx/d:player===h?1:-1,ny=d?dy/d:0;
  b.x=player.x+nx*48;b.y=player.y+ny*48;
  const approach=(b.vx-player.vx)*nx+(b.vy-player.vy)*ny;
  if(approach<0){
   const impulse=Math.max(222,-1.59*approach);
   b.vx+=impulse*nx;b.vy+=impulse*ny;
   if(player===a&&nx<-.26){
    const targetY=210+(final?62:86)*Math.sin(2.1*s.clock);
    const shot=final?524:420;
    b.vx=-shot;b.vy=(targetY-b.y)*shot/Math.max(255,b.x);
   }
   if(s.contact<=0){sound='kick';s.contact=.09}
  }
 }
 if(b.y<15||b.y>405){
  b.vy=(b.y<15?1:-1)*Math.abs(b.vy)*.94;
  b.y=limitCup(b.y,15,405);if(s.contact<=0){sound='post';s.contact=.1}
 }
 if(b.x<15||b.x>745){
  if(b.y>130&&b.y<290){
   if(b.x<0||b.x>760)return b.x>760?'home':'away';
  }else{
   b.vx=(b.x<15?1:-1)*Math.abs(b.vx)*.94;
   b.x=limitCup(b.x,15,745);if(s.contact<=0){sound='post';s.contact=.1}
  }
 }
 const speed=Math.hypot(b.vx,b.vy),scale=Math.min(Math.exp(-.115*dt),785/(speed||1));
 b.vx*=scale;b.vy*=scale;
 s.slow=speed<75?s.slow+dt:0;
 if(s.slow>.72||s.clock>28){
  const nudge=Math.sin(b.x+b.y+s.clock);
  s.slow=s.clock=0;b.x=380;b.y=210;b.vx=nudge>0?-297:297;b.vy=nudge*56;return 'whistle'
 }
 return sound;
}
function cupPitch(){
 const net=`<defs><pattern id="goalmesh" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7V0H7" stroke="#dbf8eb" stroke-width="1.3" fill="none"/></pattern></defs>`;
 return `<svg viewBox="-30 -24 820 468" aria-hidden="true">${net}
 <rect x="-30" y="-24" width="820" height="468" fill="#143f3a"/>
 ${repeat(10,i=>`<rect x="${i*76}" y="-8" width="76" height="436" fill="${i%2?'#23865b':'#298e60'}"/>`)}
 <g stroke="#cdf6d6" opacity=".75" stroke-width="3.5" fill="none">
 <rect x="0" y="0" width="760" height="420"/><circle cx="380" cy="210" r="74"/><path d="M380 0V420"/>
 ${['','translate(760) scale(-1 1)'].map(tr=>`<g transform="${tr}"><path d="M0 76H121V344H0M0 147H46V273H0M121 157Q166 210 121 263M0 23Q23 23 23 0M0 397Q23 397 23 420"/><circle cx="84" cy="210" r="4" fill="white"/><rect x="-25" y="120" width="25" height="180" fill="url(#goalmesh)"/></g>`).join('')}</g>
 <path stroke="#ffe36a" stroke-width="8" d="M-20 120H3M-20 300H3M757 120H780M757 300H780"/>
 <g id="homeDisc"></g><g id="awayDisc"></g>
 <g id="cupBall"><circle r="17" cy="4" fill="#0a22296b"/><circle r="16" fill="#fffdf5" stroke="#241833" stroke-width="2"/><path fill="#241833" d="M0-7 7-2 4 6H-4L-7-2ZM-6-15H6L3-12H-3ZM-16-1L-13-9-10-4-12 0ZM16-1L13-9 10-4 12 0ZM-12 11L-8 8-4 12-4 15ZM12 11L8 8 4 12 4 15Z"/></g></svg>`;
}
function clubCup(root){
 const guide=document.querySelector('.cupRoom .gameGuide');
 guide.insertAdjacentHTML('beforeend',`<div id="picks"><b>Choose your club</b><div class="clubPicks">${cupClubs.map((c,i)=>`<button aria-pressed="false">${clubShirt(i)}${c.name}</button>`).join('')}</div></div>`);
 root.innerHTML=`<div class="cupScore"><span id="cupHost"></span><strong id="cupGoals"></strong><span id="cupGuest"></span></div>
 <div class="pitchWrap" tabindex="0" role="group" aria-label="Table football. Move the left striker with the arrow keys, WASD, or drag.">${cupPitch()}<b id="cupBanner" hidden></b></div>
 <div class="cupFoot"><div><small id="cupStage"></small><div role="status" id="cupStatus"></div></div>
 <div class="row"><button class="btn" id="cupReset">New cup</button><button class="btn" id="cupStart">Kick off</button></div></div>`;
 const q=x=>root.querySelector(x),pitch=q('.pitchWrap'),svg=q('.pitchWrap svg'),picks=[...guide.querySelectorAll('.clubPicks button')],start=q('#cupStart'),status=q('#cupStatus'),banner=q('#cupBanner');
 const homeDisc=q('#homeDisc'),awayDisc=q('#awayDisc'),ball=q('#cupBall');
 const disc=(i,self)=>`<circle cy="5" r="35" fill="#102b32" opacity=".55"/><circle r="33" fill="#fffcf1" stroke="${self?'#ffe252':'#331843'}" stroke-width="6"/>${clubShirt(i).replace('<svg ','<svg x="-28" y="-28" width="56" height="56" ')}`;
 let draw,guest,final,s,goals,phase,aim,prev=0,remaining=0,delay=0,pointer=null;
 const held=new Set();
 function paint(){
  for(const [el,p] of [[homeDisc,s.home],[awayDisc,s.away],[ball,s.ball]])el.setAttribute('transform',`translate(${p.x} ${p.y})${p===s.ball?' rotate('+p.rotation*57.3+')':''}`);
 }
 function resetTable(){
  s=cupTable();remaining=0;aim={x:s.home.x,y:s.home.y};held.clear();paint();
 }
 function score(){
  q('#cupGoals').textContent=goals.join(' – ');
  q('#cupStage').textContent=(final?'Final':'Semi-final')+' · First to 3';
 }
 function change(next,message,button,announcement=''){
  phase=next;status.textContent=message;start.textContent=button;banner.hidden=!announcement;banner.textContent=announcement;
  start.disabled=phase==='goal';pitch.classList.toggle('live',phase==='live');
  for(const pick of picks)pick.disabled=phase!=='ready';
  q('#cupReset').hidden=phase==='ready';
  if(phase!=='live')held.clear();
 }
 function setup(id,isFinal=false){
  final=isFinal;if(!final)draw=cupDraw(id);
  guest=final?draw.finalist:draw.other;
  goals=[0,0];resetTable();score();
  picks.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===id)));
  homeDisc.innerHTML=disc(id,true);awayDisc.innerHTML=disc(guest,false);
  q('#cupHost').innerHTML=clubShirt(id)+cupClubs[id].name+' <small>You</small>';
  q('#cupGuest').innerHTML='<small>CPU</small> '+cupClubs[guest].name+clubShirt(guest);
  if(isFinal)kickoff();
  else change('ready','Other semi · '+draw.pair.map(j=>cupClubs[j].name).join(' vs '),'Kick off');
 }
 function kickoff(){
  resetTable();s.ball.vx=-224;s.ball.vy=(Math.random()-.5)*211;
  change('live','You defend the left goal.','Pause');stadiumAudio.play('whistle');
 }
 function celebrate(side){
  const wonPoint=side==='home',team=wonPoint?draw.id:guest;
  goals[wonPoint?0:1]++;score();
  if(wonPoint){saveRecord('cup-best',1);paintRecords()}
  stadiumAudio.play(wonPoint?'crowd':'miss');
  const name=cupClubs[team].name;
  if(Math.max(...goals)<3){
   delay=1.12;change('goal','Next kick-off in a moment.','Goal!',name+' score!');return;
  }
  if(!wonPoint){change('lost',name+' win the '+(final?'final.':'semi-final.'),'Rematch','Full time');return}
  saveRecord('cup-best',final?3:2);paintRecords();
  if(final)change('champion',name+' lift the cup!','Play again','Champions!');
  else change('qualified','Next up · '+cupClubs[draw.finalist].name,'Play final','Through to the final!');
 }
 function pause(){if(phase==='live')change('paused','Match paused.','Resume','Paused')}
 start.onclick=()=>{
  if(phase==='ready')kickoff();
  else if(phase==='live'){pause();return}
  else if(phase==='paused')change('live','You defend the left goal.','Pause');
  else if(phase==='qualified')setup(draw.id,true);
  else if(phase==='lost'){goals=[0,0];score();kickoff()}
  else if(phase==='champion'){setup(draw.id);return}
  pitch.focus({preventScroll:true});
  const rect=root.getBoundingClientRect();
  if(rect.top<115||rect.bottom>innerHeight)root.scrollIntoView({block:'center',behavior:'instant'});
 };
 q('#cupReset').onclick=()=>setup(draw.id);
 picks.forEach((b,i)=>b.onclick=()=>{setup(i);stadiumAudio.play('tap')});
 function point(e){
  const rect=svg.getBoundingClientRect();
  aim={x:(e.clientX-rect.left)*820/rect.width-30,y:(e.clientY-rect.top)*468/rect.height-24};
 }
 pitch.onpointerdown=e=>{
  if(phase!=='live')return;
  pitch.setPointerCapture(e.pointerId);pointer=e.pointerId;point(e);
 };
 pitch.onpointermove=e=>{if(phase==='live'&&pointer===e.pointerId)point(e)};
 pitch.onlostpointercapture=()=>{pointer=null};
 const keyMap={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'u',ArrowDown:'d',KeyW:'u',KeyA:'l',KeyS:'d',KeyD:'r'};
 window.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return;
  if(phase==='live'&&e.code==='Escape'){pause();return}
  if(phase==='live'&&keyMap[e.code]){e.preventDefault();held.add(keyMap[e.code])}
 });
 window.addEventListener('keyup',e=>held.delete(keyMap[e.code]));
 window.addEventListener('blur',pause);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 function frame(t){
  const dt=Math.min(.05,(t-prev)/1000);prev=t;
  if(phase==='goal'&&!document.hidden&&document.hasFocus()){delay-=dt;if(delay<=0)kickoff()}
  if(phase==='live'){
   if(document.querySelector('dialog[open],#captain.expanded'))pause();
   remaining+=dt;
   while(phase==='live'&&remaining>=1/120){
    remaining-=1/120;
    if(held.size)aim={x:s.home.x+5*(held.has('r')-held.has('l')),y:s.home.y+5*(held.has('d')-held.has('u'))};
    const e=cupStep(s,aim,final);
    if(e==='home'||e==='away')celebrate(e);else if(e)stadiumAudio.play(e);
   }
   paint();
  }
  requestAnimationFrame(frame);
 }
 setup(0);requestAnimationFrame(frame);
}
