(()=>{
const stories=[
 ['One goal. Three replays.','A striker scores, and the broadcaster shows it from three angles. The scoreboard only moves once.','Give each event a sequence number so a reconnecting scoreboard can ignore a goal it already counted.','matchflow','MatchFlow'],
 ['Two taps. One ticket.','You tap Buy twice because the screen froze. There’s still only one seat with your number on it.','Give each order an ID. When a response gets lost, replay the receipt instead of charging twice.','stadiumos','StadiumOS'],
 ['A shirt disappears','Two teammates cross paths. For a split second all you see is one patch of blue.','Predict where each player will reappear. Keep the old IDs for a few frames before assigning new ones.','pitchvision','PitchVision'],
 ['The striker who presses','One coach wants a finisher. Another wants a forward who wins the ball back high up the pitch.','Change the weight of pressing in a tactical score. The same squad can produce two different shortlists.','scoutiq-pro','ScoutIQ Pro'],
 ['A seat on borrowed time','A fan holds the last seat, then closes the app before checkout. How long should the next fan wait?','Put a deadline on the hold. Check it again when confirming so a stale tab cannot claim a seat twice.','seatlock','SeatLock'],
 ['The last five passes','You remember the last few passes in detail. A pass from the first half takes longer to recall.','A small cache puts recently used entries at the front. When space runs out, the oldest untouched one makes way.','pocketkv','PocketKV'],
 ['A refund has a history','A postponed derby means a refund. Both your original purchase and the refund belong on the statement.','Write a reversing entry instead of deleting the original. The balance recovers and the history stays intact.','ledgerloop','LedgerLoop'],
 ['The long way round','A defender closes the middle. The winger is still free, but reaching them takes an extra pass.','Remove the blocked edge from a graph and recompute the shortest available route.','/projects/indoor-wifi/','Indoor navigation'],
 ['Picking a corner','You have a spot kick. You choose your corner, but the timing of your shot matters too.','Treat direction and timing as separate inputs. A perfect shot can still meet a keeper who guessed correctly.','/arcade/penalty/','Penalty Shootout']
];
const btn=$('#captainBtn'),panel=$('#huddle'),dock=$('#captain');
let n=0;
try{n=Math.abs(parseInt(sessionStorage.getItem('captainStory'),10)||0)%stories.length}catch{}
function tell(){
 const [title,field,code,path,label]=stories[n];
 $('#captainText').innerHTML=`<h3>${title}</h3><p><b>On the pitch</b> ${field}</p><p><b>In the code</b> ${code}</p><a href="${path.startsWith('/')?path:'/playground/'+path+'/'}">Explore ${label}</a>`;
 $('#storyCount').textContent=(n+1)+' / '+stories.length;
 try{sessionStorage.setItem('captainStory',n)}catch{}
}
function wave(){dock.classList.remove('hello');void dock.offsetWidth;dock.classList.add('hello')}
function toggle(active){
 panel.hidden=!active;btn.setAttribute('aria-expanded',active);
 dock.classList.toggle('expanded',active);
 if(active){tell();wave()}
}
btn.onclick=()=>toggle(panel.hidden);btn.onmouseenter=wave;
$('#quiet').onclick=()=>{toggle(false);btn.focus()};
$('#another').onclick=()=>{n=(n+1)%stories.length;tell();wave()};
document.addEventListener('pointerdown',e=>{if(!dock.contains(e.target))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){toggle(false);btn.focus()}});
wave();
document.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{
 const label=b.querySelector('span'),email='sakshamkakkarr@gmail.com';
 try{await navigator.clipboard.writeText(email);label.textContent='Copied!';setTimeout(()=>label.textContent=b.dataset.copy,2000)}
 catch{label.textContent=email;const range=document.createRange();range.selectNodeContents(label);getSelection().removeAllRanges();getSelection().addRange(range)}
});
})();
