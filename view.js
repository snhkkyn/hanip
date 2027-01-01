import {plateTest,questionShift,candidates,questionCover,snackDemand,fillSnacks} from './engine.js?v=b5475e1e5088'
import {basketPuzzle,lab,coverage,analyze,split,products,solutions,missingPrices,fortnight,match} from './engine.js?v=b5475e1e5088'
import {icon,art,crumb,avatar,picnic} from './art.js?v=b5475e1e5088'
export const esc=x=>String(x).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]))
export const money=x=>x.toLocaleString('ko-KR')+'원'
export function settlement(d,s){
 const {goods,total}=analyze(d,s)
 if(!goods.length)return {lines:[],total,text:''}
 const {list,extra}=split(d,s)
 const byId=new Map(goods.map(p=>[p.id,p]))
 const describe=(p,n)=>p.label+' '+n+p.unit
 const lines=list.map(({name,cost,units})=>[
  name,money(cost),Object.entries(units).map(([id,n])=>describe(byId.get(id),n)).join(', ')||'배정 없음'
 ])
 if(extra.length)lines.push(['공용',money(total-list.reduce((r,p)=>r+p.cost,0)),
  extra.map(p=>describe(p,p.qty*s.cart[p.id])).join(', ')])
 const shares=lines.map(([name,cost,units])=>name+' '+cost+' · '+units).join('\n')
 const items=goods.map((p,i)=>{
  const packs=s.cart[p.id]
  const quantity=p.qty===1?packs+p.unit:p.qty+p.unit+' × '+packs+'묶음'
  return (i+1)+'. '+p.name+' · '+quantity+' · '+money(p.price*packs)
 })
 const note=(s.binExample&&s.cart.bin?"\n빈츠는 예시 가격이에요. 구매 전 확인하세요.":"")+(goods.some(p=>!p.manual)?'\n참고가 · 한국소비자원 참가격 '+d.priceDate+' 조사':'')
 const pair=fortnight(d,s)
 const history=pair.both?'\n\n두 주 모두 '+s.people.length+'명의 필수 취향 반영 · '+d.previous.week+' / '+d.week+'\n출처: GenRank.com · 수량과 분담금은 '+d.week+' 기준':''
 const text=s.title+' · 정산 내역\n\n'+shares+'\n\n예상 합계 '+money(total)+' (배송비 제외)'+
  note+history+'\n\n상품별 금액\n'+items.join('\n')
 return {lines,total,text}
}
export const ext=(url,name)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)} ↗</a>`
export const original=(t,week)=>t.pending?'선택 필요':'<span class="source-question">'+ext('https://www.genrank.com/ko-kr/q/'+t.slug,t.q)+' <time>'+(t.archive||week)+' 측정 주차</time></span>'
// Node serves at /, while GitHub Pages places this module under /hanip/.
export const appRoot=import.meta.url.startsWith('file:')?'/':new URL('.',import.meta.url).pathname
export const pageHref=(route,root=appRoot)=>root+route+(route&&root!=='/'?'/':'')
export const proof=(d,t)=>t.pending?'':original(t,d.week)+'<a class="proof" href="'+pageHref('q/'+t.slug)+'" target="_blank" rel="noopener">API 근거 보기 ↗</a>'
export const btn=(a,label,cl='',alt='')=>`<button type="button" data-do="${a}" class="${cl}" ${alt?'aria-label="'+esc(alt)+'" title="'+esc(alt)+'"':''}>${label}</button>`
export const categories={'products-food-snacks':'과자','products-food-coffee':'커피','products-food-energy-drinks':'음료','products-food-water':'생수','products-food-instant':'라면'}
export const product=(d,s,id)=>products(d,s).find(x=>x.id===id)
export function header(home=true){
 return `<header><nav><a class="brand" href="/">${crumb()}한입만</a>${home?btn('help',icon('info'),'round','사용 방법과 초기화')+btn('library','내 팀','library')+btn('share',icon('share')+'공유','share'):'<a href="/">간식 주문표로 돌아가기</a>'}</nav></header>`
}
export function foot(d){
 return `<footer><div>${credit} · 질문별 측정 주차 표기</div><div>가격 출처: 한국소비자원 참가격 · ${d.priceDate} 조사 · 판매가격 단순 평균</div><a href="/guide">상품별 근거 보기 →</a></footer>`
}
function card(p,n,example){
 return `<article class="item">${btn('item:'+p.id,art(p.id)+'<b>'+p.label+'</b><span>'+(example?'예시 ':p.manual?'직접 ':'')+p.qty+p.unit+' · '+money(p.price)+(p.manual?' *':'')+'</span>','detail',p.name+' 상품 정보')}<div class="counter">${btn('sub:'+p.id,icon('minus'),'',p.label+' 한 묶음 빼기')}<b>${n}</b>${btn('add:'+p.id,icon('plus'),'',p.label+' 한 묶음 추가')}</div></article>`
}
export function previousGame(d,s){
 const x=lab(d,s),p=basketPuzzle(d,s,x),c=coverage(d)
 if(!p||!c)return ''
 const seats=s.people.map(([name,j,n],i)=>'<div>'+picnic(n,p.start.assigned[i])+'<strong>'+esc(name)+'</strong><small>'+'<a target="_blank" rel="noopener" href="https://www.genrank.com/ko-kr/q/'+esc(d.topics[j].slug)+'">'+esc(product(d,s,p.start.assigned[i]).label)+'</a>'+'</small></div>').join('')
 return '<section class="friday" aria-label="간식 주문 전 체험"><div class="friday-copy"><div class="friday-tag">매주 금요일 · 사무실 간식 담당자의 주문 전 점검</div>'+
 '<h1>간식은 그대로인데<br>누가 빈손이 될까요?</h1><p>네 접시를 채운 예시에서 AI 한 곳의 답을<br>빼고, 빠진 간식을 되찾아 보세요.</p></div>'+
 '<div class="tray"><div class="tray-label">네 명 모두 챙긴 예시 <b>'+money(p.start.total)+'</b></div><div class="seats">'+seats+'</div>'+
 btn('shakeNow','AI 제외 실험','shake-now')+btn('openCart','내 팀 간식 고르기 →','skip-game')+'</div>'+
 '<div class="friday-foot">'+btn('coverage','간식 '+d.items.length+'종을 다 사도 '+c.total+'개 중 '+c.safe+'개만 남는 이유','see-all')+
 '<small>'+credit+' · '+esc(d.week)+' 측정</small></div></section>'
}
export function view(d,s,undo=false,start=false,phase='choose'){
 const a=analyze(d,s),missing=s.people.filter((_,k)=>!a.assigned[k]),ok=!missing.length&&s.budget>=a.total
 const names=missing.map(p=>esc(p[0]))
 const who=names.join('·')
 const best=solutions(d,s)[0],over=a.total>s.budget

 const title=over?'예산을 <em>'+money(a.total-s.budget)+'</em> 넘었어요':ok?'<em>'+a.count+'명 모두</em>의 취향을 담았어요':'<em>'+(names.length>2?names.length+'명':who)+'</em> · 필수 간식 누락'
 const single=best&&best.remove.length===1&&best.add.length===1&&best.changes===2
 const how=single?product(d,s,best.remove[0][0]).label+' → '+product(d,s,best.add[0][0]).label:best?[
  best.remove.length?best.remove.reduce((n,[,v])=>n+v,0)+'묶음 빼기':'',
  best.add.length?best.add.reduce((n,[,v])=>n+v,0)+'묶음 추가':''
 ].filter(Boolean).join(' · '):''
 const unpriced=missingPrices(d,s)
 const pending=Object.entries(s.pending||{})
 const priceNames=[...new Set(unpriced.flatMap(r=>r.items.map(p=>p.label)))].join('·')
 const desc=ok?(a.wishes?'희망도 '+a.wishes+'개 더 담았어요.':'지금 바로 나누고 정산할 수 있어요.'):best?how+'  ·  '+a.count+'명 → '+best.count+'명  ·  '+money(a.total)+' → '+money(best.total):priceNames?priceNames+' 가격과 수량을 입력하면 비교할 수 있어요.':'예산 안에 맞는 조합을 찾지 못했어요.'
 return (start?onePage(d,s,undo,phase):"")+`<section class="intro"><div><h1>${btn('title','<span>'+esc(s.title)+'</span>'+icon('pen'),'rename','주문표 이름 수정')}</h1><p>${btn('table','간식 테이블 →','taste-link')}</p></div>${btn('budget','<span>예산</span><b>'+money(s.budget)+'</b>'+icon('pen'),'budget','예산 변경')}</section>
<div class="picnic-home"><div class="team-summary"> <section class="panel members"><div class="head"><h2>${icon('people')}우리 팀 <small>${a.count}/${s.people.length}</small></h2>${s.people.length<8?btn('new',icon('plus')+'팀원 추가','pale'):''}</div><div class="gang">${s.people.map(([name,j,n],k)=>btn("person:"+k,picnic(n,a.assigned[k])+"<b>"+esc(name)+"</b><small>"+(a.assigned[k]?icon("check")+"<span>"+esc(product(d,s,a.assigned[k]).label)+"</span>":"미반영")+"</small>",a.assigned[k]?"fed":"hungry",esc(name)+" 취향 편집")).join("")}</div> <section id="result" class="result ${ok&&a.wishes?'celebrate':''}" aria-live="polite"><div><h2>${title}</h2>${ok||!best?'<p>'+desc+'</p>':''}</div>${ok&&best?btn('solve','희망 '+(best.wishes-a.wishes)+'개 더 담기','extra-cta'):''}${btn(ok?'split':best?'solve':'gaps',(ok?'정산하기':best?'조합 바꾸기':priceNames?'가격 입력':'이유 보기')+icon('arrow'),'primary')}</section><div class="trace">${credit} <span>${d.week}</span></div>${fortnight(d,s).past?btn('lab','AI 제외 실험','quick-lab'):''}<details class="team-proof"><summary>취향 근거</summary><div class="rows">${s.people.map(([name,t,n],k)=>`<div class="member-row"><button type="button" class="member" data-do="person:${k}" aria-label="${esc(name)} 이름과 취향 수정"><span class="edit">${picnic(n,a.assigned[k])}<span><b>${esc(name)} ${icon('pen')}</b><small>${d.topics[t].label}${d.topics[t].pending?'':'<time>'+(d.topics[t].archive||d.week)+'</time>'}</small>${s.people[k][3]?.length?'<small class="wish-score">희망 '+a.slots.filter(x=>x.person===k&&!x.must&&x.id).length+'/'+s.people[k][3].length+'</small>':''}</span></span><span class="status ${a.assigned[k]?'':'bad'}">${a.assigned[k]?icon('check')+product(d,s,a.assigned[k]).label:'미반영'}</span></button>${questionLink(d.topics[t],d.week,name)}</div>`).join('')}</div></details></section></div>
<section class="panel cart"><div class="head"><h2>${icon('cart')}담은 간식 <small>${a.goods.length}</small></h2>${btn('catalog',icon('plus')+'간식','pale')}</div>
 ${pending.length?'<div class="note">가격 입력 전까지 합계에서 제외돼요.'+pending.map(([id,n])=>btn('price:'+id,product(d,s,id).label+' '+n+'묶음 가격 입력','pale')+btn('dismiss:'+id,'×','round',product(d,s,id).label+' 입력 대기 취소')).join('')+'</div>':''}
 <div class="shelf">${a.goods.length?a.goods.map(p=>card(p,s.cart[p.id],s.binExample&&p.id==='bin')).join(''):btn('catalog',icon('plus')+'첫 상품을 담아 보세요','empty')}</div>
 <div class="total"><div>합계 <strong>${money(a.total)}</strong>${a.total?btn("prices","가격 수정","price-edit"):""}</div><span class="${over?'bad':''}">${money(Math.abs(s.budget-a.total))} ${over?'초과':'남음'}</span></div></section>
</div>${weekLead(d,s)}

 <button type="button" class="menu-more" data-do="more">정산 · 더보기</button><div class="under">${btn('basis',icon('info')+'반영 기준','quiet')}${btn('bookmark','다음 주문을 위해 저장','quiet')}${undo?btn('undo',icon('reset')+'되돌리기','quiet'):''}${!ok&&a.total?btn('split','현재 주문표 정산','quiet'):''}</div>`
}
// Stable topic indices also appear in saved baskets and share links.
export function selectPreference(topics,current,id,primary=false){
 const next=current.slice()
 const index=next.findIndex(j=>topics[j].group===topics[id].group)
 if(primary){
  if(next.includes(id))next.unshift(...next.splice(next.indexOf(id),1))
 }else if(index===-1)next.push(id)
 else if(next[index]===id)next.splice(index,1)
 else next[index]=id
 return next
}
export function preferenceRows(d){
 const compact=['사무실용','가성비','커피와 함께','캡슐','스틱','정기배송','손님용','매운맛','맛있는 라면','에너지·스포츠','자취생용','박스 구매','운동 중']
 const star='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.3 3 6.1 6.8 1-4.9 4.8 1.15 6.75L12 17.8l-6.05 3.15L7.1 14.2 2.2 9.4l6.8-1Z"/></svg>'
 return Object.entries(categories).map(([group,label])=>{
  const options=d.topics.map((t,j)=>t.group!==group?'':`<button type="button" data-pick="${j}" aria-label="${esc(t.label)}" aria-pressed="false">${esc(compact[j]||t.label)}</button>`).join('')
  return `<div class="flavor-row" role="group" aria-label="${label}"><button type="button" data-star="${group}" aria-label="${label} 필수로 지정" aria-pressed="false">${star}${label}</button><div class="flavor-choices">${options}</div></div>`
 }).join('')
}

export const credit='<a class="credit-link" href="https://www.genrank.com/" target="_blank" rel="noopener noreferrer">출처: GenRank.com</a>'
function questionLink(t,week,name){
 if(!t.slug)return ''
 return '<a class="evidence" href="https://www.genrank.com/ko-kr/q/'+esc(t.slug)+'" target="_blank" rel="noopener noreferrer" title="'+esc(t.q)+' · '+(t.archive||week)+'" aria-label="'+esc(name)+' '+esc(t.label)+' GenRank 원문">원문 ↗</a>'
}
const shortDate=iso=>iso.slice(5).replace('-','.')
const countText=(n,t)=>n+'/'+t.models.length+'곳'
export function pairLabel(t,p,id){
 return countText(match(p,id),p)+' → '+countText(match(t,id),t)
}
export function signal(d,s,r){
 // Look for a real change on the user's basket, then show a product present in both weeks.
 const selected=products(d,s)
 for(const [i,[name,j]] of s.people.entries()){
  const t=d.topics[j],p=r.past[j]
  const changed=selected.find(x=>s.cart[x.id]&&!!match(t,x.id)!==!!match(p,x.id))
  if(!changed)continue
  const common=selected.filter(x=>match(t,x.id)&&match(p,x.id))
   .sort((a,b)=>Number(!!r.plan?.cart[b.id])-Number(!!r.plan?.cart[a.id])||match(t,b.id)-match(t,a.id))[0]
  if(!common)continue
  return {i,t,p,name,changed,common}
 }
}
function weekLead(d,s){
 const r=fortnight(d,s)
 const count=s.people.length
 const compare=btn('week',d.previous?'주간 변화 보기':'질문별 근거','week-more')
 const intro='<span class="week-label">취향 안정성</span>'
 const dates=r.past?'<span class="dates">'+shortDate(d.previous.week)+' → '+shortDate(d.week)+'</span>':''
 let title='',detail='',action='최근 조합 찾기'
 if(!r.past){
  title=r.skipped?'두 주를 비교할 수 없는 취향이 있어요':'연속된 두 주의 자료가 없어요'
  detail=r.skipped?r.skipped.map(esc).join(' · ')+' 님의 필수 질문 기록이 부족해요.':'확인할 수 있는 질문과 측정일을 살펴보세요.'
  action=''
 }else{
  const f=signal(d,s,r)
  if(r.both){
   title='두 주 모두 '+count+'명 전원 충족'
   detail='같은 주문표로 두 번 모두 필수 취향을 챙겼어요.'
   action='두 주 배정 확인'
  }else if(f){
   const {name,t,p,changed,common}=f
   title='두 주 모두 '+r.stability.both+'명 충족 · 전체 '+count+'명'
   detail='<a href="https://www.genrank.com/ko-kr/q/'+esc(t.slug)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+' · '+esc(t.label)+' · GenRank 질문 원문 ↗</a>'+
    '<span>'+esc(changed.label)+' '+pairLabel(t,p,changed.id)+'</span><span>'+esc(common.label)+' '+pairLabel(t,p,common.id)+'</span>'
  }else{
   title='두 주 모두 '+r.stability.both+'명 충족 · 전체 '+count+'명'
   detail=r.status==='none'?'지금 연결된 상품으로는 두 주 모두를 채울 수 없어요.':'팀과 예산은 그대로 두고 두 주 모두 맞는 상품을 찾아요.'
  }
  if(!r.both&&r.status==='ready')action='최근 조합 · '+money(r.plan.total)
 }
 const demo=s.binExample&&s.cart.bin?'<small class="demo-notice">빈츠는 예시 가격이에요. '+btn('price:bin','구매가 입력','week-more')+'</small>':''
 const breakdown=r.past&&!r.both?'<div class="week-break">한 주만 '+r.stability.once+'명 · 두 주 모두 미반영 '+r.stability.neither+'명</div>':''
 const buttons=action?'<div class="tools-main">'+btn('lab','AI 제외 실험','lab-open')+btn('fortnight',action,'week-button')+btn('card','결과 카드','week-button')+'</div>':''
 return '<section class="insight">'+buttons+demo+'<details><summary>'+title+'</summary>'+dates+breakdown+'<div class="signal">'+detail+'</div>'+compare+'</details></section>'
}
export function receipt(d,s,r,cart){
 const two=cart?r.plan:r
 return '<div class="allocations">'+s.people.map(([name,j,n],i)=>{
  const t=d.topics[j],p=r.past[j]
  const allocation=(week,topic,id)=>'<div><time>'+shortDate(week)+'</time> '+(id?esc(product(d,s,id).label)+' <small>AI '+countText(match(topic,id),topic)+'</small>':'배정 없음')+'</div>'
  const state=['두 주 모두 미반영','한 주만 충족','두 주 모두 충족'][two.stability.weeks[i]]
  return '<section><b>'+avatar(n)+esc(name)+' · '+esc(t.label)+'</b><strong>'+state+'</strong>'+allocation(d.previous.week,p,two.before.assigned[i])+allocation(d.week,t,two.now.assigned[i])+
   '<div class="refs">'+proof(d,t)+'</div></section>'
 }).join('')+'</div>'
}
export function weekPanel(d,s,r){
 const n=s.people.length
 const heading='<p class="week-dates">'+credit+' <span>'+d.previous.week+' → '+d.week+'</span></p>'
 const comparison=rows=>'<table class="stable-table"><caption>필수 취향을 채운 인원 · 총 '+n+'명</caption><thead><tr><th>주문표</th><th>'+shortDate(d.previous.week)+'</th><th>'+shortDate(d.week)+'</th><th>두 주 모두</th></tr></thead><tbody>'+
  rows.map(([label,x])=>'<tr><th scope="row">'+label+'</th><td>'+x.before.count+'명</td><td>'+x.now.count+'명</td><td>'+x.stability.both+'명</td></tr>').join('')+'</tbody></table>'
 const rows=[['현재',r]]
 const inspect='<div class="stability-tools"><button type="button" class="quiet" data-do="pair-card">결과 카드 공유</button></div>'
 const currentProof='<details class="pair-evidence"><summary>현재 주문표 · 누가 두 주 모두 받나요?</summary><p>각 주에 필수 취향을 배정받은 같은 사람을 세요. 받은 상품은 서로 달라도 돼요.</p>'+receipt(d,s,r,false)+'</details>'
 if(!r.plan)return heading+comparison(rows)+inspect+'<p>한 주 이상 연결된 상품이 없는 필수 질문이 있어요. 팀원의 취향을 다시 골라 주세요.</p>'+currentProof
 const plan=r.plan
 const list=plan.now.goods.map(p=>'<li>'+art(p.id)+'<span>'+esc(p.label)+' × '+plan.cart[p.id]+'<small>'+p.qty+p.unit+'씩 · '+(p.id==='bin'&&s.binExample?'예시':p.manual?'직접 입력':p.price?'참가격':'가격 미입력')+'</small></span><b>'+(p.price?money(p.price*plan.cart[p.id]):'가격 필요')+'</b></li>').join('')
 const title=r.status==='price'?'묶음 가격을 알려주세요':r.status==='over'?'예산보다 '+money(plan.total-s.budget)+' 더 필요해요':'가격을 아는 상품 중 최소 금액'
 const equal=d.items.every(p=>plan.cart[p.id]===s.cart[p.id])
 const btnText=equal?'현재 조합 정산하기':s.binExample&&plan.cart.bin?'예시 가격으로 조합 적용':'이 조합으로 변경'
 const cta=r.status==='ready'?btn('keepPair',btnText,'green full'):r.status==='over'?btn('budget','예산 변경','pale full'):''
 const unknown=plan.unknown.length>0
 const label=unknown?'후보¹':r.status==='over'?'예산 초과':'두 주 조합'
 const single=r.single
 const change=single&&single.before.count<n
 const names=change?s.people.filter((_,i)=>!single.before.assigned[i]).map(p=>esc(p[0])).join('· '):''
 if(change)rows.push(['한 묶음 교체',single])
 if(!equal)rows.push([label,plan])
 let why=''
 if(change){
  const i=single.before.assigned.findIndex(x=>!x)
  const j=s.people[i][1],t=d.topics[j],p=r.past[j]
  const old=single.now.assigned[i],alt=plan.before.assigned[i]
  why='<div class="pair-why"><b>'+esc(product(d,s,single.remove).label)+' → '+esc(product(d,s,single.add).label)+'</b> 교체만으로는 '+shortDate(d.previous.week)+'에 '+names+' 님의 필수가 빠져요.'
  if(names&&old&&!match(p,old)&&alt&&match(t,alt)){
   why+=' <a target="_blank" rel="noopener noreferrer" href="https://www.genrank.com/ko-kr/q/'+esc(t.slug)+'">'+esc(t.label)+' 원문 ↗</a>에서 '+esc(product(d,s,old).label)+' 대신 두 주 모두 언급된 <b>'+esc(product(d,s,alt).label)+'</b>를 고를 수 있어요.'
  }
  why+='</div>'
 }
 return heading+comparison(rows)+(unknown?'<small class="price-pending">¹ 가격 미확정 · 예산 확인 전인 후보예요.</small>':'')+inspect+why+
  '<h3>'+title+'</h3>'+(unknown?'<div id="pair-prices"></div>':'')+'<ul class="pack-list">'+list+'</ul>'+
  '<div class="compare-total">'+(unknown?'입력 전 소계':'합계')+' <b>'+money(plan.total)+'</b></div>'+
  (s.binExample&&plan.cart.bin?'<p class="reward">빈츠 4,200원은 체험용 예시이며 실제 조사 가격이 아니에요.</p>':'')+
  (r.status==='ready'?'<p class="pair-policy">'+(equal?'지금 주문표가 최소 금액이에요.':'필수 기준으로 주문표 전체를 바꿔요.')+' 이번 주 희망은 '+plan.now.wishes+'개 반영돼요.</p>':'')+
  cta+(unknown?'':'<div id="pair-prices"></div>')+
  currentProof+(equal?'':'<details class="pair-evidence"><summary>두 주에 누가 무엇을 받나요?</summary><p>두 주에 같은 묶음을 각각 한 번씩 나눠 본 결과예요. 각 주의 답변에 따라 같은 사람이 다른 상품을 받을 수 있어요.</p>'+receipt(d,s,r,true)+'</details>')+
  '<p class="pair-policy">두 주의 필수 질문에 언급된 상품만 연결합니다. 판매 규격과 가격은 두 주에 동일하게 적용해요. 언급은 구매 권유이나 품질 보증이 아니에요.</p>'
}

export const serviceNames={'anthropic/claude-haiku-5.5':'Claude','google/gemini-3.5-flash-lite':'Gemini','openai/gpt-6-luna':'ChatGPT','serpapi/google-ai-overview':'구글 AI 개요','serpapi/naver-ai-mode':'네이버 AI탭','serpapi/naver-ai-overview':'네이버 AI 브리핑'}
export function snackContrast(d,id,index=2){
 const questions=d.topics.filter(t=>t.group==='products-food-snacks'&&!t.pending&&(t.archive||d.week)===d.week)
 const a=questions.find(t=>t.slug==='food-snacks-best-office-snack')
 if(!a)return null
 const others=questions.filter(t=>t!==a&&t.models.some(m=>a.models.includes(m)))
 if(!others.length)return null
 if(index===0){
  const all=[a,...others]
  const common=a.models.filter(m=>all.every(t=>t.models.includes(m)))
  if(common.length){
   const ranked=all.map(t=>({t,count:common.filter(m=>t.hits[id]?.includes(t.models.indexOf(m))).length})).sort((x,y)=>y.count-x.count)
   const first=ranked[0].t,last=ranked.at(-1).t
   const rows=common.map(m=>({m,left:!!first.hits[id]?.includes(first.models.indexOf(m)),right:!!last.hits[id]?.includes(last.models.indexOf(m))}))
   return {a:first,b:last,others,rows,left:ranked[0].count,right:ranked.at(-1).count,ranked}
  }
 }
 const b=others[index-1]||others[0]
 const mentions=(t,m)=>(t.hits[id]||[]).includes(t.models.indexOf(m))
 const rows=a.models.filter(m=>b.models.includes(m)).map(m=>({m,left:mentions(a,m),right:mentions(b,m)}))
 return {a,b,others,rows,left:rows.filter(r=>r.left).length,right:rows.filter(r=>r.right).length}
}
export function welcome(d,s,id='',index=0){
 const result=snackContrast(d,id,index)
 if(!result)return previousGame(d,s)
 const {a,b,others,rows,left,right,ranked}=result
 const options=d.items.filter(p=>[d.topics.find(t=>t.slug==='food-snacks-best-office-snack'),...others].some(t=>match(t,p.id)))
 const pick=options.find(p=>p.id===id)
 const link=(t,label=t.label)=>'<a target="_blank" rel="noopener" href="https://www.genrank.com/ko-kr/q/'+esc(t.slug)+'" title="'+esc(t.q)+'">'+esc(label)+' ↗</a>'
 const shared=rows.filter(r=>r.left&&r.right)
 const reversal=ranked&&d.items.map(p=>{
  const count=t=>rows.filter(r=>t.hits[p.id]?.includes(t.models.indexOf(r.m))).length
  return {label:p.label,x:count(a),y:count(b)}
 }).find(p=>left>p.x&&right<p.y&&p.y>p.x)
 const takeaway=reversal?reversal.label+' 언급은 반대로 '+reversal.x+'곳 → '+reversal.y+'곳.':shared.length===1?'두 질문에 모두 나온 곳은 '+(serviceNames[shared[0].m]||shared[0].m)+'뿐이에요.':rows.filter(r=>r.left!==r.right).length+'곳의 언급 여부가 달라요.'
 const mark=yes=>yes?'<b>언급</b>':'<span>없음</span>'
 const game=(basketPuzzle(d,s,lab(d,s))&&coverage(d))?btn('oldGame','AI 제외 실험','taste-link'):''
 const body=pick?
 `<div class="bite-title">${art(id)}<div>${btn('taste',esc(pick.label)+' · 다시 고르기','taste-link')}
 <h1>${left===right?'두 질문 모두 '+left+'곳':left+'곳에서 '+right+'곳으로'} </h1></div></div>
 <div class="bite-tabs">${btn('switchQuestion:0:'+id,'최대 차이').replace('<button','<button aria-pressed="'+!!ranked+'"')}${others.map((t,i)=>btn('switchQuestion:'+(i+1)+':'+id,esc(t.label)).replace('<button','<button aria-pressed="'+(!ranked&&t===b)+'"')).join('')}</div>
 ${ranked?'<div class="bite-ranking">'+ranked.map(({t,count})=>link(t,t.label+' '+count)).join('')+'</div>':''}<div class="bite-matrix"><div><strong>AI 서비스</strong>${link(a)}${link(b)}</div>
 ${rows.map(r=>'<div class="'+(r.left!==r.right?'different':'')+'"><strong>'+esc(serviceNames[r.m]||r.m)+'</strong>'+mark(r.left)+mark(r.right)+'</div>').join('')}</div>
 <p><strong>${esc(takeaway)}</strong> 미언급은 비선호가 아니에요.</p>
 <details><summary>${esc(d.week)} · 질문 원문과 이전 측정 비교</summary>${original(a,d.week)}${original(b,d.week)}${snackWeek(d,id)}</details>
 <div class="bite-nav">${btn('shareTaste:'+id+':'+index,'결과 공유','taste-link')}${btn('item:'+id,esc(pick.label)+' · 가격과 담기','bite-primary')}</div>`:
 `<div class="bite-title">${picnic(s.people[0][2],null)}<div><small>금요일 · 다음 주 간식을 주문하는 총무님</small><h1>내가 고른 과자,<br>AI도 골랐을까?</h1></div></div>
 <p>과자를 고르면 질문별 차이가 보여요.</p>
 <div class="bite-grid">${options.map(p=>btn('chooseSnack:'+p.id,art(p.id)+esc(p.label))).join('')}</div>`
 return '<section class="friday bite"><div class="bite-paper">'+body+'<div class="bite-nav">'+game+btn('openCart','팀 주문표 열기 →','taste-link')+'</div><small>'+credit+' · '+esc(d.week)+' 측정</small></div></section>'
}

export function snackWeek(d,id){
 const old=d.previous
 if(!old||old.week>=d.week)return '지난 측정 자료가 없어요.'
 const lines=[]
 for(const t of d.topics.filter(t=>t.group==='products-food-snacks'&&!t.pending&&!t.archive)){
  const prev=old.topics.find(p=>p.slug===t.slug&&p.q===t.q&&!p.archive&&!p.pending)
  if(!prev)continue
  const common=t.models.filter(m=>prev.models.includes(m))
  if(!common.length)continue
  const count=q=>common.filter(m=>q.hits[id]?.includes(q.models.indexOf(m))).length
  const diff=count(t)-count(prev)
  lines.push({diff,html:'<div>'+original(t,d.week)+' · 공통 '+common.length+'곳 중 '+esc(old.week)+' '+count(prev)+'곳 → '+count(t)+'곳</div>'})
 }
 return lines.sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff)).map(x=>x.html).join('')||'같은 질문의 비교 자료가 없어요.'
}

function probePanel(d,s,report,link){
 const x=report.focus
 if(!x)return ''
 const worst=report.cases[0],lost=worst.lost
 const label=id=>esc(product(d,s,id).label)
 const model=m=>esc(serviceNames[m]||m)
 const row=(p)=>'<div class="proof-row">'+link(x.t)+' · '+label(p.id)+'<br>'+ (x.old?report.week+' <b>'+p.then.length+'곳</b> → ':'')+d.week+' <b>'+p.now.length+'곳</b></div>'
 const team=(after=false)=>report.common.length?'두 주 전원 언급 '+(after?report.changed.length:report.both.length)+'/'+report.common.length+'회':''
 const note=team()||(report.known?'두 주 내내 2곳 이상 언급 · '+report.robust+'/'+report.known+'명':'지난주 비교 자료 없음')
 return '<section class="probe" aria-live="polite">'+
 '<div class="probe-now"><p>'+(lost.length?model(worst.model)+' 제외 → '+esc(x.name)+(lost.length>1?' 외 '+(lost.length-1)+'명':'')+' 빈 접시':x.now.length?'추가로 비는 접시는 없어요':'처음부터 언급이 없어요')+'</p>'+
 row(x)+'<small>'+report.cases.length+'곳을 한 곳씩 제외 · '+note+'</small>'+
 (x.alt?btn('tryAlt',label(x.alt.id)+'로 바꿔 보면?','meal-main'):btn('discover','주문표 확인','meal-main'))+'</div>'+
 (x.alt?'<div class="probe-alt"><p>'+label(x.alt.id)+(x.old?' · 두 주 모두 한 곳을 빼도 남아요':' · 이번 주 한 곳을 빼도 남아요')+'</p>'+row(x.alt)+(team(true)?'<strong class="team-change">한 곳씩 제외해도 두 주 모두 전원 언급<br>'+report.both.length+' → '+report.changed.length+' / '+report.common.length+'회</strong>':'')+
 '<small>'+esc(x.name)+' · '+label(x.id)+' → '+label(x.alt.id)+(product(d,s,x.alt.id).price?'':' · 가격 입력 필요')+'</small>'+
 btn('applyAlt',label(x.alt.id)+' 적용하고 주문 확인','meal-main')+'</div>':'')+
 '<details><summary>AI별 결과와 질문 원문</summary><p>원래 선택 · '+esc(d.week)+'에 사라진 사람</p>'+report.cases.map(c=>'<div>'+model(c.model)+' 제외 · '+(c.lost.map(r=>esc(r.name)).join(', ')||'추가 누락 없음')+'</div>').join('')+
 (report.common.length?'<p>두 주 모두 전원 언급 · '+report.week+' / '+d.week+'</p>'+report.common.map(m=>'<div>'+model(m)+' 제외 · '+(report.both.includes(m)?'성공':'미충족')+(x.alt?' → '+label(x.alt.id)+' '+(report.changed.includes(m)?'성공':'미충족'):'')+'</div>').join(''):'<p>두 주 공통 자료가 없어 전체 비교를 생략했어요.</p>')+
 report.rows.map(r=>'<div>'+esc(r.name)+' · '+label(r.id)+' '+original(r.t,d.week)+' '+r.now.length+'곳'+(r.old?'<br>'+original(r.old,report.week)+' '+r.then.length+'곳':' · 지난주 비교 불가')+'</div>').join('')+'</details>'+
 (x.alt?btn('discover','그대로 주문표 보기','keep'):'')+'</section>'
}
function tableSeats(d,s,choices,r,shift,report){
 const label=id=>d.items.find(p=>p.id===id)?.label||'고르기'
 return s.people.map(([name,,animal],i)=>{
  const hit=!!(r.first&(1<<i)),id=choices[i]
  const alt=report.focus?.i===i&&report.focus.alt?.id
  const shown=!!id
  const figure='<span class="figure" aria-hidden="true"><span class="toy pet'+animal+'"></span><span class="china"></span>'+(shown?'<span class="treat">'+art(id)+'</span>':'')+(alt?'<span class="treat alt-treat">'+art(alt)+'</span>':'')+'</span>'
  return btn('seat:'+i,figure+'<span class="tag"><b>'+esc(name)+'</b> · '+'<span class="seat-topic">'+esc(d.topics[s.people[i][1]].label.replace('운동할 때 마실 음료','운동 음료').replace('에너지·스포츠 음료','스포츠 음료'))+'</span><span class="seat-product">'+esc(id?label(id):'미선택')+'</span>'+(alt?'<span class="alt-label">'+esc(label(alt))+'</span>':'')+'</span>','place '+(!report.rows.find(x=>x.i===i)?.now.length?'unseen ':'')+(report.cases[0]?.lost.some(x=>x.i===i)?'risk ':'')+(alt?'replaceable ':'')+(shift?.lost.some(x=>x.i===i)?'drops ':'')+(!shown?'missed-plate':!hit?'not-first':''),name+' 취향 설정')
 }).join('')
}
export function trialBasket(d,s,demo=false){
 const next={...s,cart:{},picksBySeat:s.people.map(([,j])=>candidates(d,j)[0]?.id||null),tableDemo:true}
 if(demo&&candidates(d,s.people[0]?.[1]).some(p=>p.id==='pie'))next.picksBySeat[0]='pie'
 return fillSnacks(d,next)
}
export function onePage(d,s,undo=false,phase='order'){
 const ids=s.picksBySeat||s.people.map(()=>null)
 const r=questionCover(d,ids,true)
 const wishes=s.people.flatMap(([name,,,extra=[]])=>extra.map(j=>({name,t:d.topics[j],p:candidates(d,j)[0]})))
 const foundWishes=wishes.filter(w=>w.p).length
 const initialWishes=wishes.filter(w=>w.p&&match(r.base||{hits:{}},w.p.id)).length
 if(!r.base||!r.options.length)return welcome(d,s)
 const items=snackDemand(d,s), selected=ids.filter(Boolean).length
 const missing=items.filter(p=>!p.price),total=items.reduce((v,p)=>v+p.price*p.packs,0)
 const link=t=>'<a target="_blank" rel="noopener" href="https://www.genrank.com/ko-kr/q/'+esc(t.slug)+'">'+esc(t.label)+' ↗</a>'
 const unresolved=ids.length-selected
 const report=plateTest(d,s),shift=questionShift(d,s)
 const focus=shift&&(shift.lost[0]||shift.rows.find(x=>x.from!==x.to))
 const experiment=shift?'<div class="switch-test" aria-live="polite">'+
 '<p class="before-swap">'+(shift.lost.length?'상품은 그대로, 질문만 바꿔 봐요':'질문만 바꾸면 몇 곳이 언급할까요?')+'</p>'+
 '<p class="after-swap">'+(shift.lost.length?esc(focus.name)+'의 '+esc(product(d,s,focus.id).label)+(shift.lost.length>1?' 외 '+(shift.lost.length-1)+'명':'')+' 언급이 사라졌어요':'빠진 사람 없이 언급 수만 변했어요')+'</p>'+
 '<div class="metric-links">'+link(shift.a)+' → '+link(shift.b)+' · '+esc(d.week)+'</div>'+
 '<div class="counts">'+esc(product(d,s,focus.id).label)+' · 공통 AI '+shift.n+'곳 중 '+focus.from+'곳<span class="after-swap"> → '+focus.to+'곳</span></div>'+
 btn('swapQuestion',esc(shift.b.label)+' 질문으로 바꾸기','meal-main before-swap')+
 btn('probe','원래 질문에서 AI 한 곳 빼기','meal-main after-swap')+
 btn('restoreQuestion','다시 비교','after-swap retry')+'</div>':''
 const firstMiss=ids.find((id,i)=>id&&!(r.first&(1<<i)))
 const snack=firstMiss?product(d,s,firstMiss).label:''
 const first=ids.flatMap((id,i)=>id&&!(r.first&(1<<i))?[esc(s.people[i][0])]:[])
 const recovered=ids.flatMap((id,i)=>id&&!(r.first&(1<<i))&&(r.all&(1<<i))?[i]:[])
 const who=recovered[0]
 const status=unresolved?'상품 미선택 '+unresolved+'명':!selected?'캐릭터를 눌러 취향을 골라요':recovered.length?
  esc(s.people[who][0])+'의 '+esc(product(d,s,ids[who]).label)+(recovered.length>1?' 외 '+(recovered.length-1)+'명':'')+' 발견!':
  r.before===selected?'첫 질문에 '+selected+'명 모두 등장':'AI 미언급 '+(selected-r.after)+'명'
 const refs=[...new Set([r.base,...r.path])]
 const change=weeklyMention(d,r.base,ids)
 const row=p=>{
  const input=(kind,label,n,max)=>'<input aria-label="'+esc(p.label+' '+label)+'" data-field="'+kind+'" data-product="'+p.id+'" type="text" inputmode="numeric" value="'+(n||'')+'" maxlength="'+max+'" placeholder="'+label+'">'
  return '<div class="order-line">'+btn('item:'+p.id,art(p.id)+'<span>'+esc(p.label)+'</span>','order-name')+
  '<label>'+input('pack','수량',p.qty,4)+esc(p.unit)+'</label><label>'+input('price','가격',p.price,6)+'원</label>'+
  '<div>'+btn('less:'+p.id,'−','',p.label+' 한 묶음 빼기').replace('<button','<button '+(p.packs<=p.need?'disabled':''))+'<b>'+p.packs+'</b>'+btn('plus:'+p.id,'+','',p.label+' 한 묶음 추가')+'</div></div>'
 }
 return `<section class="friday supper direct${shift?' has-comparison':''}" data-phase="${phase}"><div class="meal">
 <div class="story-title">
 <small>${s.tableDemo?'예시 · ':''}금요일 · 다음 주 간식을 주문하는 총무에게</small>
 <h1 tabindex="-1"><span class="opening">AI를 하나씩 빼면<br>누가 먼저 빈손이 될까?</span><span class="round-title" aria-live="polite"></span><span class="reveal-title">같은 간식, 다른 질문</span><span class="testing">AI 한 곳이 빠져도<br>간식이 남을까요?</span></h1></div>
 <div class="direct-title"><div><h1 tabindex="-1">간식 주문표${s.tableDemo?'<small>예시</small>':''}</h1><span>내 팀에 저장하고 다음 주에 다시 비교하세요</span></div>${btn('new',icon('plus')+'팀원','mini').replace('<button','<button '+(s.people.length===8?'hidden':''))}</div>
 <div class="roundtable" data-size="${ids.length}"><span class="oak" aria-hidden="true"></span>${tableSeats(d,s,ids,r,shift,report)}</div>
 <div class="story-actions">
 <div class="game-panel"></div><div class="start-choices">
 <div class="first-source">${shift?link(shift.a)+' · '+esc(product(d,s,focus.id).label)+' '+focus.from+'/'+shift.n+'곳 · '+esc(d.week):link(r.base)+' · '+esc(d.week)}</div>
 <div class="seat-count"><p>캐릭터로 취향 설정</p>${ids.length<8?btn('new','＋ 팀원 '+ids.length+'/8','add-seat','팀원 추가'):'<span>8/8명</span>'}</div>
 ${btn(selected?'play':'seat:0',selected?'빈 접시 예측하기':'첫 취향 고르기','meal-main')}
 ${selected?btn('uncover','질문 비교 실험','side-game'):''}
 </div>
 ${probePanel(d,s,report,link)}
 <div class="first-pass">
 ${experiment||`
 <p>${first.length===1?first[0]+'의 '+esc(snack)+((snack.charCodeAt(snack.length-1)-44032)%28?'이':'가')+' 빠졌어요':first.length?first.length+'명의 간식이 빠졌어요':unresolved?'상품 미선택 '+unresolved+'명':'선택한 간식을 모두 찾았어요!'}</p>
 <div>${link(r.base)} · ${r.before}/${ids.length}명${wishes.length?' · 희망 '+initialWishes+'/'+wishes.length:''}</div>
 ${btn(report.focus?'probe':'discover',report.focus?'AI 한 곳씩 빼기':'주문표 확인','meal-main')}`}
 </div>
 ${btn('skipStory','주문·정산 바로가기','skip-story')}
 <small>${credit} · ${esc(d.week)}</small>
 </div>
 <div class="discovery">
 <details class="live-proof"><summary><strong aria-live="polite" title="${status}"><span class="order-status">${status}</span><span class="story-outcome">${!unresolved&&recovered.length&&r.after===selected?(r.path.length===2&&r.path.includes(r.base)?'질문 하나 더, ':'')+selected+'명 모두 찾았어요!':status}</span></strong><span>분석 근거</span></summary>
 ${shift?'<p>질문만 바꾼 결과 · '+esc(d.week)+' · 공통 AI '+shift.n+'곳</p>'+link(shift.a)+' → '+link(shift.b)+shift.rows.map(x=>'<div>'+esc(x.name)+' · '+esc(product(d,s,x.id).label)+' '+x.from+' → '+x.to+'곳</div>').join(''):''}
 <p>필수 취향별 AI 답변 · ${esc(d.week)}</p>
 ${s.people.map(([name,j],i)=>'<div>'+esc(name)+' · '+link(d.topics[j])+' '+(ids[i]?esc(product(d,s,ids[i]).label)+(match(d.topics[j],ids[i])?' '+match(d.topics[j],ids[i])+'/'+d.topics[j].models.length+'곳':' (직접 선택)'):'미선택')+'</div>').join('')}
 ${wishes.length?'<p class="wish-list">희망 · 자동 구매 제외</p>'+wishes.map(({name,t,p})=>'<div>'+esc(name)+' · '+link(t)+' '+(t.archive?'이전 자료 '+esc(t.archive):p?btn('item:'+p.id,esc(p.label)+' '+match(t,p.id)+'/'+t.models.length+'곳 ↗'):'미언급')+'</div>').join(''):''}
 <p>최소 ${r.path.length}개 질문 · ${r.before}명 → ${r.after}명</p>
 <p>${link(r.base)} · ${first.length?first.join(', ')+' 미언급':'선택 '+selected+'명'}</p>
 ${r.path.map(t=>'<div>'+original(t,d.week)+'<br>'+[...new Set(ids)].filter(id=>id&&match(t,id)).map(id=>esc(product(d,s,id).label)+' '+match(t,id)+'/'+t.models.length+'곳').join(' · ')+'</div>').join('')}
 <p>같은 주 간식 질문 ${r.topics.length}개 중 가장 많은 선택을 포함하는 최소 조합이에요. AI 한 곳 이상이 언급하면 포함해요.</p>
 ${btn('taste','과자 비교','pale')}${btn('lab','AI 제외 실험','pale')}${btn('fortnight','최근 조합','pale')}${btn('week','주간 변화','pale')}${btn('coverage','전체 분석','pale')}${btn('card','두 주 결과 카드','pale')}${selected===ids.length?btn('restartStory','다시 체험','pale')+btn('mealCard','간식 영수증','pale'):''}</details>
  <div class="question-pair">${refs.slice(0,2).map(link).join(' → ')}${refs.length>2?' 외 '+(refs.length-2):''}</div>
 ${wishes.length?'<button class="wish-count" data-do="showWishes">희망 발견 '+initialWishes+' → '+foundWishes+'/'+wishes.length+'건 · 보기</button>':''}
 ${change?'<div class="week-delta">'+link(r.base)+' · '+esc(change.replace(r.base.label+' · ',''))+'</div>':''}
 <small class="direct-source">${credit} · ${esc(d.week)}</small></div>
 <div class="order">
 <div class="order-head">${btn('budget','예산 '+money(s.budget)+' '+icon('pen'))}${btn('catalog','+ 상품')}</div>
 <div class="order-labels"><span>상품</span><span>포장 수량</span><span>묶음 가격</span><span>구매 수량</span></div>
 <div class="order-lines">${items.map(row).join('')||'<p>취향이나 상품을 골라 주세요.</p>'}</div>
 <div class="order-tools">${undo?btn('undo','되돌리기'):''}${btn('openCart','상세 설정')}${btn('library','내 팀')}${btn('share','링크 공유')}</div>
 </div>
 <div class="order-foot"><div><small>${missing.length?'부분합 · 가격 제외 '+missing.length+'개':total>s.budget?'예산 '+money(total-s.budget)+' 초과':'총액'}</small><strong>${money(total)}</strong></div>${btn('checkout',missing.length?'가격 입력':'정산 및 공유','meal-main')}</div>
 </div></section>`
}

export function weeklyMention(d,t,ids){
 const previous=d.previous
 if(!previous||previous.week>=d.week)return ''
 const old=previous.topics.find(p=>!p.archive&&!p.pending&&p.slug===t.slug&&p.q===t.q)
 if(!old?.models?.length)return ''
 const common=t.models.filter(m=>old.models.includes(m))
 const changes=[]
 for(const id of new Set(ids.filter(Boolean))){
  const count=q=>common.filter(m=>q.hits[id]?.includes(q.models.indexOf(m))).length
  const a=count(old),b=count(t)
  if(a!==b)changes.push({a,b,label:d.items.find(p=>p.id===id)?.label})
 }
 changes.sort((x,y)=>Number(!y.a||!y.b)-Number(!x.a||!x.b))
 const c=changes[0]
 if(!c)return ''
 if(!c.a&&Date.parse(d.week)-Date.parse(previous.week)===604800000)return t.label+' · 지난주 없던 '+c.label+' 등장'
 const dates=previous.week.slice(5).replace('-','.')+'→'+d.week.slice(5).replace('-','.')
 return dates+' · '+t.label+' · '+c.label+' '+c.a+'→'+c.b+'곳'
}
