// These browser examples illustrate the case studies with fictional inputs.
function priceImpact(price,conversion){
 const costPerViewer=20, viewers=20000, oldPrice=100, baseline=5;
 const original=viewers*(baseline/100)*(oldPrice-costPerViewer);
 const proposed=viewers*(conversion/100)*(price-costPerViewer);
 return {original,proposed,change:proposed-original,breakEven:100*original/(viewers*(price-costPerViewer))};
}
function stressImpact(shock,coverage){
 const loans=10000, startingPercent=3;
 return {gnpa:startingPercent+shock,extra:loans*shock/100,provision:loans*shock/100*coverage/100};
}
function sliders(el,controls,explain,compute){
 el.innerHTML='<p>'+explain+'</p>'+controls.map(([label,low,high,step,value],i)=>`<label for="slider-${i}">${label}<b></b></label><input id="slider-${i}" type="range" min="${low}" max="${high}" step="${step}" value="${value}">`).join('')+'<div class="result" aria-live="polite"></div>';
 const ranges=[...el.querySelectorAll('input')];
 function refresh(){
   const values=ranges.map((r,i)=>{
     const value=Number(r.value);
     r.previousElementSibling.querySelector('b').textContent=controls[i][5](value);
     return value;
   });
   el.querySelector('.result').innerHTML=compute(...values);
 }
 ranges.forEach(r=>r.oninput=refresh);
 refresh();
}
function reviewExample(el){
 const feedback=[
 ['Pacing','The recap lasted so long that I skipped the first minute.','Test a shorter recap before the opening scene.'],
 ['Clarity','I couldn’t tell whether the last scene was a flashback.','Try a visual cue when the timeline changes.'],
 ['Dialogue','The two leads sound exactly alike.','Review each lead’s vocabulary in the opening exchange.']
 ];
 const decisions=feedback.map(()=>null);
 let chosen=0;
 function draw(){
   const [type,quote,action]=feedback[chosen];
   el.innerHTML=`<p>Check the suggestion against the viewer’s words, then make a decision.</p>
    <div class="row">${feedback.map(([name],i)=>`<button class="btn" aria-pressed="${chosen===i}">${name}</button>`).join('')}</div>
    <blockquote>“${quote}”</blockquote><p>${action}</p>
    <div class="row"><button class="btn" aria-pressed="${decisions[chosen]==='Approved'}">Approve</button>
    <button class="btn" aria-pressed="${decisions[chosen]==='Returned'}">Send back</button></div>
    <div class="result" aria-live="polite">${decisions[chosen]||'Awaiting review'} · ${decisions.filter(Boolean).length} of 3 reviewed</div>`;
   el.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
     if(i<3)chosen=i;else decisions[chosen]=i===3?'Approved':'Returned';
     draw();el.querySelectorAll('button')[i].focus();
   });
 }
 draw();
}

const floorNodes=[[35,108],[112,108],[112,36],[234,36],[314,108],[234,108],[112,180],[234,180]];
const floorEdges=[[0,1,12],[1,2,10],[2,3,18],[3,5,10],[5,4,12],[1,5,18],[1,6,12],[6,7,19],[7,5,12]];
function bestRoute(graph,start,end){
 const dist=new Map([[start,0]]),parents=new Map(),seen=new Set();
 while(true){
   const next=[...dist].filter(([id])=>!seen.has(id)).sort((a,b)=>a[1]-b[1])[0];
   if(!next)return null;
   const [u,cost]=next;
   if(u===end)break;
   seen.add(u);
   for(const [a,b,w] of graph){
     if(a!==u&&b!==u)continue;
     const v=a===u?b:a;
     if(cost+w<(dist.get(v)??Infinity)){dist.set(v,cost+w);parents.set(v,u)}
   }
 }
 const path=[end];
 while(path[0]!==start)path.unshift(parents.get(path[0]));
 return {path,distance:dist.get(end)};
}
function indoorExample(el){
 el.innerHTML=`<p>Find the shortest walk from the entrance. Close the central corridor to reroute around it.</p>
 <label>Destination <select><option value="4">Lab</option><option value="3">Library</option><option value="7">Café</option></select></label>
 <div class="mapPreview"></div>
 <label><input type="checkbox"> Close central corridor</label><div class="result" aria-live="polite"></div>`;
 const select=el.querySelector('select'),blocked=el.querySelector('input');
 function draw(){
   const graph=floorEdges.filter(([a,b])=>!blocked.checked||a!==1||b!==5);
   const {path,distance}=bestRoute(graph,0,+select.value);
   el.querySelector('.mapPreview').innerHTML=`<svg viewBox="0 0 350 213" role="img" aria-label="Shortest path to ${select.selectedOptions[0].text}">
   ${floorEdges.map(([a,b])=>`<line x1="${floorNodes[a][0]}" y1="${floorNodes[a][1]}" x2="${floorNodes[b][0]}" y2="${floorNodes[b][1]}" stroke="var(--edge)" stroke-width="8" ${blocked.checked&&a===1&&b===5?'stroke-dasharray="7 8"':''}/>`).join('')}
   <polyline points="${path.map(i=>floorNodes[i].join(',')).join(' ')}" stroke="var(--hue)" fill="none" stroke-width="5"/>
   ${floorNodes.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="7" fill="${path.includes(i)?'var(--hue)':'var(--mute)'}"/>`).join('')}
   <g fill="currentColor" text-anchor="middle" font-size="15"><text x="35" y="85">Entry</text><text x="314" y="85">Lab</text><text x="234" y="18">Library</text><text x="234" y="205">Café</text></g></svg>`;
   el.querySelector('.result').textContent=distance+' m to the '+select.selectedOptions[0].text.toLowerCase();
 }
 blocked.onchange=select.onchange=draw;draw();
}
function mountExample(kind,el){
 const rupees=n=>'₹'+Math.round(n).toLocaleString('en-IN');
 const pct=n=>n+'%';
 if(kind==='zo-play')sliders(el,[['New price',50,150,5,85,rupees],['New conversion',1,15,.1,6.5,pct]],
 'Assume 20,000 viewers, 5% conversion at ₹100 and a ₹20 cost per paying viewer. Try changing the offer.',
 (p,c)=>{
   const r=priceImpact(p,c);
   return `Break-even conversion <strong>${r.breakEven.toFixed(2)}%</strong>Contribution change <b>${r.change<0?'−':'+'}${rupees(Math.abs(r.change))}</b>`;
 });
 if(kind==='finops')sliders(el,[['Increase in bad loans',0,6,.25,1,n=>n+' pp'],['Provision coverage',20,100,5,60,pct]],
 'Start with a fictional ₹10,000 crore loan book and 3% gross non-performing assets. Apply a shock in percentage points (pp).',
 (s,c)=>{
   const r=stressImpact(s,c);
   return `Additional provision <strong>₹${Number(r.provision.toFixed(2))} crore</strong>New bad loan ratio <b>${r.gnpa}%</b>`;
 });
 if(kind==='storyops')reviewExample(el);
 if(kind==='indoor-wifi')indoorExample(el);
}
if(typeof document!=='undefined'&&document.querySelector('#example'))mountExample(document.querySelector('#example').dataset.case,document.querySelector('#model'));

