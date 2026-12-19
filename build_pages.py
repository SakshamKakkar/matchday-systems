"""Export the browser edition. Run in the source repository with Python 3.10+."""
from pathlib import Path
import shutil
import subprocess
import sys
from pages.build import render

root=Path(__file__).resolve().parent
out=root.parent/'website'
out.mkdir(exist_ok=True)
subprocess.run([sys.executable,'-B','package_kit.py'],cwd=root,check=True)
for p in (root/'web').rglob('*'):
    if p.is_file() and p.suffix in ('.css','.js','.svg','.ttf','.txt','.csv','.zip'):
        target=out/p.relative_to(root/'web')
        target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copyfile(p,target)

def read(path):
    return (root/path).read_text()
def put(path,s):
    p=out/path.lstrip('/')
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(s)

# Isolate the shared routines from the page's global bindings.
engine=read('core/engine.js').split('function streamMatch(')[0]
put('browser-engine.js','const MatchdayLocal=(()=>{\n'+engine+'\n'+read('core/stadium.js')+"""
function call(lab,p){
  const key='sk:pages:'+lab;
  function update(){
    const stored=JSON.parse(localStorage.getItem(key)||'null');
    const prior=stored?.session===p.session?stored:null;
    const now=Date.now();
    const state=prior?.state||(lab==='stadium'?newSale():initial(lab));
    const storedText=JSON.stringify(state);
    const msg=({stadium,seat:reserve,cache,ledger:pay})[lab](state,p,now);
    let rev=prior?.rev||0;
    if(!prior||storedText!==JSON.stringify(state)){
      rev++;
      localStorage.setItem(key,JSON.stringify({session:p.session,state,rev}));
    }
    return {state,msg,rev,now,...(lab==='ledger'?reconcile(state):{})};
  }
  if(navigator.locks?.request)return navigator.locks.request(key,update);
  return Promise.resolve().then(update);
}
function stream(start){
  let i=start;
  const source={close:()=>clearInterval(timer)};
  const timer=setInterval(()=>{
    if(i>=fixture.length){source.close();return}
    source.onmessage?.({data:JSON.stringify(fixture[i++])});
    if(i===fixture.length)source.close();
  },750);
  return source;
}
return {call,stream,fixture};
})();
""")
labs=read('web/labs.js')
start=labs.index("   const res=await fetch(")
end=labs.index("   return r;",start)+len("   return r;")
labs=labs[:start]+"   return MatchdayLocal.call(lab,{session,action,...data});"+labs[end:]
labs=labs.replace('Race six HTTP requests','Simulate six seat requests').replace("'HTTP','Revision check'","'Browser','State update'").replace('Each write must match the stored revision.','In the server edition each write must match the stored revision.').replace('This hosted HTTP console','This browser console').replace('The API rejects','The ledger rejects')
put('labs.js',labs)
match=read('web/match.js').replace("fetch('/api/match').then(r=>r.json())","Promise.resolve(MatchdayLocal.fixture.slice())").replace("new EventSource('/api/stream?from='+n)","MatchdayLocal.stream(n)").replace('A server-sent event delivers each shot.','A local timer plays the fixture here. In the server edition, a server-sent event delivers each shot.').replace('Stream a fictional','Replay a fictional')
put('match.js',match)
put('stadium.js',read('web/stadium.js').replace('Every write checks the SQL revision.','The server version checks the SQL revision on every write.'))
put('github-profile.js',"""(()=>{
  const match=location.hostname.match(/^([a-z0-9-]+)\\.github\\.io$/i);
  const bar=document.querySelector('.bottomLine');
  if(!match||!bar)return;
  const link=document.createElement('a');
  link.href='https://github.com/'+match[1];link.textContent='GitHub';
  link.target='_blank';link.rel='noopener';bar.prepend(link);
})();""")
local=['stadiumos','ledgerloop','seatlock','pocketkv','matchflow']
pdf=(out/'Saksham_Off_Product.pdf').exists()
def public_text(s):
    if not pdf:
        s=s.replace('/Saksham_Off_Product.pdf','mailto:sakshamkakkarr@gmail.com?subject=Resume%20request').replace('Resume PDF','Request resume').replace('Open product resume PDF','Request product resume')
    return s
for route,s in render(include_portrait=(out/'portrait.webp').exists()).items():
    if route.endswith('.html'):
        s=s.replace('<script defer src="/catalog.js">','<script defer src="/browser-engine.js"></script><script defer src="/github-profile.js"></script><script defer src="/catalog.js">')
        if any(route.startswith('/playground/'+slug+'/') for slug in local):
            note='This browser replays a sample fixture. The source includes the streaming server.' if 'matchflow' in route else 'This demo stores its state in your browser. The source includes the server implementation.'
            s=s.replace('<a class="textlink" href="/source/">','<p style="font-size:1rem;margin-block:14px">'+note+'</p><a class="textlink" href="/source/">')
    put(route,public_text(s))
put('portfolio.js',public_text(read('web/portfolio.js')))
put('playground/penalty/index.html','<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=/arcade/penalty/"><title>Penalty Shootout</title><a href="/arcade/penalty/">Play Penalty Shootout</a>')
put('404.html','<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found · Saksham Kakkar</title><body style="margin:10%;font:20px system-ui;background:#ffdf63;color:#321442"><h1>Offside!</h1><p>That page is missing.</p><a href="/">Back to the portfolio</a></body>')
put('.nojekyll','')
print('GitHub Pages files prepared in',out)
