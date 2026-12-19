function matchLab(root){
 root.innerHTML=`<p>Stream a fictional 90-minute match in 23 seconds. Select a player to inspect their shot locations and expected goals (xG).</p>
 <div class="dash">
 <div class="between"><b id="score"></b><small id="minute"></small></div>
 <div id="map"></div>
 <input id="seek" type="range" min="0" max="30" value="0" aria-label="Replay position">
 <div class="between"><label>Player <select id="player">${['All','Sam','Rio','Dev','Ari'].map(n=>'<option>'+n+'</option>').join('')}</select></label><label><input id="heat" type="checkbox" checked> Heatmap</label></div>
 ${group([['play','Play match'],['step','Next shot'],['reset','Restart']])}
 <div role="status"></div><div id="stats"></div></div>
 ${notes(['Fixture','Event stream','Sequence check','Shot map'],'A server-sent event delivers each shot. The client resumes from the last processed sequence, skips repeats and fills gaps from the fixture. The heatmap shows shot locations. The illustrative xG formula uses distance and angle to goal. It has not been calibrated against professional matches.',
 'The stream test reconnects after event 29 and checks that only event 30 arrives. The Python tests cover replay with duplicates and out-of-order events.')}`;
 const q=s=>root.querySelector('#'+s);
 let fixture=[],n=0,stream=null,live=true;
 function draw(){
   const all=fixture.slice(0,n),player=q('player').value;
   const shots=all.filter(e=>player==='All'||e.player===player);
   q('score').textContent='North '+all.filter(e=>!e.side&&e.goal).length+' – '+all.filter(e=>e.side&&e.goal).length+' South';
   q('minute').textContent=n===30?'Full time':(all.at(-1)?.minute||0)+'′';
   q('seek').value=n;
   q('map').innerHTML=`<svg viewBox="-18 -18 1086 716" aria-label="Shot locations. Mint for North, amber for South. White rings mark goals." role="img">
   <defs><radialGradient id="hot"><stop stop-color="#ffcc61" stop-opacity=".95"/><stop offset="1" stop-color="#f05637" stop-opacity="0"/></radialGradient></defs>
   <rect x="-18" y="-18" width="1086" height="716" fill="#093a30" rx="25"/>
   <g color="#74bfa3">${markings}</g>
   ${q('heat').checked?shots.map(e=>`<circle cx="${e.x*10}" cy="${e.y*6.8}" r="116" fill="url(#hot)"/>`).join(''):''}
   ${shots.map(e=>`<circle cx="${e.x*10}" cy="${e.y*6.8}" r="${e.goal?17:10}" stroke="${e.goal?'white':'#041a15'}" stroke-width="4" fill="${colors[e.side]}"><title>${e.player} · ${e.minute}′ · ${e.xg} xG</title></circle>`).join('')}</svg>`;
   const e=all.at(-1);
   root.querySelector('[role=status]').textContent=e?e.minute+'′ · '+e.player+' · '+(e.goal?'GOAL':'Shot')+' · '+e.xg+' xG':'Ready for kick-off';
   q('stats').innerHTML=`<table><thead><tr><th>Player</th><th>Shots</th><th>xG</th><th>Goals</th></tr></thead><tbody>${['Sam','Rio','Dev','Ari'].filter(name=>player==='All'||player===name).map(name=>{
    const rows=shots.filter(e=>e.player===name);
    return `<tr><td>${name}</td><td>${rows.length}</td><td>${rows.reduce((s,t)=>s+t.xg,0).toFixed(2)}</td><td>${rows.filter(e=>e.goal).length}</td></tr>`
   }).join('')}</tbody></table>`;
 }
 function pause(){stream?.close();stream=null;q('play').textContent=n===30?'Replay':n?'Resume':'Play match'}
 dispose=()=>{live=false;pause()};
 q('seek').oninput=()=>{n=Math.min(fixture.length,+q('seek').value);pause();draw()};
 q('heat').onchange=q('player').onchange=draw;
 q('reset').onclick=()=>{n=0;pause();draw()};
 q('step').onclick=()=>{n=Math.min(fixture.length,n+1);pause();draw()};
 q('play').disabled=true;draw();
 fetch('/api/match').then(r=>r.json()).then(data=>{
   if(!live)return;
   fixture=data;q('play').disabled=false;
   q('play').onclick=()=>{
     if(stream){pause();return}
     if(n===30){n=0;draw()}
     const source=new EventSource('/api/stream?from='+n);
     stream=source;q('play').textContent='Pause';
     source.onmessage=event=>{
       if(source!==stream)return;
       const shot=JSON.parse(event.data);
       if(shot.seq<=n)return;
       fixture[shot.seq-1]=shot;n=shot.seq;draw();
       if(n===fixture.length)pause();
     };
     source.onerror=()=>{if(source===stream)root.querySelector('[role=status]').textContent='Reconnecting to the match…'};
   };
 }).catch(()=>{root.querySelector('[role=status]').textContent='Unable to load fixture. Reopen to retry.'});
}
