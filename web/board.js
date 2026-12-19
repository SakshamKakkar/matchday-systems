if($('#field')){
 const team=[
 ['StadiumOS',9,20,24,'#d51b59','Ticket queues, seat holds and crash recovery.','SQL JavaScript','/playground/stadiumos/'],
 ['PitchVision',7,51,16,'#225bca','Track players and find highlights in a local video.','Vision JavaScript','/playground/pitchvision/'],
 ['ScoutIQ Pro',10,80,24,'#7843bd','Compare profiles and estimate transfer values.','ML JavaScript','/playground/scoutiq-pro/'],
 ['ZO Play',8,29,50,'#b4480b','Test the break-even point of a new paywall.','Python SQL','/projects/zo-play/'],
 ['StoryOps',11,71,50,'#067875','Connect audience feedback to human review.','AI Product','/projects/storyops/'],
 ['FinOps',4,33,77,'#1762bd','Explore risk and stress-test a loan book.','ML SQL','/projects/finops/'],
 ['PocketKV',5,67,77,'#b02065','Try a cache with expiry and LRU eviction.','C++','/playground/pocketkv/']
 ];
 const shirt=(n,c)=>`<svg viewBox="0 0 80 72" aria-hidden="true"><g stroke-linejoin="round">
 ${['#fffdf2','#26173a'].map((s,i)=>`<path d="M28 6L14 10 2 26 16 37 21 31 20 66H60L59 31 64 37 78 26 66 10 52 6Q40 16 28 6Z" fill="${c}" stroke="${s}" stroke-width="${i?1.7:6}"/>`).join('')}
 <path d="M21 32L26 26 26 61H58L59 66H20Z" opacity=".14"/>
 <path d="M28 7Q40 24 52 7M7 21L20 31M60 31L73 21" fill="none" stroke="#fff9da" stroke-width="3"/>
 <path d="M22 11L13 20M58 11L67 20" stroke="#fff" stroke-width="2"/>
 <text x="40" y="51" text-anchor="middle" font-size="31" font-weight="700" fill="white">${n}</text></g></svg>`;
 $('#field').innerHTML=`<svg viewBox="0 0 680 450" aria-hidden="true">
 <defs><pattern id="grass" patternUnits="userSpaceOnUse" width="115" height="450"><rect width="58" height="450" fill="#fff" opacity=".12"/></pattern><pattern id="blade" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".72" fill="#254c48" opacity=".22"/></pattern></defs>
 <rect width="680" height="450" fill="#96ddae"/><rect width="680" height="450" fill="url(#grass)"/><rect width="680" height="450" fill="url(#blade)"/>
 <g fill="none" stroke="#fffee9" stroke-width="3.2">
 <rect x="22" y="21" width="636" height="408" rx="4"/>
 <circle cx="340" cy="225" r="61"/><path d="M340 21V429"/>
 ${['','translate(680) scale(-1 1)'].map(t=>`<g transform="${t}"><path d="M22 103h93v244H22M22 166h39v118H22M115 178q49 47 0 94M22 188H9v74h13M22 44q23 0 23-23M22 406q23 0 23 23"/><circle fill="#fff" cx="83" cy="225" r="3"/></g>`).join('')}
 </g>
 <path id="run" stroke="#244c44" opacity=".75" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="5 8" d="M340 225 Q254 130 136 108 Q232 36 347 72 Q457 32 544 108 Q573 190 483 225 Q390 246 456 346 Q340 406 224 346 Q136 322 197 225 Q273 254 340 225Z"/>
 <g class="traveller"><circle r="8" fill="white" stroke="#30213b" stroke-width="3"/><animateMotion dur="18s" repeatCount="indefinite"><mpath href="#run"/></animateMotion></g>
 <g transform="translate(340 225)" stroke="#26203b" stroke-width="2.2" fill="#26203b">
 <circle r="26" fill="#fffdf1"/><path d="M0-11 11-3 7 9H-7L-11-3ZM-9-24 0-18 9-24Q0-28-9-24ZM23-12 17-5 23 9Q29 0 23-12ZM-23-12 -17-5 -23 9Q-29 0-23-12ZM-19 17 -12 15 -4 25ZM18 18 12 15 4 25Z"/>
 <path d="M0-11V-20M-11-3-19-6M11-3 19-6M-7 9-13 17M7 9 13 17" fill="none"/></g></svg>
 ${team.map(([name,n,x,y,c,,,url])=>`<a class="shirt" aria-label="${name}" style="left:${x}%;top:${y}%;--ink:${c}" href="${url}">${shirt(n,c)}<span>${name}</span></a>`).join('')}`;
 $('#filters').innerHTML=['All','Python','SQL','JavaScript','ML','AI','C++','Vision'].map((f,i)=>`<button aria-pressed="${!i}">${f}</button>`).join('');
 const links=$('#field').querySelectorAll('.shirt');
 let selected='All';
 function display(i){
   const p=team[i],visible=team.filter(t=>t[6].includes(selected));
   $('#pinTitle').textContent=p?p[0]:selected==='All'?'Seven projects on the pitch':selected+' · '+visible.length+' project'+(visible.length===1?'':'s');
   $('#pinCopy').textContent=p?p[5]:selected==='All'?'Pick a shirt to open a project, or filter by skill.':visible.map(t=>t[0]).join(' · ');
   $('.pinInfo').style.borderColor=p?p[4]:'';
   links.forEach((a,j)=>a.classList.toggle('dim',p?i!==j:selected!=='All'&&!team[j][6].includes(selected)));
 }
 links.forEach((a,i)=>{a.onmouseenter=a.onfocus=()=>display(i);a.onmouseleave=a.onblur=()=>display()});
 $('#filters').querySelectorAll('button').forEach(b=>b.onclick=()=>{
   selected=b.textContent;$('#filters').querySelectorAll('button').forEach(t=>t.setAttribute('aria-pressed',t===b));display();
 });
 function updateTime(){$('#delhi').textContent=new Intl.DateTimeFormat('en-IN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(new Date())+' IST'}
 updateTime();setInterval(updateTime,15000);
}
