import {pathToFileURL} from 'node:url'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {verified} from './evidence.mjs'
import {initial,match} from './public/engine.js'
import {trialBasket,header,foot,esc,view,original,categories,money,credit} from './public/view.js'
import {art,crumb} from './public/art.js'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const port=Number(process.env.PORT||4177)
const origin=process.env.PUBLIC_ORIGIN?new URL(process.env.PUBLIC_ORIGIN).origin:'http://127.0.0.1:'+port
export {origin}
export const assets=['engine.js','view.js','app.js','art.js','card.js','style.css','friends.webp','friends2.webp','snacks.webp','icons.webp','oak.webp']
let pages=new Map()
const key=x=>'/p/'+x.id
const link=(path,t)=>'<a href="'+path+'">'+esc(t)+'</a>'
const panel=b=>'<section class="panel">'+b+'</section>'
const qlink=t=>link('/q/'+t.slug,t.label)
const clink=g=>link('/c/'+g,categories[g])
let last,warning='',stamp=''
function localState(){
 try{return JSON.parse(read('.refresh-state.json'))}catch{return {}}
}
export function message({state,at},now=Date.now()){
 const age=now-at
 if(state==='loading'&&age>45000)state='timeout'
 if(state==='loading'&&age>=3000)state='slow'
 return ({loading:'새 주차의 응답을 확인하고 있어요.',slow:'GenRank 응답이 늦어지고 있어요.',pending:'이번 주 측정이 아직 끝나지 않았어요.',empty:'새 주차에 연결할 응답이 없어요.',timeout:'응답 시간이 초과되었어요.',error:'GenRank 자료를 갱신하지 못했어요.',invalid:'저장한 자료를 열 수 없어요.'})[state]||''
}
export function build(raw=read('data.json'),state=localState()){
 let d
 try{
  d=verified(JSON.parse(raw))
  if(!d.topics?.length||!d.items?.length||d.topics.filter(t=>t.slug).length!==13)throw Error()
  if(!d.items.every(p=>Number.isInteger(p.qty)&&p.qty>0&&Number.isInteger(p.price)&&(p.price===0?!p.survey:p.price>0&&p.survey?.count>0&&Math.round(p.survey.sum/p.survey.count)===p.price)))throw Error()
  if(!d.topics.every(t=>t.hits&&(!t.slug||t.models?.length)))throw Error()
 }catch{
  if(!last)throw Error('확정 자료가 없어요.')
  d=last;state={state:'invalid'};raw=stamp
 }
 const status=message(state)
 if(raw===stamp&&warning===status)return pages
 const fresh=new Map()
 const json=JSON.stringify(d).replaceAll('<','\\u003c')
 const intro=credit+' · 가격 출처: 한국소비자원 참가격 '+d.priceDate+' 조사 · 판매가격 단순 평균'
 const page=(path,name,desc,body,home=false)=>{
  fresh.set(path,`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(name)} | 한입만</title><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(name)} | 한입만"><meta property="og:description" content="${esc(desc)}"><link rel="canonical" href="${esc(origin+path)}"><meta property="og:url" content="${esc(origin+path)}"><meta property="og:image" content="${origin}/share.svg"><link rel="stylesheet" href="/style.css"><link rel="icon" href="/logo.svg"></head><body>${header(home)}${status?'<p class="notice" role="status">'+status+' '+d.week+' 주차 자료로 계속 이용할 수 있어요. <a href="/">다시 확인</a></p>':''}<main class="${home?'':'doc'}">${home?body:'<h1>'+esc(name)+'</h1><p>'+esc(desc)+'</p><p>'+intro+'</p>'+body+'<p>'+link('/guide','모든 상품과 질문')+link('/','간식 주문표 만들기')+'</p>'}</main>${foot(d)}${home?'<dialog aria-labelledby="dlg-title"></dialog><div id="notice" hidden role="status"></div><script type="application/json" id="dataset">'+json+'</script><script type="module" src="/app.js"></script>':''}</body></html>`)
 }
 page('/','한입만 · AI 간식 생존 실험','누구의 접시가 먼저 빌지 예측하고 GenRank.com의 AI 답변을 하나씩 제외하세요. 마지막 한 곳이 남았을 때 질문을 바꿔 같은 순서로 다시 비교합니다.',view(d,trialBasket(d,initial(),true),false,true),true)
 const plist=items=>items.map(p=>link(key(p),p.name)).join(' ')
 const info=t=>panel('<h2>'+qlink(t)+'</h2>'+original(t,d.week)+clink(t.group)+'<div>'+plist(d.items.filter(p=>match(t,p.id)))+'</div>')
 page('/guide','상품별 근거','GenRank.com 질문에 등장한 간식과 한입만이 연결한 판매 규격을 확인하세요.',panel(Object.keys(categories).map(clink).join(''))+panel(plist(d.items))+d.topics.filter(t=>!t.pending).map(info).join(''))
 for(const g in categories)page('/c/'+g,categories[g]+' 질문 모음','팀 간식으로 고를 수 있는 '+categories[g]+' 관련 질문과 상품입니다.',d.topics.filter(t=>t.group===g).map(info).join(''))
 for(const t of d.topics.filter(t=>t.slug)){
  const matches=d.items.filter(p=>t.hits[p.id])
  const prior=d.previous?.topics.find(row=>row.slug===t.slug)
  const history=prior?panel('<h2>지난 측정 근거</h2>'+original(prior,d.previous.week)+prior.models.map((m,i)=>'<div class="row"><b>'+esc(m)+'</b><small>'+esc(prior.entities[i].join(', ')||'연결된 상품 없음')+'</small></div>').join('')):''
  const evidence=panel('<h2>GenRank.com API 응답 근거</h2><code>GET /api/v2/questions/results</code><p>한국어 질문 · '+esc(t.slug)+'</p><p>각 답변의 상품명 중 한입만에 연결된 항목만 표시해요. 같은 AI에서 같은 상품은 한 번만 세요.</p>'+t.models.map((m,i)=>'<div class="row"><b>'+esc(m)+'</b><small>'+esc(t.entities[i].join(', ')||'연결된 상품 없음')+'</small></div>').join(''))
  page('/q/'+t.slug,t.label,t.q+' · '+(t.archive||d.week)+' 측정 주차',original(t,d.week)+clink(t.group)+matches.map(p=>panel(art(p.id)+'<h2>'+link(key(p),p.name)+'</h2>AI '+t.models.length+'곳 중 '+t.hits[p.id].length+'곳 언급')).join('')+evidence+history)
 }
 for(const p of d.items)page(key(p),p.name,p.name+' 관련 질문과 주문표에 적용하는 포장 수량 및 가격입니다.',art(p.id)+panel(p.price?p.qty+p.unit+' · '+money(p.price)+' · '+esc(p.spec)+' · 조사 가격 '+p.survey.count+'건 평균':esc(p.spec)+' · 일치하는 조사 가격 없음 · 주문표에서 가격과 수량 직접 입력')+d.topics.filter(t=>match(t,p.id)).map(info).join(''))
 last=d;warning=status;stamp=raw;pages=fresh
 return pages
}
export const logo=crumb().replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ')
const social='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630"><rect width="1200" height="630" fill="#365cdb"/>'+crumb().replace('<svg ','<svg x="70" y="150" width="310" height="310" color="#ffdf72" ')+'<text x="420" y="290" font-size="122" fill="#ffda69" font-family="sans-serif" font-weight="900">한입만</text><text x="420" y="400" font-size="58" fill="white" font-family="sans-serif">우리 팀 간식 주문표</text></svg>'
export function handler(req,res){
 const send=(code,type,data)=>{res.writeHead(code,{'Content-Type':type+'; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; img-src 'self' blob:; frame-ancestors 'self'; base-uri 'none'; object-src 'none'"});res.end(data)}
 try{
  const path=new URL(req.url,origin).pathname
  if(assets.includes(path.slice(1))&&path.endsWith('.webp'))return send(200,'image/webp',readFileSync(new URL('public'+path,import.meta.url)))
  if(assets.some(a=>path==='/'+a))return send(200,path.endsWith('.css')?'text/css':'text/javascript',read('public'+path))
  if(path==='/logo.svg'||path==='/share.svg')return send(200,'image/svg+xml',path==='/logo.svg'?logo:social)
  try{build()}catch{if(last)build('',{state:'invalid'});else return send(503,'text/html','<!doctype html><meta charset=utf-8><h1>아직 확인된 자료가 없어요.</h1><a href=\"/\">다시 확인</a>')}
  if(pages.has(path))return send(200,'text/html',pages.get(path))
  return send(404,'text/plain','페이지가 없어요.')
 }catch{return send(503,'text/plain','주문표를 열 수 없어요. 저장된 데이터를 확인해 주세요.')}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)createServer(handler).listen(port,'127.0.0.1',()=>console.log('한입만 '+origin))
