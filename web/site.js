const $=s=>document.querySelector(s);
const paths={
 copy:'M9 8h12v13H9zM15 5V3H3v12h3',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
 game:'M6 6h12q3 0 4 12-1 4-6-2H8q-5 6-6 2Q3 6 6 6ZM6 11h4M8 9v4m7-2h.1m2-2h.1',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
 palette:'M12 3a9 9 0 0 0 0 18c3 0 3-2 2-3.5S14 15 16 15h2a4 4 0 0 0 3-4C21 6.5 17 3 12 3ZM7 11h.2m3-3h.2m4 0h.2m2.4 3h.2',
 file:'M6 2h8l5 5v15H5V2ZM13 2v6h6M8 12h8m-8 4h6',
 brief:'M3 7h18v13H3zM8 7V4h8v3M3 12h18m-9-1v3',
 menu:'M3 6h18M3 12h18M3 18h18',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0Z',
 moon:'M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z',
 terminal:'m4 6 6 6-6 6m8 0h8',grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
 code:'m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',list:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1',
 pointer:'M4 3l6 17 2.5-7.5L20 10Z',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 pulse:'M2 12h5l4-9 4 18 3-9h4',ticket:'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4ZM15 6v2m0 3v2m0 3v2',
 ledger:'m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5',
 close:'M5 5l14 14M19 5 5 19',play:'M7 4v16l13-8Z'
};
const icon=k=>`<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
paths.chip='M5 5h14v14H5zM9 1v4m6-4v4M9 19v4m6-4v4M1 9h4m-4 6h4M19 9h4m-4 6h4M9 9h6v6H9z';
paths.radar='M12 2a10 10 0 1 0 10 10M12 7a5 5 0 1 0 5 5M12 12l9-9';
if($('#lab')){
 const active=projects.find(p=>p.name===$('#lab').dataset.lab);
 const renderers={stadiumLab,pitchVision,scoutPro,seatLab,matchLab,ledgerLab,cacheLab,scoutLab};
 renderers[active.render]($('#lab'));
}
document.querySelectorAll('.views button').forEach((b,i)=>b.onclick=()=>{
 $('#cards').classList.toggle('list',!!i);
 document.querySelectorAll('.views button').forEach(el=>el.setAttribute('aria-pressed',el===b));
});
const modal=$('dialog');
function show(title,html,tint='var(--accent)'){
 $('#title').innerHTML=title;
 $('#detail').innerHTML=html;
 modal.style.setProperty('--tint',tint);
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function closeModal(){modal.close()}
$('#close').onclick=closeModal;
modal.oncancel=e=>{e.preventDefault();closeModal()};
modal.onclick=e=>{if(e.target===modal&&e.clientX!==undefined){
 const b=modal.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeModal();
}};
$('#term').onclick=()=>{
 const help='Commands: projects, experience, resume, about, playground, arcade, open 1–8, theme, clear, exit';
 show(icon('terminal')+'Terminal',`<div class="console" role="log"><b>Saksham / portfolio</b>\n${help}</div><form><b>$</b><input aria-label="Command" placeholder="Type a command" autocomplete="off" spellcheck="false"><button>Run</button></form>`);
 const out=$('.console'),input=$('#detail form input');input.focus();
 $('#detail form').onsubmit=e=>{
 e.preventDefault();
 const cmd=input.value.trim().toLowerCase();input.value='';
 out.append('\n$ '+cmd+'\n');
 if(cmd==='clear')out.textContent='';
 else if(cmd==='exit')closeModal();
 else if(cmd==='theme'){cycleTheme();out.append('Theme updated.')}
 else if(['about','experience','arcade'].includes(cmd)){closeModal();location.assign('/'+cmd+'/')}
 else if(cmd==='resume'){const link=$('.resume').cloneNode(true);out.append(link)}
 else if(cmd==='projects'){out.append(searchCatalog.filter(item=>item[2]==='Project').map(item=>item[0]).join('\n'));out.append('\n');const link=document.createElement('a');link.href='/projects/';link.textContent='View all projects';link.onclick=closeModal;out.append(link)}

 else if(cmd==='games'||cmd==='open 9')location.assign(cmd==='games'?'/arcade/':'/arcade/penalty/');
 else if(cmd==='playground')out.append(projects.map((p,i)=>(i+1)+'  '+p.name+' / '+p.copy).join('\n'));
 else if(/^open [1-8]$/.test(cmd)){location.assign(projects[Number(cmd.at(-1))-1].url)}
 else out.append(help);
 out.scrollTop=out.scrollHeight;
 input.focus();
 };
};
