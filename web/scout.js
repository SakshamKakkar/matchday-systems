// All sample players and ratings are synthetic. Imported CSV stays in the browser.
const axes=['Finishing','Passing','Dribbling','Pressing','Defending'];
function sampleSquad(){
 const names=['Ayan Sen','Leo Vale','Ivo Costa','Rayan Das','Milan Noor','Ben West','Teo Cruz','Neil Rai','Omar Costa','Sami Roy','Jai Silva','Kai Gill','Rio Singh','Ian Rao','Kabir Malik','Jules Hart','Tariq Khan','Tom Cole','Rohit Sen','Oli Finn','Axel Park','Vik Shah','Dani Lake','Luis Mira','Avi Ray','Eli Sol','Kian Lee','Dev Rana','Tony Holt','Liam Kane','Noah Dias','Arin Bose','Zane Kim','Levi Ash','Sam Dean','Jin Moon'];
 const roles=['Forward','Winger','Midfielder','Defender'];
 const base=[[85,66,74,65,35],[70,75,85,68,40],[58,83,71,79,64],[34,65,57,76,85]];
 return names.map((name,i)=>({name,role:roles[i%4],price:3+(i*17%40),age:18+(i*7%15),
  stats:base[i%4].map((v,k)=>Math.min(99,v+Math.round(12*Math.sin(17*i+4*k))))}));
}
function readSquad(text){
 const lines=text.trim().split(/\r?\n/);
 if(lines.shift()?.trim().toLowerCase()!=='name,role,age,price,finishing,passing,dribbling,pressing,defending'||lines.length<2||lines.length>500)
   throw Error('Use the sample header and 2–500 rows.');
 return lines.map((line,i)=>{
   const [name,role,...nums]=line.split(',').map(s=>s.trim());
   const [age,price,...stats]=nums.map(Number);
   if(!name||name.length>50||!['Forward','Winger','Midfielder','Defender'].includes(role)||nums.length!==7||
     nums.some(n=>!n||!Number.isFinite(Number(n)))||age<16||age>60||price<=0||price>1000||stats.some(x=>x<0||x>100))
       throw Error('Invalid data at row '+(i+2));
   return {name,role,price,age,stats};
 });
}
const tactics={'Balanced':[1,1,1,1,1],'High press':[1,1,1,4,2],'Possession':[1,4,2,1,1],'Counterattack':[3,1,3,1,1]};
function rankPlayers(pool,target,style,budget,role,maxAge,sort){
 const weights=tactics[style],total=weights.reduce((a,b)=>a+b);
 const scaled=stats=>stats.reduce((s,v,i)=>s+v*weights[i]/total,0);
 return pool.filter(p=>p!==target&&p.price<=budget&&p.age<=maxAge&&(role==='Any'||p.role===role)).map(p=>{
   const distance=Math.sqrt(scaled(p.stats.map((v,i)=>(v-target.stats[i])**2)));
   const fit=scaled(p.stats);
   return {...p,similar:100-distance,fit,value:fit/p.price};
 }).sort((a,b)=>b[sort]-a[sort]||a.price-b.price);
}
function scoutLab(root,pro=null){
 let pool=sampleSquad(),chosen=0;
 const options=a=>a.map(v=>`<option>${esc(v)}</option>`).join('');
 root.innerHTML=`<p>Scout a fictional squad using weighted nearest neighbours, or import your own ratings.</p>
 <div class="dash">
 <form id="query"><input aria-label="Scouting query" placeholder="Pressing wingers under €25m"><button class="btn">Search</button></form>
 <div class="selectors">
 <label>Similar to<select id="target"></select></label>
 <label>Position<select id="role">${options(['Any','Forward','Winger','Midfielder','Defender'])}</select></label>
 <label>Style<select id="style">${options(Object.keys(tactics))}</select></label>
 <label>Max price (€m)<input id="budget" value="35" min="0" max="1000" type="number"></label>
 <label>Max age<input id="age" value="35" min="16" max="60" type="number"></label>
 <label>Rank by<select id="sort"><option value="similar">Similarity</option><option value="fit">Tactical fit</option><option value="value">Fit per €m</option></select></label>
 </div>
 <div role="status"></div><div id="compare"></div><div id="rank"></div>
 <div class="row"><label class="btn">Import CSV<input hidden type="file" accept=".csv" id="csv"></label><a class="btn" href="/players.csv" download>Sample CSV</a><button class="btn" id="restore">Reset</button></div>
 </div>
 ${notes(['Player ratings','Weighted distance','Budget filter','Shortlist'],'Ratings use a common 0–100 scale. Similarity is 100 minus weighted root mean square distance to the reference. Fit is a weighted mean. Fit per €m is a simple value proxy. The query parser recognises positions, tactics and budget phrases such as “pressing wingers under €25m”.',
 'Use the CSV header as provided. Each row needs a role, age, price in millions of euros and five ratings. Use simple comma-separated fields without embedded commas. Files stay on this device. The sample data and prices are fictional.')}`;
 const q=id=>root.querySelector('#'+id);
 if(pro){
   root.querySelector('p').textContent='Estimate transfer fees and next-season ratings using synthetic training data. Select a candidate to compare the projection with the asking price.';
   q('sort').insertAdjacentHTML('afterbegin','<option value="total">Overall fit</option><option value="gap">Price gap</option><option value="rating">Next rating</option>');
   q('sort').value='total';
   q('compare').insertAdjacentHTML('beforebegin','<div id="outlook"></div>');
   q('restore').insertAdjacentHTML('afterend','<button class="btn" id="saveRank">Export shortlist</button>');
   root.querySelector('.notes').outerHTML=notes(['11 features','Ridge regression','Tactical fit','Shortlist'],'Two ridge models estimate log transfer fee and next-season rating. The similarity calculation compares 11 features covering skills, age and position. Overall fit combines similarity (40%), tactical fit (35%) and predicted rating (25%). A positive gap means the estimate exceeds the asking price.',
   'Training uses 480 synthetic records. Mean absolute errors on 120 held-out samples are €'+pro.mae[0].toFixed(2)+'m and '+pro.mae[1].toFixed(2)+' rating points. These figures describe the simulation only. Imported ratings remain local and do not retrain the models.');
 }
 function setPool(){
   q('target').innerHTML=pool.map((p,i)=>`<option value="${i}">${esc(p.name)}</option>`).join('');
   chosen=0;update();
 }
 function update(){
   const target=pool[Number(q('target').value)];
   let results=rankPlayers(pool,target,q('style').value,+q('budget').value,q('role').value,+q('age').value,q('sort').value);
   if(pro){
    results=scorePro(results,pro,target,q('sort').value);
    q('saveRank').disabled=!results.length;
    q('saveRank').onclick=()=>exportRank(results);
    q('outlook').innerHTML='';
   }
   const status=root.querySelector('[role=status]');
   status.textContent=results.length+' matches · '+pool.length+' players';
   if(!results.length){q('compare').textContent='Expand the budget or widen your filters.';q('rank').innerHTML='';return}
   const top=results.slice(0,5);
   chosen=Math.min(chosen,top.length-1);
   const player=top[chosen];
   if(pro)q('outlook').innerHTML=`<h3>${esc(player.name)}</h3><small>${player.role} · ${player.age} years · €${player.price}m asking price</small>
    <div class="visionStats"><span>Model fee<b>€${player.fee.toFixed(1)}m</b></span><span>Next rating<b>${player.rating.toFixed(1)}</b></span><span>Price gap<b>€${player.gap.toFixed(1)}m</b></span><span>Overall<b>${player.total.toFixed(1)}</b></span></div>`;
   const point=(i,r)=>[120+r*Math.sin(2*Math.PI*i/5),107-r*Math.cos(2*Math.PI*i/5)].join(',');
   const poly=(arr,c)=>`<polygon points="${arr.map((v,i)=>point(i,.9*v)).join(' ')}" stroke="${c}" stroke-width="2" fill="${c}" fill-opacity=".18"/>`;
   q('compare').innerHTML=`<div class="compare"><svg viewBox="0 0 240 215" aria-hidden="true">${[20,40,60,80,100].map(r=>poly(Array(5).fill(r),'#83989955')).join('')}${poly(target.stats,'#51d7b0')}${poly(player.stats,'#eb7699')}</svg>
    <table><thead><tr><th>Skill</th><th style="color:var(--accent)">${esc(target.name)}</th><th style="color:var(--tint)">${esc(player.name)}</th></tr></thead>
    <tbody>${axes.map((n,i)=>`<tr><td>${n}</td><td>${target.stats[i]}</td><td>${player.stats[i]}</td></tr>`).join('')}</tbody></table></div>`;
   q('rank').innerHTML=`<table><thead><tr><th>Compare</th><th>Age</th><th>€m</th><th>Similar</th><th>Fit</th><th>Fit/€m</th></tr></thead><tbody>${top.map((p,i)=>`<tr><td><button aria-pressed="${chosen===i}">${esc(p.name)}</button></td><td>${p.age}</td><td>${p.price}</td><td>${p.similar.toFixed(1)}</td><td>${p.fit.toFixed(1)}</td><td>${p.value.toFixed(1)}</td></tr>`).join('')}</tbody></table>`;
   q('rank').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{chosen=i;update()});
 }
 root.querySelectorAll('.selectors input,select').forEach(el=>el.onchange=()=>{chosen=0;update()});
 q('query').onsubmit=e=>{
   e.preventDefault();
   const term=q('query').querySelector('input').value.toLowerCase();
   const limit=term.match(/(?:under|below|max|up to)\s*€?\s*(\d+(\.\d+)?)/);
   const role=['Forward','Winger','Midfielder','Defender'].find(r=>term.includes(r.toLowerCase()))||(/striker/.test(term)?'Forward':'Any');
   const style=/press/.test(term)?'High press':/possession/.test(term)?'Possession':/counter/.test(term)?'Counterattack':'Balanced';
   if(!limit&&role==='Any'&&style==='Balanced'&&!/similar|value|cheap/.test(term)){
     root.querySelector('[role=status]').textContent='Try a position, playing style or budget, e.g. wingers under €25m.';return;
   }
   q('role').value=role;q('style').value=style;
   q('sort').value=/value|cheap/.test(term)?'value':style==='Balanced'?'similar':'fit';
   if(limit)q('budget').value=limit[1];
   chosen=0;update();
 };
 q('csv').onchange=async()=>{
   try{
     const f=q('csv').files[0];if(!f)return;
     if(f.size>150000)throw Error('CSV exceeds 150 KB');
     pool=readSquad(await f.text());setPool();
   }catch(e){root.querySelector('[role=status]').textContent=e.message}
 };
 q('restore').onclick=()=>scoutLab(root,pro);
 setPool();
}
