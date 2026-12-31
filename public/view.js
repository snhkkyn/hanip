import {analyze,split,products,solutions,missingPrices,fortnight,match} from './engine.js'
import {icon,art,crumb,avatar,picnic} from './art.js'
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
 return `<header><nav><a class="brand" href="/">${crumb()}한입만</a>${home?btn('help',icon('info'),'round','사용 방법과 초기화')+btn('library','내 팀','library')+btn('share',icon('share')+'공유','share'):'<a href="/">간식 바구니로 돌아가기</a>'}</nav></header>`
}
export function foot(d){
 return `<footer><div>${credit} · 질문별 측정 주차 표기</div><div>가격 출처: 한국소비자원 참가격 · ${d.priceDate} 조사 · 판매가격 단순 평균</div><a href="/guide">상품별 근거 보기 →</a></footer>`
}
function card(p,n,example){
 return `<article class="item">${btn('item:'+p.id,art(p.id)+'<b>'+p.label+'</b><span>'+(example?'예시 ':p.manual?'직접 ':'')+p.qty+p.unit+' · '+money(p.price)+(p.manual?' *':'')+'</span>','detail',p.name+' 상품 정보')}<div class="counter">${btn('sub:'+p.id,icon('minus'),'',p.label+' 한 묶음 빼기')}<b>${n}</b>${btn('add:'+p.id,icon('plus'),'',p.label+' 한 묶음 추가')}</div></article>`
}
export function view(d,s,undo=false){
 const a=analyze(d,s),missing=s.people.filter((_,k)=>!a.assigned[k]),ok=!missing.length&&s.budget>=a.total
 const names=missing.map(p=>esc(p[0]))
 const who=names.join('·')
 const best=solutions(d,s)[0],over=a.total>s.budget

 const title=over?'예산을 <em>'+money(a.total-s.budget)+'</em> 넘었어요':ok?'<em>'+a.count+'명 모두</em>의 취향을 담았어요':'<em>'+who+'</em>'+(names.length>1?'':' 님')+'의 필수 간식이 빠졌어요'
 const single=best&&best.remove.length===1&&best.add.length===1&&best.changes===2
 const how=single?product(d,s,best.remove[0][0]).label+' → '+product(d,s,best.add[0][0]).label:best?[
  best.remove.length?best.remove.reduce((n,[,v])=>n+v,0)+'묶음 빼기':'',
  best.add.length?best.add.reduce((n,[,v])=>n+v,0)+'묶음 추가':''
 ].filter(Boolean).join(' · '):''
 const unpriced=missingPrices(d,s)
 const pending=Object.entries(s.pending||{})
 const priceNames=[...new Set(unpriced.flatMap(r=>r.items.map(p=>p.label)))].join('·')
 const desc=ok?(a.wishes?'희망도 '+a.wishes+'개 더 담았어요.':'지금 바로 나누고 정산할 수 있어요.'):best?how+'  ·  '+a.count+'명 → '+best.count+'명  ·  '+money(a.total)+' → '+money(best.total):priceNames?priceNames+' 가격과 수량을 입력하면 비교할 수 있어요.':'예산 안에 맞는 조합을 찾지 못했어요.'
 return `<section class="intro"><div><h1>${btn('title','<span>'+esc(s.title)+'</span>'+icon('pen'),'rename','바구니 이름 수정')}</h1><p>팀 간식 주문 전, 놓친 취향을 확인하세요.</p></div>${btn('budget','<span>예산</span><b>'+money(s.budget)+'</b>'+icon('pen'),'budget','예산 변경')}</section>
<div class="picnic-home"><div class="team-summary"> <section class="panel members"><div class="head"><h2>${icon('people')}우리 팀 <small>${a.count}/${s.people.length}</small></h2>${s.people.length<8?btn('new',icon('plus')+'팀원 추가','pale'):''}</div><div class="gang">${s.people.map(([name,j,n],k)=>btn("person:"+k,picnic(n,a.assigned[k])+"<b>"+esc(name)+"</b><small>"+(a.assigned[k]?icon("check")+"<span>"+esc(product(d,s,a.assigned[k]).label)+"</span>":"미반영")+"</small>",a.assigned[k]?"fed":"hungry",esc(name)+" 취향 편집")).join("")}</div> <section id="result" class="result ${ok&&a.wishes?'celebrate':''}" aria-live="polite"><div><h2>${title}</h2>${ok||!best?'<p>'+desc+'</p>':''}</div>${ok&&best?btn('solve','희망 '+(best.wishes-a.wishes)+'개 더 담기','extra-cta'):''}${btn(ok?'split':best?'solve':'gaps',(ok?'정산하기':best?'바구니 고치기':priceNames?'가격 입력':'이유 보기')+icon('arrow'),'primary')}</section><div class="trace">${credit} <span>${d.week}</span></div>${fortnight(d,s).past?btn('lab','바구니 흔들기','quick-lab'):''}<details class="team-proof"><summary>취향과 질문 원문</summary><div class="rows">${s.people.map(([name,t,n],k)=>`<div class="member-row"><button type="button" class="member" data-do="person:${k}" aria-label="${esc(name)} 이름과 취향 수정"><span class="edit">${picnic(n,a.assigned[k])}<span><b>${esc(name)} ${icon('pen')}</b><small>${d.topics[t].label}${d.topics[t].pending?'':'<time>'+(d.topics[t].archive||d.week)+'</time>'}</small>${s.people[k][3]?.length?'<small class="wish-score">희망 '+a.slots.filter(x=>x.person===k&&!x.must&&x.id).length+'/'+s.people[k][3].length+'</small>':''}</span></span><span class="status ${a.assigned[k]?'':'bad'}">${a.assigned[k]?icon('check')+product(d,s,a.assigned[k]).label:'미반영'}</span></button>${questionLink(d.topics[t],d.week,name)}</div>`).join('')}</div></details></section></div>
<section class="panel cart"><div class="head"><h2>${icon('cart')}담은 간식 <small>${a.goods.length}</small></h2>${btn('catalog',icon('plus')+'간식','pale')}</div>
 ${pending.length?'<div class="note">가격 입력 전까지 합계에서 제외돼요.'+pending.map(([id,n])=>btn('price:'+id,product(d,s,id).label+' '+n+'묶음 가격 입력','pale')+btn('dismiss:'+id,'×','round',product(d,s,id).label+' 입력 대기 취소')).join('')+'</div>':''}
 <div class="shelf">${a.goods.length?a.goods.map(p=>card(p,s.cart[p.id],s.binExample&&p.id==='bin')).join(''):btn('catalog',icon('plus')+'첫 상품을 담아 보세요','empty')}</div>
 <div class="total"><div>합계 <strong>${money(a.total)}</strong>${a.total?btn("prices","가격 수정","price-edit"):""}</div><span class="${over?'bad':''}">${money(Math.abs(s.budget-a.total))} ${over?'초과':'남음'}</span></div></section>
</div>${weekLead(d,s)}

 <button type="button" class="menu-more" data-do="more">저장 · 정산 · 더보기</button><div class="under">${btn('basis',icon('info')+'반영 기준','quiet')}${btn('bookmark','다음 주문을 위해 저장','quiet')}${undo?btn('undo',icon('reset')+'되돌리기','quiet'):''}${!ok&&a.total?btn('split','현재 바구니 정산','quiet'):''}</div>`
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
   detail='같은 바구니로 두 번 모두 필수 취향을 챙겼어요.'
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
 const buttons=action?'<div class="tools-main">'+btn('lab','바구니 흔들기','lab-open')+btn('fortnight',action,'week-button')+btn('card','결과 카드','week-button')+'</div>':''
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
 const comparison=rows=>'<table class="stable-table"><caption>필수 취향을 채운 인원 · 총 '+n+'명</caption><thead><tr><th>바구니</th><th>'+shortDate(d.previous.week)+'</th><th>'+shortDate(d.week)+'</th><th>두 주 모두</th></tr></thead><tbody>'+
  rows.map(([label,x])=>'<tr><th scope="row">'+label+'</th><td>'+x.before.count+'명</td><td>'+x.now.count+'명</td><td>'+x.stability.both+'명</td></tr>').join('')+'</tbody></table>'
 const rows=[['현재',r]]
 const inspect='<div class="stability-tools"><button type="button" class="quiet" data-do="pair-card">결과 카드 공유</button></div>'
 const currentProof='<details class="pair-evidence"><summary>현재 바구니 · 누가 두 주 모두 받나요?</summary><p>각 주에 필수 취향을 배정받은 같은 사람을 세요. 받은 상품은 서로 달라도 돼요.</p>'+receipt(d,s,r,false)+'</details>'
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
  (r.status==='ready'?'<p class="pair-policy">'+(equal?'지금 바구니가 최소 금액이에요.':'필수 기준으로 바구니 전체를 바꿔요.')+' 이번 주 희망은 '+plan.now.wishes+'개 반영돼요.</p>':'')+
  cta+(unknown?'':'<div id="pair-prices"></div>')+
  currentProof+(equal?'':'<details class="pair-evidence"><summary>두 주에 누가 무엇을 받나요?</summary><p>두 주에 같은 묶음을 각각 한 번씩 나눠 본 결과예요. 각 주의 답변에 따라 같은 사람이 다른 상품을 받을 수 있어요.</p>'+receipt(d,s,r,true)+'</details>')+
  '<p class="pair-policy">두 주의 필수 질문에 언급된 상품만 연결합니다. 판매 규격과 가격은 두 주에 동일하게 적용해요. 언급은 구매 권유이나 품질 보증이 아니에요.</p>'
}
