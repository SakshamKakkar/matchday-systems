let dispose=()=>{};
function stopLab(){dispose();dispose=()=>{}}
function esc(s){return String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}
function newArt(i){
 const c=colors[i],blue=i===3;
 const diagram=blue?`<g transform="translate(200 108) rotate(-12)">
 ${repeat(12,n=>`<path d="M-42 -72v-30m0 174v30M-72 -42h-46m190 0h46" transform="translate(${n%4*28} 0)" opacity=".2" stroke="${c}"/>`)}
 <rect x="-70" y="-70" width="140" height="140" rx="16" fill="#143b62" stroke="${c}" stroke-width="3"/>
 <rect x="-59" y="-59" width="118" height="118" rx="10" fill="#0b2034" stroke="${c}"/>
 ${repeat(4,j=>repeat(6,k=>`<rect x="-6" y="-82" width="12" height="20" rx="3" fill="${c}" transform="rotate(${90*j}) translate(${(k-2.5)*20} 0)"/>`))}
 <text font-family="Mono" font-size="42" fill="${c}" text-anchor="middle" y="14">KV</text></g>`:
 `<g transform="translate(200 108)" stroke="${c}" fill="none">
 ${repeat(5,k=>`<circle r="${18+19*k}" opacity=".45"/><path transform="rotate(${72*k})" d="M0 0V-94" opacity=".55"/>`)}
 <polygon points="0,-80 55,-18 44,60 -40,55 -85,-28" fill="${c}" fill-opacity=".28" stroke-width="2"/>
 ${[[0,-80],[55,-18],[44,60],[-40,55],[-85,-28]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5" fill="#fff"/>`).join('')}</g>`;
 return `<svg viewBox="0 0 400 215" aria-hidden="true"><defs><pattern id="g${i}" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1" fill="${c}" opacity=".4"/></pattern></defs><rect width="400" height="215" fill="${blue?'#0b2032':'#2b1623'}"/><rect width="400" height="215" fill="url(#g${i})"/>${diagram}</svg>`
}
function notes(steps,detail,proof){
 return `<details class="notes"><summary>Architecture &amp; tests</summary><div class="steps">${steps.map(t=>`<span>${t}</span>`).join('')}</div><p>${detail}</p><p>${proof}</p><a class="btn" href="/matchday-kit.zip" download>Download source &amp; tests</a></details>`;
}
function group(items){
 return `<div class="row">${items.map(([id,label])=>`<button class="btn" id="${id}">${label}</button>`).join('')}</div>`
}
function client(lab,root){
 let session=localStorage.getItem('lab-'+lab);
 function reset(){session=crypto.randomUUID();localStorage.setItem('lab-'+lab,session)}
 if(!session)reset();
 const call=async (action='read',data={})=>{
   const res=await fetch('/api/'+lab,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({session,action,...data})});
   if(!res.headers.get('content-type')?.includes('application/json'))throw Error('API unavailable. Reload to reconnect.');
   const r=await res.json();
   if(!res.ok)throw Error(r.error);
   return r;
 };
 let busy=false;
 async function run(fn){
   if(busy)return;
   busy=true;
   const msg=root.querySelector('[role=status]');
   try{
     msg.textContent='Working…';
     const result=await fn();
     msg.textContent=result;
   }catch(e){msg.textContent=e.message}
   finally{busy=false}
 }
 return {call,reset,run};
}

function seatLab(root){
 root.innerHTML=`<p>Six fans, one seat. Race six HTTP requests or join the queue one fan at a time. A hold lasts 30 seconds.</p>
 <div class="dash"><div class="between"><small>North stand · A07</small><small id="timer"></small></div>
 <h3 id="owner">Checking seat…</h3><div id="fans" class="fans"></div><div id="queue"></div>
 ${group([['race','Race 6 fans'],['confirm','Confirm booking'],['fail','Fail payment'],['release','Release'],['reset','Reset']])}
 <div role="status"></div></div>
 ${notes(['6 clients','HTTP','Revision check','Seat + queue'],'Each write must match the stored revision. A conflict reloads the row before retrying. The waitlist follows commit order. A failed payment releases the hold and the next fan takes over. Expiry is evaluated on the next request.',
 'In a local SQLite test, 100 concurrent HTTP requests across six fan IDs produced one winning hold and five distinct waiters. See results/seat.json. Fan IDs represent simulated clients in a shared sandbox.')}`;
 const {call,run,reset}=client('seat',root);
 let active=true,latest,offset=0,updating=false;
 const q=s=>root.querySelector('#'+s);
 function render(r){
   if(!active||latest?.rev>r.rev)return;
   latest=r;offset=r.now-Date.now();
   const {holder,sale,queue}=r.state;
   q('owner').textContent=sale?'Booked by fan '+sale.fan:holder?'Held by fan '+holder.fan:'Seat available';
   q('fans').innerHTML='ABCDEF'.split('').map(f=>`<button data-fan="${f}" class="${(holder||sale)?.fan===f?'winner':''}" ${sale||queue.includes(f)||holder?.fan===f?'disabled':''}>Fan ${f}</button>`).join('');
   q('fans').querySelectorAll('button').forEach(b=>b.onclick=()=>run(async()=>{const res=await call('hold',{fan:b.dataset.fan});render(res);return res.msg}));
   q('queue').textContent=queue.length?'Waitlist · '+queue.map(f=>'Fan '+f).join('  /  '):'Waitlist empty';
   for(const id of ['confirm','release','fail'])q(id).disabled=!holder;
   q('race').disabled=!!sale||!!holder;
   tick();
 }
 function tick(){
   if(!latest||!active)return;
   const h=latest.state.holder;
   const t=h?Math.max(0,Math.ceil((h.until-Date.now()-offset)/1000)):0;
   q('timer').textContent=h?t+'s remaining':'';
   if(h&&!t&&!updating){
     updating=true;
     call().then(r=>{render(r);root.querySelector("[role=status]").textContent="Hold expired · "+(r.state.holder?"next fan promoted":"seat released")}).catch(()=>{q('timer').textContent='Reconnecting…'}).finally(()=>{updating=false});
   }
 }
 const timer=setInterval(tick,500);dispose=()=>{active=false;clearInterval(timer)};
 q('race').onclick=()=>run(async()=>{
   const replies=await Promise.all('ABCDEF'.split('').map(fan=>call('hold',{fan})));
   const state=await call();render(state);
   return replies.filter(x=>x.msg==='Hold granted').length+' winning hold · '+state.state.queue.length+' waiting';
 });
 for(const action of ['confirm','release','fail'])q(action).onclick=()=>run(async()=>{
   try{const r=await call(action,latest.state.holder);render(r);return r.msg}
   catch(e){render(await call());throw e}
 });
 q('reset').onclick=()=>run(async()=>{reset();latest=null;render(await call());return 'New sandbox ready'});
 run(async()=>{render(await call());return latest?.state.sale?'Booking complete. Reset to open a new sale.':latest?.state.holder?'A hold is active. Confirm or release it.':'Choose a fan or start the race.'});
}
function ledgerLab(root){
 root.innerHTML=`<p>Simulate a transfer, lose the response and retry with the same ID. All balances are fictional.</p>
 <div class="dash"><div id="balances" class="balances"></div>
 <label>Amount in rupees <input id="amount" type="number" min="1" max="2000" step="1" value="500"></label>
 ${group([['pay','Pay'],['lost','Pay + timeout'],['retry','Retry'],['refund','Refund latest'],['reset','Reset']])}
 <div role="status"></div><div id="history"></div></div>
 ${notes(['Request ID','Risk checks','Balanced entries','Receipt'],'Balances are derived from paired entries in integer paise. A reversal adds a new entry. The API rejects changed amounts on retry, transfers above ₹1,000 and more than three payments in ten seconds. The timeout button hides the first successful response to exercise recovery.',
 'The API test submits 24 copies of one payment, then checks the balances and reversal. The Python tests include an injected failure between entries.')}`;
 const {call,run,reset}=client('ledger',root);
 const q=s=>root.querySelector('#'+s),money=v=>'₹'+(v/100).toLocaleString('en-IN');
 let latest,previous=JSON.parse(localStorage.getItem('payment')||'null');
 function render(r){
   latest=r;
   q('balances').innerHTML=`<div>Fan wallet<b>${money(r.wallet)}</b></div><div>Club<b>${money(r.club)}</b></div><div>${r.balanced?'Balanced':'Mismatch'}<b>${money(r.wallet+r.club)}</b></div>`;
   q('history').innerHTML=`<table><thead><tr><th>Receipt</th><th>Fan</th><th>Club</th></tr></thead><tbody>${r.state.journal.slice().reverse().map(t=>`<tr><td>${esc(t.id.slice(0,8))}</td><td>${money(t.debit)}</td><td>${money(t.credit)}</td></tr>`).join('')}</tbody></table>`;
 }
 function send(lost){
   run(async()=>{
     const amount=Number(q('amount').value)*100;
     if(!Number.isInteger(amount)||!q('amount').checkValidity())throw Error('Enter whole rupees from 1 to 2,000.');
     previous={id:crypto.randomUUID(),amount};
     localStorage.setItem('payment',JSON.stringify(previous));
     const r=await call('pay',previous);
     if(lost)return 'Response lost · displayed balances are stale. Retry to reconcile.';
     render(r);return r.msg;
   })
 }
 q('lost').onclick=()=>send(true);q('pay').onclick=()=>send(false);
 q('retry').onclick=()=>run(async()=>{
   if(!previous)throw Error('Start a payment first.');
   const r=await call('pay',previous);render(r);return r.msg;
 });
 q('refund').onclick=()=>run(async()=>{
   const journal=latest.state.journal;
   const t=journal.slice().reverse().find(t=>t.credit>0&&!journal.some(e=>e.ref===t.id));
   if(!t)throw Error('No refundable payment.');
   const r=await call('refund',{id:crypto.randomUUID(),amount:t.credit,ref:t.id});
   render(r);return r.msg;
 });
 q('reset').onclick=()=>run(async()=>{reset();previous=null;localStorage.removeItem('payment');render(await call());return 'Ledger reset'});
 run(async()=>{render(await call());return latest.state.journal.length?'Journal restored and reconciled.':'Opening funds · ₹2,000'});
}
function cacheLab(root){
 root.innerHTML=`<p>Run cache commands against a five-key sandbox. Accessing a key moves it to the front. The sixth key evicts the least recently used one.</p>
 <div class="dash"><small>Most recent first</small><div id="keys"></div>
 <form><input aria-label="Cache command" value="SET score 2-1 EX 60" maxlength="175"><button class="btn">Run</button></form>
 ${group([['get','GET score'],['ttl','TTL score'],['fill','Fill 6 keys'],['reset','Reset']])}
 <div role="status"></div><div id="cmdOutput"></div></div>
 ${notes(['TCP client','RESP2 parser','Hash map + LRU','Snapshot'],'This hosted HTTP console implements the same cache commands in JavaScript. The download contains a separate C++17 TCP server with binary-safe values, thread-safe access, SAVE snapshots and read-only replication. Try PING, SET, GET, TTL, DEL or KEYS *.',
 'The native server test checks expiry, LRU eviction, restart and replication. The benchmark records 5,000 single-client loopback GET latencies in results/cache.json.')}`;
 const {call,run,reset}=client('cache',root),input=root.querySelector('input');
 const output=root.querySelector('#cmdOutput');
 let current;
 function update(r){
   current=r;
   root.querySelector('#keys').innerHTML=r.state.items.map(t=>`<div><b>${esc(t.key)}</b> ${esc(t.value)}</div>`).join('')||'Empty cache';
 }
 async function command(cmd){
   const r=await call('exec',{command:cmd});update(r);
   const line=document.createElement('div');
   line.textContent='$ '+cmd+'  ·  '+r.msg;output.prepend(line);
   if(output.children.length>6)output.lastChild.remove();
   return r.msg;
 }
 root.querySelector('form').onsubmit=e=>{e.preventDefault();run(()=>command(input.value))};
 for(const id of ['get','ttl'])root.querySelector('#'+id).onclick=()=>run(()=>command(id.toUpperCase()+' score'));
 root.querySelector('#fill').onclick=()=>run(async()=>{
   let msg;for(let n=1;n<=6;n++)msg=await command('SET k'+n+' '+n);return msg;
 });
 root.querySelector('#reset').onclick=()=>run(async()=>{reset();update(await call());output.textContent='';return 'Cache cleared'});
 run(async()=>{update(await call());return 'Ready · try SET score 2-1 EX 60'});
 const timer=setInterval(()=>{
   if(current?.state.items.some(t=>t.end&&t.end<Date.now()))run(async()=>{update(await call());return 'Expired keys removed'});
 },1000);dispose=()=>clearInterval(timer);
}

