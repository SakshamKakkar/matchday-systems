// Segment three user-selected colours and label connected components.
function detectBlobs(frame,w,h,colours,tolerance){
 const mask=new Uint8Array(w*h),queue=new Int32Array(w*h),objects=[];
 for(let i=0;i<mask.length;i++){
   const j=i*4;
   let best=tolerance*tolerance;
   for(let k=0;k<3;k++){
     const c=colours[k],d=(frame[j]-c[0])**2+(frame[j+1]-c[1])**2+(frame[j+2]-c[2])**2;
     if(d<best){mask[i]=k+1;best=d}
   }
 }
 for(let i=0;i<mask.length;i++){
   const team=mask[i];if(!team)continue;
   let front=0,size=1,x=0,y=0,x1=w,y1=h,x2=0,y2=0;queue[0]=i;mask[i]=0;
   while(front<size){
     const n=queue[front++],u=n%w,v=Math.floor(n/w);
     x+=u;y+=v;x1=Math.min(x1,u);y1=Math.min(y1,v);x2=Math.max(x2,u);y2=Math.max(y2,v);
     for(let a=0;a<4;a++){
       const index=a===0?n-w:a===1?n+w:a===2?(u?n-1:-1):(u<w-1?n+1:-1);
       if(mask[index]===team){mask[index]=0;queue[size++]=index}
     }
   }
   if(size>=(team===3?3:8)&&size<=(team===3?90:1400)&&x2-x1<w*.18&&y2-y1<h*.3)
      objects.push({team,x:x/size,y:y/size,x1,y1,x2,y2,size});
 }
 return objects.sort((a,b)=>b.size-a.size).slice(0,50);
}
function visionTracker(){
 let last=[],sequence=0;
 return observations=>{
   const pairs=[];
   for(const tr of last)for(const o of observations)if(tr.team===o.team){
     const dt=tr.misses+1,d=Math.hypot(tr.x+tr.vx*dt-o.x,tr.y+tr.vy*dt-o.y);
     if(d<(tr.team===3?55:24))pairs.push({d,tr,o});
   }
   const seen=new Set(),used=new Set(),next=[];
   for(const {tr,o} of pairs.sort((a,b)=>a.d-b.d)){
     if(seen.has(tr)||used.has(o))continue;
     seen.add(tr);used.add(o);
     next.push({...o,id:tr.id,vx:(o.x-tr.x)/(tr.misses+1),vy:(o.y-tr.y)/(tr.misses+1),misses:0});
   }
   for(const o of observations)if(!used.has(o))next.push({...o,id:++sequence,vx:0,vy:0,misses:0});
   for(const tr of last)if(!seen.has(tr)&&tr.misses<3)next.push({...tr,misses:tr.misses+1});
   last=next;return next.filter(tr=>!tr.misses);
 };
}
function pitchVision(root){
 root.innerHTML=`<p>Track two shirt colours and the ball in a fixed wide shot. Try the sample or choose a local video. Files stay on your device.</p>
 <div class="dash"><div class="between"><small id="clipName">Synthetic match · 24 seconds</small><b id="vTime"></b></div>
 <canvas width="960" height="540" aria-label="Match with tracking boxes"></canvas>
 <input type="range" min="0" max="24" step=".05" value="0" aria-label="Match position" id="vSeek">
 <div class="row"><button class="btn" id="vPlay">Play</button><label class="btn">Open video<input type="file" accept="video/*" hidden id="videoFile"></label><button class="btn" id="demoClip">Sample</button><label><input type="checkbox" checked id="tracking"> Tracks</label></div>
 <div class="visionStats"></div><div class="row"><label>Home <input type="color" value="#da174d"></label><label>Away <input type="color" value="#1748de"></label><label>Ball <input type="color" value="#ffe024"></label></div>
 <label>Colour tolerance <input type="range" min="10" max="165" value="74" id="tolerance"></label>
 <div role="status"></div><div id="moments"></div><div class="row"><button class="btn" id="clipExport" disabled>Save highlight</button><button class="btn" id="trackingExport">Export tracks</button></div></div>
 ${notes(['Pixels','Colour masks','Tracking','Zone entries'],'The tracker labels connected pixels, then matches the closest predicted position on each team. Width measures the vertical spread of tracked players as a share of frame height. A highlight is triggered when the ball enters an end zone in the middle half of the frame.','Use a stable camera, clearly separated jerseys and a contrasting ball. Pans, similar colours, occlusion and small objects can cause missed detections or ID switches. Highlights are silent canvas recordings when supported. A zone entry is not a confirmed goal.') }`;
 const q=sel=>root.querySelector(sel),canvas=q('canvas'),cx=canvas.getContext('2d'),tmp=document.createElement('canvas');
 tmp.width=320;tmp.height=180;
 const mask=tmp.getContext('2d',{willReadFrequently:true}),video=document.createElement('video');
 video.playsInline=true;video.muted=true;
 const seek=q('#vSeek'),play=q('#vPlay'),status=q('[role=status]'),save=q('#clipExport');
 let url='',time=0,playing=false,prev=0,tracker=visionTracker(),clips=[],selected=-1,rows=[],inside=false,record=null,end=Infinity;
 function drawSample(t){
   cx.fillStyle='#327a56';cx.fillRect(0,0,960,540);
   cx.fillStyle='#ffffff0d';for(let j=0;j<6;j++)cx.fillRect(j*160,0,80,540);
   cx.strokeStyle='#c9efda';cx.lineWidth=3;cx.strokeRect(18,18,924,504);
   cx.beginPath();cx.moveTo(480,18);cx.lineTo(480,522);cx.stroke();cx.beginPath();cx.arc(480,270,72,0,Math.PI*2);cx.stroke();
   for(const side of [0,1]){
     cx.strokeRect(side?810:18,130,132,280);
     for(let i=0;i<7;i++){
       const x=side?876-(i%3)*130:84+(i%3)*130;
       const a=x+48*Math.sin(t*.75+i*2)+65*Math.sin(t*.84);
       const b=79+i*62+30*Math.cos(t*.8+side+i);
       cx.fillStyle='#162438';cx.fillRect(a-7,b+8,5,11);cx.fillRect(a+3,b+8,5,11);
       cx.fillStyle=side?'#1748de':'#da174d';cx.fillRect(a-10,b-11,20,22);
       cx.fillRect(a-16,b-9,32,10);cx.beginPath();cx.arc(a,b-12,7,0,Math.PI*2);cx.fillStyle='#ecb378';cx.fill();
     }
   }
   cx.beginPath();cx.arc(480+423*Math.sin(t*Math.PI/4),270+92*Math.sin(t*1.96),7,0,Math.PI*2);cx.fillStyle='#ffe024';cx.fill();
 }
 function download(blob,name){
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 function timeline(){
   q('#moments').innerHTML=clips.length?'<small>Highlights · end-zone entries</small><div class="row">'+clips.map((t,i)=>`<button class="btn" aria-pressed="${i===selected}">${t.toFixed(1)}s</button>`).join('')+'</div>':'';
   q('#moments').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{if(record)return;selected=i;replay();timeline()});
   save.disabled=selected<0||!!record||!window.MediaRecorder||!canvas.captureStream;
 }
 function paint(){
   if(!url)drawSample(time);else if(video.readyState>=2){
     cx.fillStyle='black';cx.fillRect(0,0,960,540);
     const k=Math.min(960/video.videoWidth,540/video.videoHeight);
     cx.drawImage(video,(960-video.videoWidth*k)/2,(540-video.videoHeight*k)/2,video.videoWidth*k,video.videoHeight*k);
   }else return;
   mask.drawImage(canvas,0,0,320,180);
   const palette=[...root.querySelectorAll('input[type=color]')].map(el=>[1,3,5].map(n=>parseInt(el.value.slice(n,n+2),16)));
   const tracks=tracker(detectBlobs(mask.getImageData(0,0,320,180).data,320,180,palette,+q('#tolerance').value));
   const ball=tracks.find(p=>p.team===3);
   const hot=!!ball&&(ball.x<54||ball.x>266)&&ball.y>45&&ball.y<135;
   if(hot&&!inside&&!record&&playing&&clips.length<40&&!clips.some(t=>Math.abs(t-time)<2)){
     clips.push(time);selected=clips.length-1;timeline();
   }
   inside=hot;
   for(const t of tracks){
     if(playing&&!record&&rows.length<45000)rows.push([time.toFixed(2),t.id,t.team,Math.round(t.x),Math.round(t.y)].join(','));
     if(!q('#tracking').checked)continue;
     cx.lineWidth=2.5;cx.strokeStyle=t.team===3?'#ffef67':'#fff';cx.strokeRect(t.x1*3-5,t.y1*3-5,(t.x2-t.x1)*3+10,(t.y2-t.y1)*3+10);
     cx.font='bold 18px sans-serif';cx.fillStyle='white';cx.fillText(t.team===3?'Ball':'#'+t.id,t.x1*3-4,Math.max(20,t.y1*3-10));
   }
   q('.visionStats').innerHTML=[1,2].map(side=>{
    const ys=tracks.filter(t=>t.team===side).map(t=>t.y);
    return `<span>${side===1?'Home':'Away'} · ${ys.length} tracks<br>Width ${ys.length>1?Math.round((Math.max(...ys)-Math.min(...ys))*100/180)+'%':'—'}</span>`
   }).join('')+`<span>Ball<br>${!ball?'Lost':hot?'End zone':'In play'}</span>`;
   q('#vTime').textContent=time.toFixed(1)+'s';seek.value=time;
   if(!record)status.textContent=clips.length?clips.length+(clips.length===1?' highlight':' highlights')+' · choose a time to replay.':'Play to detect end-zone entries.';
 }
 function pause(){playing=false;video.pause();play.textContent='Play';if(record?.state==='recording')record.stop()}
 function jump(t){time=t;tracker=visionTracker();inside=false;if(url)video.currentTime=t;else paint()}
 function run(){
   if(time>=+seek.max-.05)jump(0);
   playing=true;prev=performance.now();play.textContent='Pause';
   if(url)video.play().catch(()=>{pause();status.textContent='This video could not play. Try an MP4 or WebM.'});
 }
 function replay(){pause();end=Math.min(+seek.max,clips[selected]+1.25);jump(Math.max(0,clips[selected]-1.5));run()}
 function loop(t){
   if(playing&&t-prev>65&&(!url||!video.seeking)){
     time=url?video.currentTime:Math.min(+seek.max,time+(t-prev)/1000);
     prev=t;paint();if(time>=end||time>=+seek.max-.015||video.ended)pause();
   }
   requestAnimationFrame(loop);
 }
 function reset(){pause();rows=[];clips=[];selected=-1;end=Infinity;inside=false;timeline();jump(0)}
 save.onclick=()=>{
   if(selected<0||record)return;
   const type=['video/webm;codecs=vp8','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
   if(!type){status.textContent='Recording unavailable in this browser.';return}
   replay();
   const chunks=[],stream=canvas.captureStream(24);
   record=new MediaRecorder(stream,{mimeType:type});
   record.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   record.onstop=()=>{
    stream.getTracks().forEach(t=>t.stop());record=null;timeline();
    if(chunks.length)download(new Blob(chunks,{type}),'highlight.'+(type.includes('mp4')?'mp4':'webm'));
    status.textContent='Recording finished.';
   };
   record.start();timeline();status.textContent='Recording a silent highlight…';
 };
 play.onclick=()=>{if(playing)pause();else{end=Infinity;run()}};
 seek.oninput=()=>{pause();jump(+seek.value)};
 video.onseeked=()=>{if(!playing)paint()};
 video.onloadedmetadata=()=>{if(Number.isFinite(video.duration)){seek.max=video.duration;reset()}};
 video.onloadeddata=paint;
 video.onerror=()=>{if(url)status.textContent='Video could not be decoded. Try the sample or a different file.'};
 q('#videoFile').onchange=e=>{
   const file=e.target.files[0];if(!file)return;
   pause();if(url)URL.revokeObjectURL(url);
   url=URL.createObjectURL(file);video.src=url;q('#clipName').textContent='Local video';
 };
 q('#demoClip').onclick=()=>{
   if(url)URL.revokeObjectURL(url);url='';video.removeAttribute('src');video.load();
   q('#clipName').textContent='Synthetic match · 24 seconds';seek.max=24;q('#videoFile').value='';
   root.querySelectorAll('input[type=color],#tolerance').forEach(b=>b.value=b.defaultValue);reset();
 };
 root.querySelectorAll('input[type=color],#tolerance,#tracking').forEach(el=>el.oninput=paint);
 q('#trackingExport').onclick=()=>download(new Blob(['seconds,track,team_or_ball,x320,y180\n'+rows.join('\n')],{type:'text/csv'}),'tracks.csv');
 reset();requestAnimationFrame(loop);
}
