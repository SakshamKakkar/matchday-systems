// Short unpitched Foley effects generated from noise. Never play on page load.
const stadiumAudio=(()=>{
 let enabled=true,ctx,bus,sample;
 try{enabled=localStorage.getItem('arcade-audio')!=='off'}catch{}
 function unlock(){
  if(!enabled)return;
  try{
   if(!ctx){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    ctx=new AC();
    bus=ctx.createGain();bus.gain.value=.58;bus.connect(ctx.destination);
    sample=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.8),ctx.sampleRate);
    const data=sample.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }catch{}
 }
 function noise(freq,q,volume,attack,duration,delay=0,to=freq){
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain(),t=ctx.currentTime+delay;
  src.buffer=sample;
  filter.type='bandpass';filter.Q.value=q;filter.frequency.setValueAtTime(freq,t);
  filter.frequency.exponentialRampToValueAtTime(to,t+duration);
  env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(volume,t+attack);
  env.gain.exponentialRampToValueAtTime(.0001,t+duration);
  src.connect(filter).connect(env).connect(bus);
  src.start(t,Math.random()*.08,duration);
 }
 function play(effect){
  if(!enabled||!ctx||!bus||document.hidden)return;
  try{
   switch(effect){
    case 'kick':noise(210,1.5,1.9,.004,.22,0,76);noise(1700,.8,.26,.002,.065);break;
    case 'post':noise(580,4,.64,.002,.12);break;
    case 'whistle':noise(2600,38,.5,.014,.32,0,2520);noise(2920,40,.4,.02,.31,0,2730);break;
    case 'crowd':noise(780,.9,.55,.21,1.6,0,1060);noise(1650,1,.24,.27,1.45,.06,1140);break;
    case 'flip':noise(2450,.7,.16,.018,.115,0,880);break;
    case 'miss':noise(330,.8,.72,.016,.32,0,90);break;
    case 'clap':noise(1250,.7,.53,.003,.15);noise(1080,.65,.42,.003,.18,.023);break;
    default:noise(980,.8,.28,.003,.064);
   }
  }catch{}
 }
 function wire(){
  const button=document.querySelector('#audioSwitch');if(!button)return;
  function update(){
   button.setAttribute('aria-pressed',String(enabled));
   button.innerHTML=`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM${enabled?'16 8q4 4 0 8M19 5q7 7 0 14':'16 9l6 6m0-6-6 6'}"/></svg> Sound ${enabled?'on':'off'}`;
  }
  const unlockInput=()=>unlock();
  for(const ev of ['pointerdown','keydown','click'])document.addEventListener(ev,unlockInput,{capture:true});
  button.onclick=()=>{
   enabled=!enabled;
   try{localStorage.setItem('arcade-audio',enabled?'on':'off')}catch{}
   if(!enabled&&bus){bus.disconnect();bus=null}
   if(enabled){
    unlock();
    if(ctx&&!bus){bus=ctx.createGain();bus.gain.value=.58;bus.connect(ctx.destination)}
    play('kick');
   }
   update();
  };
  update();
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&ctx)ctx.suspend().catch(()=>{})});
 }
 return {play,wire};
})();

