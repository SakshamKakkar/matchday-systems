// Local, role-aware player encoding and two regularised regression models.
function embedPlayer(p){
 return [...p.stats.map(n=>(n-60)/25),(p.age-24)/10,Math.pow((p.age-24)/10,2),
  ...['Forward','Winger','Midfielder','Defender'].map(r=>p.role===r?1:0)];
}
function trainingData(){
 let seed=802;
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
 return Array.from({length:600},(_,i)=>{
  const role=['Forward','Winger','Midfielder','Defender'][i%4],age=18+Math.floor(random()*17);
  const stats=axes.map(()=>Math.round(32+65*random()));
  const avg=stats.reduce((a,b)=>a+b)/5;
  const key=stats[[0,2,1,4][i%4]];
  const next=avg*.72+key*.28+(25-age)*.53+random()*9-4.5;
  const fee=Math.exp((avg-55)*.038+(key-60)*.019+2.15-((age-24)/10)**2*.85+random()*.46-.23);
  return {age,role,stats,fee,next};
 });
}
function ridge(rows,label){
 const x=rows.map(p=>[1,...embedPlayer(p)]),n=x[0].length;
 const a=x[0].map((_,i)=>[...x[0].map((__,j)=>x.reduce((s,r)=>s+r[i]*r[j],i===j&&i?1:0)),x.reduce((s,r,j)=>s+r[i]*label(rows[j]),0)]);
 for(let i=0;i<n;i++){
   const v=a[i][i];a[i]=a[i].map(k=>k/v);
   for(let j=0;j<n;j++)if(i!==j){
    const factor=a[j][i];a[j]=a[j].map((k,l)=>k-factor*a[i][l]);
   }
 }
 return p=>[1,...embedPlayer(p)].reduce((s,v,i)=>s+v*a[i][n],0);
}
function scoutModels(){
 const data=trainingData(),train=data.slice(0,480),test=data.slice(480);
 const price=ridge(train,p=>Math.log(p.fee)),rating=ridge(train,p=>p.next);
 const predict=p=>({fee:Math.exp(price(p)),rating:Math.max(0,Math.min(100,rating(p)))});
 const errors=test.reduce((s,p)=>[s[0]+Math.abs(predict(p).fee-p.fee),s[1]+Math.abs(predict(p).rating-p.next)],[0,0]);
 return {predict,mae:errors.map(v=>v/test.length)};
}
function scoutPro(root){scoutLab(root,scoutModels())}
function scorePro(players,model,profile,sort){
 const r=embedPlayer(profile);
 return players.map(p=>{
    const {fee,rating}=model.predict(p),v=embedPlayer(p);
    const similar=100*Math.exp(-Math.sqrt(v.reduce((s,n,i)=>s+(n-r[i])**2,0))/4);
    return {...p,similar,fee,rating,gap:fee-p.price,total:.4*similar+.35*p.fit+.25*rating};
 }).sort((a,b)=>b[sort]-a[sort]);
}
function exportRank(ranked){
 const csv='name,role,price_m,estimate_m,next_rating,fit,overall\n'+ranked.map(p=>[p.name.replace(/^[=+@-]/,"'$&").replace(/["\r\n]/g,''),p.role,p.price,p.fee.toFixed(2),p.rating.toFixed(2),p.fit.toFixed(2),p.total.toFixed(2)].join(',')).join('\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='scout-shortlist.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
