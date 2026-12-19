function newSale(){return {queue:[],holds:[],orders:[],sales:[],events:[],seq:0}}
function stadium(s,p,now){
 const log=msg=>{s.events.unshift('#'+ ++s.seq+'  '+msg);s.events.length=Math.min(12,s.events.length);return msg};
 function advance(){
  s.holds=s.holds.filter(h=>{if(now<h.until)return true;log('Expired · '+h.fan);return false});
  for(const f of [...s.queue]){
   if(s.holds.length+s.orders.length>=4)break;
   if([...s.holds,...s.orders,...s.sales].some(h=>h.seat===f.seat))continue;
   s.queue.splice(s.queue.indexOf(f),1);
   s.holds.push({...f,token:crypto.randomUUID(),until:now+45000});log('Hold · '+f.fan+' · N'+f.seat);
  }
 }
 advance();
 if(p.action==='read')return 'Ready';
 if(p.action==='join'){
  if(typeof p.fan!=='string'||!/^F[0-9]{1,5}$/.test(p.fan)||!Number.isInteger(p.seat)||p.seat<1||p.seat>24)throw Error('Invalid fan or seat');
  if([...s.holds,...s.orders,...s.sales,...s.queue].some(h=>h.fan===p.fan))return 'Already entered';
  if(s.sales.some(h=>h.seat===p.seat))throw Error('Seat sold');
  if(s.queue.length>=150)throw Error('Queue full');
  s.queue.push({fan:p.fan,seat:p.seat});advance();
  return s.holds.some(h=>h.fan===p.fan)?'Admitted':'Queued';
 }
 const get=list=>list.find(h=>h.token===p.token);
 if(p.action==='settle'){
  if(get(s.sales))return 'Existing receipt · no duplicate charge';
  const order=get(s.orders);
  if(!order)throw Error('Missing authorisation');
  s.orders.splice(s.orders.indexOf(order),1);
  s.sales.push({...order,receipt:crypto.randomUUID(),at:now});
  s.queue=s.queue.filter(f=>f.seat!==order.seat);
  advance();return log('Ticket issued · '+order.fan+' · N'+order.seat);
 }
 if(p.action==='authorize'&&(get(s.orders)||get(s.sales)))return 'Already authorised';
 const hold=get(s.holds);
 if(!hold)throw Error('Unknown or expired hold');
 s.holds.splice(s.holds.indexOf(hold),1);
 if(p.action==='authorize'){
   s.orders.push({...hold,paise:75000});return log('Authorised · ticket pending · '+hold.fan);
 }
 if(p.action==='cancel'){advance();return log('Released · '+hold.fan)}
 throw Error('Unknown action');
}
