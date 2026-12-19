function penaltyLab(root){
 root.innerHTML=`<div class="dash"><div class="between"><b id="round"></b><small id="best"></small></div>
 <div class="penaltyField"><svg viewBox="0 0 480 270" aria-label="Penalty shootout"><defs><pattern id="net" width="11" height="11" patternUnits="userSpaceOnUse"><path d="M0 11V0H11" stroke="#fff" stroke-width="1.5" opacity=".75" fill="none"/></pattern></defs>
 <rect width="480" height="270" fill="#32644e"/><path d="M0 123H480V270H0Z" fill="#43a877"/>
 <path d="M0 145H480M140 146 62 220H418L340 146" stroke="#fff" stroke-width="2" fill="none"/>
 <rect x="76" y="32" width="328" height="113" fill="url(#net)" stroke="#fff" stroke-width="6"/>
 <g id="keeper"><circle cx="240" cy="85" r="11" fill="#da8e54" stroke="#281c3a" stroke-width="3"/>
 <path d="M240 119 228 143M240 119 252 143" stroke="#241c3d" stroke-linecap="round" stroke-width="10"/>
 <path d="M235 103 211 86M245 103 269 86" stroke="#ffde46" stroke-width="10"/>
 <path fill="#ffdb3d" d="M227 97H253V122H227Z"/><g fill="#fff"><circle cx="210" cy="85" r="7"/><circle cx="270" cy="85" r="7"/></g></g>
 <g id="shotball"><circle cx="240" cy="231" r="15" fill="#fff" stroke="#281c3a" stroke-width="2"/><path d="M240 224l7 5-3 8h-8l-3-8Z" fill="#241c3d"/></g></svg></div>
 <div class="meter"><i></i></div><div class="row" id="corners">${['Left','Centre','Right'].map((v,i)=>`<button class="btn" aria-pressed="${i===0}">${v}</button>`).join('')}</div>
 ${group([['shoot','Shoot'],['startOver','Restart']])}<div role="status">Aim left, centre or right.</div></div>`;
 const q=sel=>root.querySelector(sel),message=q('[role=status]');
 let goals=0,shots=0,target=0,marker=0,busy=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const directions=q('#corners').querySelectorAll('button');
 directions.forEach((b,i)=>b.onclick=()=>{target=i;directions.forEach(t=>t.setAttribute('aria-pressed',t===b))});
 function update(){
  q('#round').textContent=goals+' goals · '+shots+' / 5 taken';
  q('#best').textContent='Best · '+(bestRecord('pen-best')||0)+' / 5';
 }
 function loop(t){if(!busy&&shots<5){marker=reduced?.5:.5+.49*Math.sin(t*.0035);q('.meter i').style.left=marker*100+'%'}requestAnimationFrame(loop)}
 q('#startOver').onclick=()=>{if(busy)return;goals=shots=0;directions.forEach(b=>b.disabled=false);q('#shoot').disabled=false;message.textContent='New round';update()};
 q('#shoot').onclick=()=>{
  if(busy||shots===5)return;
  stadiumAudio.play('kick');busy=true;q('#shoot').disabled=q('#startOver').disabled=true;directions.forEach(b=>b.disabled=true);
  const keeper=Math.floor(Math.random()*3),miss=Math.abs(marker-.5)>.21,goal=!miss&&keeper!==target;
  const end=(target-1)*135,off=miss?-230:-168;
  q('#shotball').animate([{transform:'translate(0,0)'},{transform:'translate('+end*.45+'px,'+(off*.62)+'px)'},{transform:'translate('+end+'px,'+off+'px)'}],{duration:reduced?1:530,fill:'forwards'});
  q('#keeper').animate([{transform:'translateX(0)'},{transform:'translateX('+(keeper-1)*117+'px) rotate('+(keeper-1)*54+'deg)'}],{duration:reduced?1:470,fill:'forwards'});
  setTimeout(()=>{shots++;if(goal)goals++;
    saveRecord('pen-best',goals);paintRecords();stadiumAudio.play(goal?'crowd':miss?'miss':'clap');
    message.textContent=(goal?'Goal!':miss?'Over the bar.':'Saved!')+(shots===5?' Full time. '+goals+' out of 5.':'');
    update();
  },540);
  setTimeout(()=>{root.getAnimations({subtree:true}).forEach(a=>a.cancel());busy=false;q('#shoot').disabled=shots===5;q('#startOver').disabled=false;directions.forEach(b=>b.disabled=shots===5)},1100);
 };
 update();loop(0);
}
