import {avatar,crumb,picnic} from './art.js?v=26add4936202'
import {esc,signal,pairLabel} from './view.js?v=26add4936202'

// Only aggregate counts and public product facts cross the boundary into the image.
export function cardFacts(d,s,r,previousOrder){
 if(!r.stability)return null
 const n=s.people.length,{both,once,neither}=r.stability
 const applied=r.both&&previousOrder?.result.status==='ready'&&!previousOrder.result.both
 const base=applied?previousOrder.result:r
 const change=signal(d,applied?previousOrder.basket:s,base)
 const rows=[[applied?'변경 전 주문표':'현재 주문표',base.stability.both]]
 if(base.single&&base.single.stability.both<n)rows.push(['한 묶음 교체',base.single.stability.both])
 if(applied){
  rows.push([s.binExample&&s.cart.bin?'변경 후 · 예시 가격':'변경 후 주문표',both])
 }else if(!r.both&&r.plan){
  const label={price:'두 주 후보 · 가격 미확정',over:'두 주 후보 · 예산 초과',ready:s.binExample&&r.plan.cart.bin?'두 주 조합 · 예시 가격':'두 주 조합'}
  rows.push([label[r.status],r.plan.stability.both])
 }
 if(rows.length===1)rows.splice(0,1,['두 주 모두',both],['한 주만',once],['두 주 모두 미반영',neither])
 const fact=change?{
  title:change.t.label+' · AI 언급 수',
  lines:[change.changed,change.common].map(p=>p.label+'  '+pairLabel(change.t,change.p,p.id))
 }:{
  title:'현재 주문표 · 필수 취향 반영',
  lines:[d.previous.week+'    '+r.before.count+'명',d.week+'    '+r.now.count+'명']
 }
 return {n,both,once,neither,rows,fact,comparison:applied||rows[0][0]==='현재 주문표',dates:d.previous.week+'  →  '+d.week}
}

export function cardSVG(f){
 const navy='#3b302a',blue='#21694f',muted='#70665c'
 const text=(x,y,t,size=20,weight=700,color=navy,anchor='start')=>
  '<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'" fill="'+color+'" text-anchor="'+anchor+'">'+esc(String(t))+'</text>'
 const mascot=(svg,x,y,width)=>svg.replace('<svg ','<svg x="'+x+'" y="'+y+'" width="'+width+'" height="'+width+'" ')
 const row=(item,i)=>{
  const [label,count]=item,y=321+i*62
  const dots=Array.from({length:f.n},(_,j)=>'<circle cx="'+(378-17*(f.n-1-j))+'" cy="'+(y-7)+'" r="6.6" fill="'+(j<count?blue:'#ebe5d9')+'"/>').join('')
  return text(44,y,label,label.length>10?17:20)+dots+text(493,y,count+' / '+f.n,22,800,blue,'end')
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 540 675" font-family="Apple SD Gothic Neo, Malgun Gothic, Noto Sans KR, sans-serif">'+
  '<rect width="540" height="675" fill="#fff6df"/><rect x="18" y="18" width="504" height="639" rx="30" fill="#fff"/>'+
  '<rect x="18" y="18" width="504" height="202" rx="30" fill="#e3f3e7"/>'+
  mascot(crumb(),43,38,34)+text(84,64,'한입만  /  우리 팀 간식 기록',19,800,blue)+
  text(44,112,'같은 주문표로 두 주 모두',25)+text(44,163,f.n+'명 중 '+f.both+'명 충족',38,900,blue)+
  text(44,197,'한 주만 '+f.once+'명   ·   두 주 모두 미반영 '+f.neither+'명',17,600,muted)+
  mascot(picnic(0,f.both?'biscuit':null),354,59,94)+mascot(picnic(2,f.both===f.n?'biscuit':null),417,109,78)+
  text(44,260,f.comparison?'두 주 모두 채운 인원':'우리 팀의 배정 결과',21,800)+
  '<path d="M44 277H496" stroke="#ebe5d9" stroke-width="2" stroke-dasharray="5 6"/>'+
  f.rows.map(row).join('')+
  '<rect x="37" y="473" width="466" height="122" rx="19" fill="#fff6df"/>'+
  text(57,505,f.fact.title,18,700,'#75501b')+text(57,540,f.fact.lines[0],21)+text(57,572,f.fact.lines[1],21)+
  text(43,635,'출처: GenRank.com',17,700,muted)+text(496,635,f.dates,16,600,muted,'end')+'</svg>'
}

export async function cardPNG(svg){
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
 try{
  const image=new Image()
  image.src=url
  await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=1080;canvas.height=1350
  canvas.getContext('2d').drawImage(image,0,0,1080,1350)
  return await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG 생성 실패')),'image/png'))
 }finally{URL.revokeObjectURL(url)}
}

// Embed only each selected character so downloaded cards also work offline.
export async function illustratedCard(svg){
 try{
  const doc=new DOMParser().parseFromString(svg,'image/svg+xml')
  const sheets=new Map()
  for(const face of doc.querySelectorAll('[data-animal]')){
   const n=Number(face.getAttribute('data-animal')),file=n<4?'friends.webp':'friends2.webp'
   if(!sheets.has(file)){
    const image=new Image()
    image.src=new URL(file,import.meta.url).href
    await image.decode()
    sheets.set(file,image)
   }
   const sheet=sheets.get(file),w=sheet.naturalWidth/2,h=sheet.naturalHeight/2
   const canvas=document.createElement('canvas')
   canvas.width=canvas.height=220
   canvas.getContext('2d').drawImage(sheet,n%2*w,Math.floor(n%4/2)*h,w,h,0,0,220,220)
   const image=doc.createElementNS('http://www.w3.org/2000/svg','image')
   image.setAttribute('width','74');image.setAttribute('height','72');image.setAttribute('x','3')
   image.setAttribute('href',canvas.toDataURL('image/png'))
   face.querySelectorAll(':scope > circle,:scope > g').forEach(el=>el.remove())
   face.prepend(image)
   face.removeAttribute('data-animal')
  }
  return new XMLSerializer().serializeToString(doc)
 }catch{return svg}
}
