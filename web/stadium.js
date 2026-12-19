function stadiumLab(root){
 root.innerHTML=`<p>Pick a seat and race eight fans. Four fans can check out at once across the stand. Each hold lasts 45 seconds.</p>
 <div class="dash"><div class="between"><small>North stand · ₹750 per ticket</small><b id="sold"></b></div>
 <div class="seatGrid"></div><div class="between"><b id="selection"></b><small id="room"></small></div>
 ${group([['join','Join queue'],['peak','Race 8 fans'],['clearSale','New sale']])}
 <div id="check"></div><div class="row" id="decide"><button class="btn" data-pay="ok">Confirm</button><button class="btn" data-pay="fail">Decline</button><button class="btn" data-pay="crash">Interrupt checkout</button></div>
 <div role="status"></div><div id="events"></div></div>
 ${notes(['Queue','Seat hold','Authorisation','Ticket'],'Every write checks the SQL revision. The first eligible fan gets a timed hold. Interrupted checkouts persist a pending order. Retrying the same token returns the original receipt. Payments are fictional.','Run node tests/stadium.mjs to race two HTTP processes against a shared SQLite file, stop one after authorisation and replay settlement on the other.') }`;
 const q=id=>root.querySelector('#'+id),{call,run,reset}=client('stadium',root);
 let selected=7,s,offset=0,rev=0,busy=false;
 const code=n=>'N'+String(n).padStart(2,'0');
 function current(){return s.holds.find(h=>h.seat===selected)}
 function view(){
   q('sold').textContent=s.sales.length+' / 24 sold';
   q('room').textContent=s.queue.length+' waiting · '+(s.holds.length+s.orders.length)+'/4 in checkout';
   q('selection').textContent=code(selected)+' · '+s.queue.filter(f=>f.seat===selected).length+' waiting';
   root.querySelector('.seatGrid').innerHTML=repeat(24,j=>{
     const n=j+1,type=s.sales.some(x=>x.seat===n)?'sold':s.orders.some(x=>x.seat===n)?'pending':s.holds.some(x=>x.seat===n)?'held':'free';
     return `<button class="${type}" aria-label="Seat ${code(n)} · ${type}" aria-pressed="${selected===n}">${code(n)}</button>`;
   });
   root.querySelectorAll('.seatGrid button').forEach((b,i)=>b.onclick=()=>{selected=i+1;view()});
   const order=s.orders.find(h=>h.seat===selected),ticket=s.sales.find(h=>h.seat===selected),h=current();
   q('join').disabled=q('peak').disabled=!!(ticket||order);
   q('decide').hidden=!h;
   q('check').innerHTML=ticket?`<b>Sold to ${ticket.fan}</b> · Receipt ${ticket.receipt.slice(0,8)} <button class="btn">Retry receipt</button>`:
     order?`<b>${order.fan} · Payment authorised</b><button class="btn">Recover ticket</button>`:
     h?`<b>Held by ${h.fan}</b> · <span id="seconds"></span>`:'Join to request a hold';
   const recover=q('check').querySelector('button');
   if(recover)recover.onclick=()=>run(async()=>render(await call('settle',{token:(order||ticket).token})));
   q('events').innerHTML=s.events.slice(0,4).map(t=>'<div>'+esc(t)+'</div>').join('');clock();
 }
 function render(r){if(r.rev>=rev){s=r.state;rev=r.rev;offset=r.now-Date.now();view()}return r.msg}
 function clock(){
   const h=s&&current();
   if(h&&q('seconds'))q('seconds').textContent=Math.max(0,Math.ceil((h.until-Date.now()-offset)/1000))+'s left';
 }
 async function sync(){
   if(busy||document.hidden)return;
   busy=true;
   try{const r=await call();if(r.rev>rev)render(r)}catch{root.querySelector('[role=status]').textContent='Connection lost. Reopen to resume.'}
   finally{busy=false}
 }
 setInterval(()=>{clock();if(s&&s.holds.some(h=>h.until<=Date.now()+offset))sync()},500);setInterval(sync,8000);
 function join(n){
   run(async()=>{
     const seat=selected,ids=new Set([...s.holds,...s.orders,...s.sales,...s.queue].map(x=>x.fan));
     const tasks=[];
     for(let i=1;tasks.length<n;i++)if(!ids.has('F'+i))tasks.push(call('join',{seat,fan:'F'+i}));
     const replies=await Promise.allSettled(tasks);
     render(await call());
     const failures=replies.filter(t=>t.status==='rejected');
     return failures.length?failures.length+' requests failed · '+failures[0].reason.message:n+' requests · '+replies.filter(t=>t.value.msg==='Admitted').length+' new holds for '+code(seat);
   });
 }
 q('join').onclick=()=>join(1);q('peak').onclick=()=>join(8);
 q('clearSale').onclick=()=>run(async()=>{reset();rev=0;selected=7;render(await call());return 'Fresh sale ready'});
 root.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>run(async()=>{
   const token=current()?.token,mode=b.dataset.pay;
   if(!token)throw Error('Select an active hold.');
   render(await call(mode==='fail'?'cancel':'authorize',{token}));
   if(mode==='crash')return 'Checkout interrupted. Reload, then recover the pending ticket.';
   if(mode==='fail')return 'Payment declined. Seat released.';
   return render(await call('settle',{token}));
 }));
 run(async()=>{const r=await call();selected=r.state.orders[0]?.seat||r.state.holds[0]?.seat||7;render(r);return 'Ready · simulated payments'});
}
