const navLinks=[...document.querySelectorAll('#nav a')];
const menu=$('#menu'),palette=$('#palette');
function toggleMenu(on){
 $('#nav').classList.toggle('expanded',on);
 menu.setAttribute('aria-expanded',on);
 menu.innerHTML=icon(on?'close':'menu');
}
function togglePalette(on){
 palette.hidden=!on;
 $('#theme').setAttribute('aria-expanded',on);
}
const modes=['sunny','night','pitch','light'];
function setMode(m){
 if(!modes.includes(m))m='sunny';
 document.documentElement.dataset.mode=m;
 document.documentElement.classList.toggle('light',m==='light');
 palette.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',m===b.dataset.mode));
 try{localStorage.setItem('sk-season-theme',m)}catch{}
}
function cycleTheme(){setMode(modes[(modes.indexOf(document.documentElement.dataset.mode)+1)%modes.length])}
try{setMode(localStorage.getItem('sk-season-theme'))}catch{setMode('sunny')}
menu.onclick=()=>{togglePalette(false);toggleMenu(!$('#nav').classList.contains('expanded'))};
$('#theme').onclick=()=>{toggleMenu(false);togglePalette(palette.hidden)};
palette.querySelectorAll('button').forEach(b=>b.onclick=()=>{setMode(b.dataset.mode);togglePalette(false);$('#theme').focus()});
document.addEventListener('click',e=>{
 if(!e.target.closest('#theme,#palette'))togglePalette(false);
 if(!e.composedPath().includes(menu)&&menu.getAttribute('aria-expanded')==='true')toggleMenu(false);
});
const pages=[
 ...navLinks.map(a=>[a.textContent,a.pathname,'Page',a.pathname==='/arcade/'?'games play football':'']),
 ['Product resume','/Saksham_Off_Product.pdf','PDF','cv download'],
 ...searchCatalog,
 ['Email Saksham','mailto:sakshamkakkarr@gmail.com','Contact','email contact'],
 ['LinkedIn','https://www.linkedin.com/in/sakshamkakkar/','Contact','contact profile']
];
// Keep links from the first portfolio version usable.
function legacyLink(){
 if(location.pathname!=='/'||!location.hash)return;
 const key=location.hash.slice(1);
 if(!key||key==='top'||key==='main'||key==='home')return;
 const legacy=pages.find(([name,url])=>url.startsWith('/')&&(
   name===key||url.endsWith('#'+key)||url.endsWith('/'+key+'/')));
 if(legacy)location.replace(legacy[1]);
}
legacyLink();
window.addEventListener('hashchange',legacyLink);
function searchPortfolio(){
 if(modal.open)closeModal();
 togglePalette(false);toggleMenu(false);
 show(icon('search')+'Search portfolio','<input id="queryPortfolio" placeholder="Search projects, skills, experience…" type="search" aria-label="Search portfolio" autocomplete="off"><div id="matches"></div>');
 const input=$('#queryPortfolio'),list=$('#matches');
 function filter(){
   const q=input.value.trim().toLowerCase().split(/\s+/);
   const matches=pages.filter(page=>q.every(t=>page.join(' ').toLowerCase().includes(t)));
   list.innerHTML=matches.map(([title,url,cat])=>`<a href="${url}" ${url.startsWith('/')&&cat!=='PDF'?'':'target="_blank" rel="noopener"'}>${title}<small>${cat}</small></a>`).join('')||'<p>No matches. Try “KPMG” or “analytics”.</p>';
   list.querySelectorAll('a').forEach(a=>a.onclick=()=>{
     closeModal();

   });
 }
 input.oninput=filter;
 input.onkeydown=e=>{
   if(e.key==='Enter')list.querySelector('a')?.click();
   if(e.key==='ArrowDown'){e.preventDefault();list.querySelector('a')?.focus()}
 };
 list.onkeydown=e=>{
   if(!['ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();
   (e.key==='ArrowUp'?e.target.previousElementSibling||input:e.target.nextElementSibling||input).focus();
 };
 filter();input.focus();
}
$('#search').onclick=searchPortfolio;
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();searchPortfolio()}
 if(e.key==='Escape'){toggleMenu(false);togglePalette(false)}
});
