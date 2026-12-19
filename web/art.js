// All field geometry lives in a 105 x 68 metre coordinate system, at 10 units per metre.
const repeat = (n, fn) => Array.from({length:n}, (_,i)=>fn(i)).join('');
const colors = ['#60f5b8','#ffb36c','#bb9aff','#76c9ff','#ff91af'];
const pitch = 'matrix(.398 -.178 .33 .294 39 233)';
const markings = `<g fill="none" stroke="currentColor" stroke-width="2.8">
 <rect width="1050" height="680"/><path d="M525 0V680"/>
 <circle r="91.5" cx="525" cy="340"/><circle r="5" fill="currentColor" cx="525" cy="340"/>
 ${['','translate(1050 0) scale(-1 1)'].map(t=>`<g transform="${t}">
 <path d="M0 138H165V542H0M0 248H55V432H0M165 267A91.5 91.5 0 0 1 165 413M0 14A14 14 0 0 0 14 0M0 666A14 14 0 0 1 14 680"/>
 <circle r="4" cx="110" cy="340" fill="currentColor"/></g>`).join('')}</g>`;

function goal(x,y,flip){
 return `<g transform="translate(${x} ${y}) scale(${flip} ${flip})" stroke="#cdfbea" fill="none" stroke-width=".65">
 <g transform="scale(1 ${flip})"><path d="M0 0v-18l-14 9v16Z" fill="#7dafab33"/></g>
 <g transform="matrix(1 0 0 ${flip} 0 0)" opacity=".6">${repeat(9,i=>`<path d="M${i*3} ${i*2.7*flip-18}l-14 ${7*flip+2}v16"/>`)}
 ${repeat(6,i=>`<path d="M-14 ${7*flip-16+i*3.2}l24 ${21.6*flip}"/>`)}</g>
 <path stroke-width="2" d="M0 0v${-18*flip}l24 21.6v${18*flip}"/></g>`
}
function fieldArt(){
 const edge = `<rect x="-26" y="-27" width="1102" height="734" rx="21"/>`;
 const players = [[100,196],[201,157],[340,213],[274,301],[320,341],[377,274],[492,208],[565,180],[614,246],[514,320],[368,379],[245,246],[365,148]];
 return `<svg viewBox="0 0 720 478" aria-hidden="true">
 <defs>
 <linearGradient id="lawn" x2=".35" y2="1"><stop stop-color="#13755c"/><stop offset=".6" stop-color="#0a4f42"/><stop offset="1" stop-color="#07372f"/></linearGradient>
 <linearGradient id="side"><stop stop-color="#123c36"/><stop offset=".347" stop-color="#1d6452"/><stop offset=".35" stop-color="#0f3a31"/><stop offset="1" stop-color="#051d1e"/></linearGradient>
 <filter id="bloom" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="6"/></filter>
 <filter id="soft"><feGaussianBlur stdDeviation="16"/></filter>
 <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/></filter>
 <radialGradient id="ball" cx=".3" cy=".2" r=".8"><stop stop-color="#fff"/><stop offset=".45" stop-color="#98ffdb"/><stop offset="1" stop-color="#39bf99"/></radialGradient>
 </defs>
 <g stroke="#6ca9a2" stroke-width="1.1" opacity=".52">${[[62,90],[353,46],[636,91],[73,356],[568,405],[680,341],[181,419]].map(([x,y])=>`<path d="M${x-5} ${y}h10m-5 -5v10"/>`).join('')}</g>
 <g transform="translate(0 33)" filter="url(#soft)" opacity=".8"><g transform="${pitch}" fill="#001512">${edge}</g></g>
 ${repeat(3,i=>`<g transform="translate(0 ${30-i*8})" fill="#061f20" stroke="#227360" opacity="${.5+i*.2}"><g transform="${pitch}" stroke-width="2">${edge}</g></g>`)}
 <path d="M24 232v13l238 211 435-194v-17L260 435Z" fill="url(#side)"/>
 <g transform="${pitch}">
 <g fill="#0d4136" stroke="#409e80" stroke-width="2">${edge}</g>
 <rect x="-12" y="-12" width="1074" height="704" fill="url(#lawn)" rx="8"/>
 ${repeat(6,i=>`<rect x="${i*175}" width="87.5" height="680" fill="#65efae" opacity=".07"/>`)}
 <rect width="1050" height="680" filter="url(#grain)" opacity=".16" style="mix-blend-mode:screen"/>
 <g color="#a2ffda" opacity=".8">${markings}</g>
 <g fill="none" stroke="#50ffc0" stroke-width="4" opacity=".3" filter="url(#bloom)">${edge}</g></g>
 ${goal(139,322,1)}${goal(581,157,-1)}
 <g fill="none" stroke-linecap="round">
 <path id="route" d="M176 213 Q260 115 424 122 Q569 127 569 254 Q490 280 372 246 Q285 312 258 355 Q169 326 176 213Z" stroke="#e0fff0" stroke-width="1.8" stroke-dasharray="5 7" opacity=".86"/>
 <path d="M100 196Q133 246 176 213M569 254Q545 325 614 246M424 122Q386 106 340 132" stroke="#84ffcf" stroke-width="1.6" stroke-dasharray="3 7" opacity=".65"/>
 </g>
 ${players.map(([x,y],i)=>`<g transform="translate(${x} ${y})"><ellipse cy="6" rx="9" ry="4" fill="#001d1b88"/><circle r="7" fill="#6effce" opacity=".55" filter="url(#bloom)"/><circle r="5.3" fill="${i%3===0?'#102d2c':'url(#ball)'}" stroke="#baffec" stroke-width="1.45"/></g>`).join('')}
 ${[[176,213],[424,122],[569,254],[258,355],[372,246]].map(([x,y],i)=>`<g transform="translate(${x} ${y})" stroke="${colors[i]}" fill="none"><ellipse rx="20" ry="11" opacity=".7"/><ellipse rx="32" ry="18" opacity=".36"/><ellipse rx="44" ry="24" opacity=".16"/></g>`).join('')}
 ${matchMedia('(prefers-reduced-motion: reduce)').matches?'':`<g><circle r="8" fill="white" filter="url(#bloom)"/><circle r="4.5" fill="white"/><animateMotion dur="14s" repeatCount="indefinite"><mpath href="#route"/></animateMotion></g>`}
 </svg>`
}

function artwork(i){
 const c=colors[i],bg=['#0c4138','#532c19','#37275e'][i];
 const scene=[
 `<g transform="matrix(.48 -.14 .27 .38 -121 54)" color="#62fbba" opacity=".45">${markings}</g>
 <path d="M0 180Q72 69 138 130T250 92T421 42" stroke="${c}" opacity=".3" stroke-width="15" fill="none" filter="url(#glow)"/>
 <path d="M0 180Q72 69 138 130T250 92T421 42" stroke="${c}" stroke-dasharray="6 5" stroke-width="2" fill="none"/>
 ${[[58,120],[138,130],[250,92],[330,48],[186,55],[214,185],[103,66],[351,155]].map(([x,y],k)=>`<g transform="translate(${x} ${y})"><circle fill="${c}" r="${k===2?26:11}" opacity=".68" filter="url(#glow)"/><circle fill="#eafff5" r="${k===2?7:4}"/><circle fill="none" r="${k===2?18:9}" stroke="${c}"/></g>`).join('')}`,
 `<g transform="translate(199 114) rotate(-13)">
 <g transform="translate(-101 -55) rotate(22 105 54)" fill="#67391e" stroke="#ffa55f"><rect width="210" height="108" rx="11"/><rect x="8" y="8" width="194" height="92" rx="7" stroke-dasharray="3 4"/></g>
 <path d="M-108-56H44a8 8 0 0 0 16 0H108q10 0 10 10v92q0 10-10 10H60a8 8 0 0 0-16 0h-152q-10 0-10-10v-92q0-10 10-10" fill="url(#ticket)" stroke="#ffe0b2"/>
 <g fill="#3c210e" font-family="Mono"><text x="-99" y="-24" font-size="12">MATCHDAY PASS</text><text x="-100" y="12" font-size="33" font-weight="700">A / 07</text><text x="-99" y="38" font-size="12">NORTH STAND</text>
 ${repeat(24,k=>`<rect x="70" width="31" height="${k%3===0?3:1.4}" y="${-42+k*3.5}"/>`)}</g><path d="M52-46v92" stroke="#6b3715" stroke-dasharray="5 5"/></g>`,
 `<g transform="translate(200 79)">${[60,30,0].map((y,k)=>`<g transform="translate(0 ${y})"><path d="M-101 0l101 49 101-49v9l-101 49-101-49Z" fill="#5b4096" stroke="#a580ff"/><path d="M-101 0L0-49 101 0 0 49Z" fill="${k===2?'url(#ledger)':'#372755'}" stroke="#d7bdff" stroke-width="1.5"/></g>`).join('')}
 <g transform="matrix(1 .48 -1 .48 0 0)" stroke="#402966" stroke-width="5" stroke-linecap="round" fill="none"><rect x="-26" y="-27" width="52" height="54" rx="6"/><path d="M-13-13h24M-13 0h24M-13 13h14"/></g></g>`
 ][i];
 return `<svg viewBox="0 0 400 215" aria-hidden="true"><defs><radialGradient id="bg${i}" r=".72"><stop stop-color="${bg}"/><stop offset="1" stop-color="${['#0b1b1b','#21160f','#171325'][i]}"/></radialGradient><pattern id="dots${i}" width="14" height="14" patternUnits="userSpaceOnUse"><circle r="1" cx="2" cy="2" fill="${c}" opacity=".27"/></pattern>
 ${i===0?'<filter id="glow"><feGaussianBlur stdDeviation="8"/></filter>':`<linearGradient id="${i===1?'ticket':'ledger'}" x2=".8" y2="1"><stop stop-color="${i===1?'#ffe3b0':'#e9deff'}"/><stop offset="1" stop-color="${i===1?'#ff9746':'#9561ef'}"/></linearGradient>`}</defs><rect width="400" height="215" fill="url(#bg${i})"/><rect width="400" height="215" fill="url(#dots${i})"/>${scene}</svg>`
}
