const shapes={
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',close:'M6 6l12 12M6 18 18 6',
 pen:'M14 6l4 4M4 20l4.5-1L20 7.5a2 2 0 0 0 0-3l-.5-.5a2 2 0 0 0-3 0L5 15.5Z',
 cart:'M3 10h18l-2 10H5ZM7 10l3-6m7 6-3-6M9 14v2m6-2v2',
 people:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20c0-8 16-8 16 0M17 5q5 3 0 6m2 3q3 1 3 5',
 check:'M5 12l5 5L20 7',right:'M9 5l7 7-7 7',arrow:'M4 12h16m-7-7 7 7-7 7',
 reset:'M3 4v6h6M4 9a9 9 0 1 1 .5 8',share:'M9 11l7-5M9 13l7 5M9 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 17v-5h-1M12 7v.5',
 swap:'M3 8h17l-4-4m5 12H4l4 4',link:'M9 15l6-6m-3-2 3-3a4 4 0 0 1 6 6l-3 3M12 17l-3 3a4 4 0 0 1-6-6l3-3',
 bag:'M4 7h16l1 14H3ZM9 9V6a3 3 0 0 1 6 0v3'
}
export const icon=k=>'<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[k]+'"/></svg>'
export function crumb(happy=true){
 return `<svg aria-hidden="true" viewBox="0 0 84 80" class="crumb"><g stroke="#36271a" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"><path fill="#ffbe57" d="M44 6Q19 2 9 24T16 65Q35 82 57 70Q77 61 75 36Q63 40 61 26Q47 28 49 15Q42 13 44 6Z"/><path fill="#864323" stroke-width="2" d="M17 28l6-6 5 7-6 3ZM51 62l5-6 4 6-5 3ZM29 12l4 3-4 3-3-3Z"/><path d="M29 40v4m22-6v4M36 ${happy?'46q4 7 9-1':'50q4-6 9-1'}" fill="none"/><path d="M60 8l5 5m7 8 5-1" stroke="currentColor" stroke-width="5"/></g><path d="M20 49h5m30-3h5" stroke="#f67b49" stroke-width="5" stroke-linecap="round"/></svg>`
}
export const animals=['고양이','강아지','토끼','햄스터','병아리','곰','여우','판다']
export function avatar(n,served){
 const [bg,fur,ear,kind]=[
  ['#ffe6be','#ffb356','#ff9365','cat'],
  ['#d4edff','#fff7df','#ab6842','dog'],
  ['#ffddec','#fffdf6','#ffacbc','bun'],
  ['#e5e0ff','#e9ad70','#ffc397','ham'],
  ['#e6f2d4','#ffdb62','#ff9c42','chick'],
  ['#f9dec1','#b57854','#ffc290','bear'],
  ['#d6efec','#ff8843','#ffaf77','fox'],
  ['#f5e7bc','#fffdf7','#453935','panda']
 ][n]
 const ink='#493026',mirror=shape=>shape+'<g transform="translate(80 0) scale(-1 1)">'+shape+'</g>'
 const ears={
 cat:'<path d="M13 37Q8 3 18 10L35 22" fill="'+fur+'"/><path d="M17 27 16 16 25 22" fill="#ff9075" stroke="none"/>',
 dog:'<path d="M30 22Q18 9 7 31Q0 51 14 52Q24 50 26 39" fill="'+ear+'"/>',
 bun:'<path d="M23 35Q7 3 22 3Q34 3 36 30" fill="'+fur+'"/><path d="M26 26Q18 8 23 9Q27 10 30 25" stroke="none" fill="'+ear+'"/>',
 ham:'<circle cx="19" cy="25" r="12" fill="'+fur+'"/><circle cx="19" cy="25" r="7.5" fill="#ff9979" stroke="none"/>',
 bear:'<circle cx="19" cy="22" r="12" fill="'+fur+'"/><circle cx="19" cy="22" r="6" stroke="none" fill="#e1a071"/>',
 panda:'<circle cx="17" cy="23" r="12" fill="#403432"/>',
 fox:'<path d="M13 39Q5 1 17 11L33 23" fill="'+fur+'"/><path d="M17 28 15 17 25 23Z" fill="#fff7e0" stroke="none"/>',
 chick:''
 }[kind]
 const detail={
 cat:'<path d="M33 20l2 7m6-8v8m7-7-2 7" stroke="#bd692e" stroke-width="3.6"/>'+mirror('<path d="M10 47l8 1m-6 6 7-2" stroke-width="2"/>'),
 dog:'<path d="M21 25Q29 18 35 24Q39 33 32 42Q22 50 17 40Q15 34 21 25Z" fill="#c78651" stroke="none"/>',
 bun:'<g fill="#ff7979" stroke-width="1.8"><path d="M52 28Q44 19 45 26L45 33Q46 37 53 31Q63 38 63 32L61 24Q59 20 52 28Z"/><circle cx="53" cy="29" r="3.5"/></g>',
 ham:'<path d="M35 20Q39 16 45 20L43 36Q56 38 58 57Q41 68 22 57Q22 40 37 36Z" fill="#fff4d9" stroke="none"/>',
 bear:'<ellipse cx="40" cy="50" rx="12" ry="10" fill="#ffdda8" stroke="none"/>',
 fox:mirror('<path d="M40 58Q31 39 13 45Q16 59 40 63Z" fill="#fff5d5" stroke="none"/>'),
 panda:mirror('<ellipse cx="26" cy="43" rx="9" ry="11" fill="#443834" transform="rotate(30 26 43)" stroke="none"/>'),
 chick:'<path d="M35 20Q29 6 39 15Q44 5 43 18" fill="#ffcf4c"/>'
 }[kind]
 const mouth=kind==='chick'?'<path d="M33 47q7-7 14 0-7 10-14 0Z" fill="#ff9138"/>':(kind==='dog'?'<path d="M36 51Q40 65 44 51Z" fill="#f98183" stroke-width="2"/>':'')+'<path d="M37 46q3-2 6 0l-3 3Z" fill="'+ink+'" stroke-width="1.6"/><path d="M33 50q3 5 7-1 4 6 7 1" stroke-width="2.3" fill="none"/>'
 return `<svg aria-hidden="true" class="face" data-animal="${n}" viewBox="0 0 80 80"><circle cx="40" cy="40" r="40" fill="${bg}"/><g stroke="${ink}" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">${mirror(ears)}<path d="M11 44Q13 18 40 18Q67 18 69 44Q74 65 40 65Q6 65 11 44Z" fill="${fur}"/>${detail}${mirror('<ellipse cx="20" cy="49" rx="5.4" ry="3.5" fill="#ff8f85" stroke="none"/><ellipse cx="27" cy="42" rx="3.6" ry="4.8" stroke="none" fill="#302021"/><circle cx="26" cy="40" r="1.3" fill="white" stroke="none"/>')}${served===false?'<path d="M34 54 Q40 47 46 54" fill="none"/>':mouth}${mirror('<path d="M20 65C16 58 29 54 32 63C35 70 23 71 20 65Z" stroke-width="2.2" fill="'+fur+'"/>')}</g></svg>`
}
const bottle=`<path fill="#d6f6ff" stroke="#4394c5" stroke-width="1.6" d="M65 24V13h22v11Q107 36 103 48l-2 5 2 48q-1 7-12 6H61q-14 0-12-7l2-47Q43 38 65 24Z"/><rect x="62" y="8" width="28" height="13" rx="3" fill="#1977cd"/><path d="M55 46h42m-42 6h42m-42 40h42m-42 6h42" stroke="#85c5ea" stroke-width="3"/><path fill="#1752c2" d="M49 56h54v32H49z"/><path fill="#e3f4ff" d="M49 56h54v5Q78 53 49 68Z"/><text x="76" y="80" font-size="15" fill="white">포카리</text><path stroke="#fff" d="M68 29Q56 34 56 44M57 90v10" fill="none" stroke-width="5" stroke-linecap="round"/>`
const pie=`<ellipse cx="88" cy="80" rx="34" ry="15" fill="#552519"/><path fill="#fff4da" d="M56 75q38 17 64-3v9Q88 98 56 82Z"/><ellipse cx="88" cy="71" rx="34" ry="14" fill="#71351e"/><path d="M62 69q12-12 37-7" stroke="#ab6039" stroke-width="4" fill="none"/>`
const cup=`<path d="M105 73q24-7 13 8l-15 6" stroke="#fff9e9" stroke-width="6" fill="none"/><path d="M55 69h55q-2 30-25 29Q59 98 55 69" fill="#fff9e9"/><ellipse cx="82" cy="69" rx="27" ry="8" fill="#985028" stroke="#fffaf1" stroke-width="4"/><path d="M79 65q24 5-3 7" stroke="#f1c991" stroke-width="2" fill="none"/>`
const noodle=`<ellipse cx="76" cy="83" rx="44" ry="18" fill="#fff6ce"/><ellipse cx="76" cy="81" rx="39" ry="15" fill="#dd4722"/><g stroke="#ffce54" stroke-width="4" fill="none"><path d="M45 83q13-21 30 0t27-5M52 89q12-18 33-4t10-15M78 86Q99 76 96 53M85 80q20-7 17-28"/></g><path d="M91 52l45-14m-46 19 46-13" stroke="#562b20" stroke-width="3"/><ellipse cx="58" cy="78" rx="13" ry="9" fill="#fff8ce"/><circle cx="58" cy="78" r="6" fill="#ffad11"/>`
export function art(id){
 const [c,side,label,ink,angle]=({
 pie:['#e73232','#a72325','초코파이','white',-6],mix:['#ffcf28','#d69413','Maxim','#b72a18',5],
 water:['','','','',3],drink:['','','','',-4],noodle:['#f33b24','#a62321','辛 라면','#201914',7],hot:['#2d2425','#121416','불닭','#ffede4',-6],
 pod:['#147554','#153e35','BLEND','#fff6cb',5],stick:['#ff6331','#a72f16','새우깡','white',-5],
 bin:['#282033','#171529','빈츠','#ffddac',4],lotus:['#b73424','#742217','비스코프','#fff1cf',-5],cookie:['#78a44b','#526835','쿠크다스','#fff6d1',6]
 })[id]
 const bag=['noodle','hot','stick'].includes(id)
 const pack=bag?`<path d="M22 14l10-4 10 4 10-4 10 4 10-4 10 4 10-4 10 4 10-4 12 4-5 43 9 49-11-3-10 3-10-3-10 3-10-3-10 3-10-3-10 3-10-3-13 3 5-52Z" fill="${c}" stroke="${side}" stroke-width="2"/><path d="M25 19h98M25 99h100" stroke="${side}" stroke-width="3"/>`:`<path fill="${side}" d="M16 25l14-10h106v78l-12 10H16Z"/><path d="M16 25l14-10h106l-12 11Z" fill="${c}"/><path d="M16 25l14-10h106l-12 11Z" fill="white" opacity=".32"/><rect x="16" y="25" width="108" height="78" rx="3" fill="${c}"/><path d="M22 31h12" stroke="white" opacity=".7" stroke-width="3"/>`
 const inside=id==='pie'?pie:id==='mix'?cup:bag&&id!=='stick'?noodle:id==='pod'?'<path d="M55 91l6-24q17-9 29 0l6 24Z" fill="#dbaa68"/><path stroke="#faf1c5" stroke-width="5" d="M50 92h52"/>':id==='stick'?'<path stroke="#ffc959" stroke-width="9" d="M45 65l19 23m3-28 12 28m19-25-3 24"/>':'<rect x="45" y="61" width="57" height="32" rx="6" fill="#ffcf86" stroke="#d99348" stroke-width="4"/><path d="M56 70h34v13H56Z" fill="none" stroke="#b16529" stroke-width="2"/>'
 return `<svg viewBox="0 0 152 124" aria-hidden="true" class="art" data-snack="${id}" font-family="Arial, Malgun Gothic, sans-serif" font-weight="1000" text-anchor="middle"><ellipse cx="77" cy="108" rx="${['drink','water'].includes(id)?34:54}" ry="7" fill="#254a39" opacity=".14"/><g transform="rotate(${angle} 76 68)">${id==='water'?bottle.replace('포카리','삼다수').replace('#1752c2','#0979a6').replace('#e3f4ff','#89e0b4'):id==='drink'?bottle:pack+'<text x="71" y="51" fill="'+ink+'" font-size="'+(id==='mix'?28:bag?26:21)+'" letter-spacing="-1">'+label+'</text>'+inside}</g></svg>`
}

export function picnic(n,id){
 const plate='<ellipse cx="40" cy="71" rx="30" ry="8" fill="#e3cbb3" stroke="#704d35" stroke-width="1.6"/><ellipse cx="40" cy="69" rx="30" ry="8" fill="#fffcf5" stroke="#704d35" stroke-width="1.5"/><ellipse cx="40" cy="69" rx="21" ry="4.5" fill="#f0ede2" stroke="#a4baac"/>'
 const snack=id?(id==='biscuit'?crumb():art(id)).replace('<svg ','<svg x="20" y="43" width="40" height="33" ').replace(/class="(art|crumb)"/,'class="portion"'):''
 return avatar(n,!!id).replace('</svg>',plate+snack+'</svg>')
}
