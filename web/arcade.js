// The covers use the same pitch, ball and shirts as the game boards.
const kitColours=['#cd1956','#275ac8','#07735f','#763db7','#c14412','#292242'];
function shirt(i){
 return `<svg viewBox="0 0 100 100" aria-hidden="true"><g stroke-linejoin="round">
 <path d="M36 11Q50 22 64 11L81 17 97 39 80 51 74 44V90H26V44L20 51 3 39 19 17Z" fill="${kitColours[i]}" stroke="#fffdf4" stroke-width="5"/>
 <path d="M34 12Q50 34 66 12M10 33L25 44M90 33L75 44M26 82H74" stroke="#fffdf4" stroke-width="4" fill="none"/>
 <path d="M26 44L32 35V80H74V87H26Z" opacity=".14"/>
 <text x="50" y="67" fill="white" font-family="Grotesk, sans-serif" font-size="38" text-anchor="middle" font-weight="700">${[7,10,4,9,11,1][i]}</text></g></svg>`;
}
function shuffledDeck(rng=Math.random){
 const deck=Array.from({length:12},(_,i)=>i%6);
 for(let i=11;i>0;i--){
  const j=Math.floor(rng()*(i+1));
  [deck[i],deck[j]]=[deck[j],deck[i]];
 }
 return deck;
}
function bestRecord(key){
 try{return Number(localStorage.getItem(key))||0}catch{return 0}
}
function saveRecord(key,n,lower=false){
 const old=bestRecord(key);
 if(n>0&&(!old||(lower?n<old:n>old)))try{localStorage.setItem(key,n)}catch{}
}
function starCount(key,n){
 if(!n)return 0;
 if(key==='bins-best')return n>=700?3:n>=400?2:1;
 if(key==='kits-best')return n<=9?3:n<=13?2:1;
 if(key==='cup-best')return Math.min(n,3);
 return n>=5?3:n>=3?2:1;
}
function paintRecords(){
 const hints={
 'bins-best':['Score a goal','Reach 400 points','Reach 700 points'],
 'pen-best':['Score once','Score three in a round','Score all five'],
 'cup-best':['Score your first goal','Win the semi-final','Lift the cup'],
 'pass-best':['Finish a round','Finish three rounds','Finish five rounds'],
 'kits-best':['Find all six pairs','Finish in 13 turns','Finish in 9 turns']
 };
 document.querySelectorAll('[data-stars]').forEach(el=>{
  const key=el.dataset.stars,n=starCount(key,bestRecord(key));
  el.setAttribute('aria-label',n+' of 3 stars');
  el.setAttribute('role','img');el.textContent='★'.repeat(n)+'☆'.repeat(3-n);
 });
 const total=document.querySelector('#totalStars');
 if(total){
  const n=Object.keys(hints).reduce((sum,key)=>sum+starCount(key,bestRecord(key)),0);
  total.textContent=n===15?'All 15 stars earned!':'★  '+n+' / 15 arcade stars';
 }
 document.querySelectorAll('[data-next]').forEach(el=>{
  const key=el.dataset.next,n=starCount(key,bestRecord(key));
  el.textContent=n===3?'All three stars earned!':'☆  '+hints[key][n]+' for your next star.';
 });
 document.querySelectorAll('[data-record]').forEach(el=>{
  const n=bestRecord(el.dataset.record);
  el.textContent='Best · '+(n?n+(n===1&&el.dataset.record==='pass-best'?' round':el.dataset.unit):'—');
 });
}
function matchArtwork(kind){
 if(kind==='club-cup')return cupCover();
 const ball=`<g class="matchBall" stroke="#291634" stroke-width="3" fill="#291634"><circle r="37" fill="#fffef2"/>
 <path d="M0-14 14-4 9 12H-9L-14-4ZM-9-35H9L6-29H-6ZM-36-7L-30-20-25-12-31-2ZM36-7L30-20 25-12 31-2ZM-28 22L-19 19-10 27-12 34ZM28 22L19 19 10 27 12 34Z"/>
 <path d="M0-12V-30M-12-4-28-10M12-4 28-10M9 12 17 24M-9 12-17 24" fill="none"/></g>`;
 const pitch=`<rect width="400" height="232" fill="#28755a"/>
 ${repeat(5,i=>`<rect x="${i*80}" width="40" height="232" fill="#ffffff0e"/>`)}
 <g stroke="#e2ffdd" stroke-width="2.5" opacity=".67" fill="none"><rect x="15" y="14" width="370" height="204" rx="4"/>
 <path d="M200 14V218M15 65H67V167H15M385 65H333V167H385"/><circle cx="200" cy="116" r="42"/></g>`;
 let art;
 if(kind==='penalty'){
 art=`<path fill="#f59079" d="M0 0H400V232H0Z"/><circle cx="289" cy="76" r="54" fill="#ffda78"/>
 <path fill="#792348" d="M0 55L400 112V190H0Z"/><path fill="#481e49" d="M0 101L400 65V180H0Z"/>
 ${repeat(70,i=>`<circle cx="${i*17%405}" cy="${108+i*19%38}" r="2" fill="#ffc1ad" opacity=".63"/>`)}
 <path fill="#398665" d="M0 140H400V232H0Z"/><path d="M0 169H400M0 220H400" stroke="white" stroke-width="3"/>
 <defs><pattern id="arcNet" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 12V0H12" fill="none" stroke="white" stroke-width="1.5"/></pattern></defs>
 <path d="M55 169V51H345V169" fill="url(#arcNet)" stroke="#fffbec" stroke-width="7"/>
 <circle cx="108" cy="93" r="26" stroke="white" stroke-width="4" fill="#ca1353"/><circle cx="108" cy="93" r="15" stroke="white" stroke-width="5" fill="none"/>
 <path d="M129 90Q232 50 280 158" stroke="#fff7a7" stroke-width="5" stroke-dasharray="9 9" fill="none"/>
 <ellipse cx="280" cy="207" rx="43" ry="6" fill="#113027" opacity=".6"/><g transform="translate(280 161) rotate(16) scale(1.16)">${ball}</g>`;
 }else if(kind==='pass-recall'){
 art=pitch+`<path d="M80 155L153 59 252 164 323 68" stroke="#fff5a7" stroke-dasharray="7 8" fill="none" stroke-width="5"/>
 ${[[80,155],[153,59],[252,164],[323,68]].map(([x,y],i)=>`<g transform="translate(${x} ${y})"><circle cy="5" r="30" fill="#0e332d88"/><circle r="29" fill="${i===3?'#ffda55':'#3159c8'}" stroke="white" stroke-width="4"/><text y="10" text-anchor="middle" font-family="Grotesk,sans-serif" font-size="30" font-weight="700" fill="${i===3?'#21163c':'white'}">${[4,7,10,9][i]}</text></g>`).join('')}
 <g transform="translate(345 94) scale(.46)">${ball}</g>`;
 }else{
 art=`<rect width="400" height="232" fill="#7cdbc0"/>${repeat(21,i=>`<path d="M200 117L-45 87V133Z" transform="rotate(${i*360/21} 200 117)" fill="#fff" opacity=".17"/>`)}
 ${[[-18,0],[18,0],[0,1]].map(([angle,kit])=>`<g transform="translate(${200+angle*4.9} ${angle?123:110}) rotate(${angle})"><rect x="-55" y="-68" width="110" height="146" rx="12" fill="#1d443b55"/><rect x="-55" y="-73" width="110" height="146" rx="12" fill="#fffbe6" stroke="#251838" stroke-width="3"/><rect x="-46" y="-64" width="92" height="128" rx="7" stroke="#251838" stroke-width="2" fill="${angle?'#fac1d1':'#a1ccff'}"/><g transform="translate(-47 -47) scale(.94)">${shirt(kit).replace('<svg ','<svg width="100" height="100" ')}</g></g>`).join('')}`;
 }
 return `<svg viewBox="0 0 400 232" aria-hidden="true">${art}</svg>`;
}
function kitPairs(root){
 root.innerHTML=`<div class="between"><b id="turns"></b><span data-record="kits-best" data-unit=" turns"></span></div>
 <div class="cards12"></div><div role="status"></div><button class="btn" id="shuffle">New deck</button>`;
 const field=root.querySelector('.cards12'),status=root.querySelector('[role=status]');
 let deck,turned,turns,pairs,timer;
 function score(){root.querySelector('#turns').textContent=turns+(turns===1?' turn':' turns')+' · '+pairs+' / 6 pairs'}
 function flip(b,i){
  if(timer||b.classList.contains('face'))return;
  stadiumAudio.play('flip');b.classList.add('face');b.innerHTML=shirt(deck[i]);b.setAttribute('aria-label','Card '+(i+1)+', number '+b.textContent.trim());
  if(!turned){turned=b;status.textContent='Find the matching shirt.';return}
  turns++;
  const a=turned;turned=null;
  if(a.textContent===b.textContent){
   for(const c of [a,b]){c.classList.add('found');c.disabled=true}
   pairs++;stadiumAudio.play(pairs===6?'crowd':'clap');status.textContent='A match! Keep going.';
   if(pairs===6){saveRecord('kits-best',turns,true);paintRecords();status.textContent='Full time! All six pairs in '+turns+' turns.'}
  }else{
   status.textContent='Different shirts. Try again.';
   timer=setTimeout(()=>{[a,b].forEach(hide);timer=null},820);
  }
  score();
 }
 function hide(b){
  b.className='';b.setAttribute('aria-label','Turn over card '+b.dataset.pos);b.textContent='SK';
 }
 function reset(){
  clearTimeout(timer);timer=turned=null;deck=shuffledDeck();turns=pairs=0;field.replaceChildren();
  deck.forEach((_,i)=>{const b=document.createElement('button');b.dataset.pos=i+1;hide(b);b.onclick=()=>flip(b,i);field.append(b)});
  score();status.textContent='Choose any two cards.';
 }
 root.querySelector('#shuffle').onclick=reset;reset();
}
function passRecall(root){
 const numbers=[4,7,10,9];
 root.innerHTML=`<div class="between"><b id="passScore">Round 1</b><span data-record="pass-best" data-unit=" rounds"></span></div>
 <div class="passPitch">${numbers.map((n,i)=>`<button aria-label="Player ${n}" style="left:${[19,40,60,81][i]}%;top:${[64,30,70,36][i]}%">${n}</button>`).join('')}</div>
 <div role="status" aria-live="polite">Ready for kick-off?</div>
 <div class="row"><button class="btn" id="kick">Start round</button><button class="btn" id="restart">Restart</button></div>`;
 const players=[...root.querySelectorAll('.passPitch button')],status=root.querySelector('[role=status]'),start=root.querySelector('#kick');
 let order=[],pos=0,stage='idle',timer;
 function clear(){clearTimeout(timer);players.forEach(b=>b.className='')}
 function mode(s){stage=s;players.forEach(b=>b.disabled=s!=='play');start.disabled=s==='watch'||s==='play'}
 function watch(i){
  clear();
  if(i===order.length){mode('play');status.textContent='Your turn · 0 / '+order.length;return}
  const player=order[i];stadiumAudio.play('kick');players[player].className='lit';status.textContent='Pass '+(i+1)+' · Player '+numbers[player];
  timer=setTimeout(()=>{clear();timer=setTimeout(()=>watch(i+1),230)},730);
 }
 function add(){const prev=order.at(-1);order.push(prev===undefined?Math.floor(Math.random()*4):(prev+1+Math.floor(Math.random()*3))%4)}
 function next(){
  pos=0;if(!order.length){add();add()}add();
  root.querySelector('#passScore').textContent='Round '+(order.length-2);
  mode('watch');watch(0);
 }
 players.forEach((b,i)=>b.onclick=()=>{
  if(stage!=='play')return;
  clear();
  if(i!==order[pos]){
   stadiumAudio.play('miss');b.className='miss';players[order[pos]].className='lit';status.textContent='Intercepted! The next pass was to '+numbers[order[pos]]+'.';
   order=[];mode('end');start.textContent='Play again';return;
  }
  stadiumAudio.play('kick');b.className='lit';timer=setTimeout(clear,260);
  pos++;status.textContent='Your turn · '+pos+' / '+order.length;
  if(pos===order.length){
   stadiumAudio.play('crowd');const rounds=order.length-2;saveRecord('pass-best',rounds);paintRecords();
   status.textContent='Move complete! Ready for one more pass?';mode('end');start.textContent='Next round';
  }
 });
 start.onclick=next;
 root.querySelector('#restart').onclick=()=>{clear();order=[];mode('idle');start.textContent='Start round';status.textContent='Ready for kick-off?';root.querySelector('#passScore').textContent='Round 1'};
 mode('idle');
}
function startArcade(){
 stadiumAudio.wire();
 document.querySelectorAll('[data-cover]').forEach(el=>el.innerHTML=matchArtwork(el.dataset.cover));
 const pick=document.querySelector('#surprise');
 if(pick)pick.onclick=()=>{const games=document.querySelectorAll('.arcTabs a');location.assign(games[Math.floor(Math.random()*games.length)].href)};
 const game=document.querySelector('#gameBoard');
 if(game)({'top-bins':topBins,'club-cup':clubCup,'penalty':penaltyLab,'pass-recall':passRecall,'kit-pairs':kitPairs})[game.dataset.game](game);
 paintRecords();window.addEventListener('pageshow',paintRecords);window.addEventListener('storage',paintRecords);
}
if(typeof document!=='undefined')startArcade();
