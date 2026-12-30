import {analyze,split,products,solutions,missingPrices} from './engine.js'
import {icon,art,crumb,avatar} from './art.js'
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
 const note=goods.some(p=>!p.manual)?'\n참고가 · 한국소비자원 참가격 '+d.priceDate+' 조사':''
 const text=s.title+' · 정산 내역\n\n'+shares+'\n\n예상 합계 '+money(total)+' (배송비 제외)'+
  note+'\n\n상품별 금액\n'+items.join('\n')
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
 return `<footer><div>출처: GenRank.com · 질문별 측정 주차 표기</div><div>가격 출처: 한국소비자원 참가격 · ${d.priceDate} 조사 · 판매가격 단순 평균</div><a href="/guide">상품별 근거 보기 →</a></footer>`
}
function card(p,n){
 return `<article class="item">${btn('item:'+p.id,art(p.id)+'<b>'+p.label+'</b><span>'+(p.manual?'직접 ':'')+p.qty+p.unit+' · '+money(p.price)+(p.manual?' *':'')+'</span>','detail',p.name+' 상품 정보')}<div class="counter">${btn('sub:'+p.id,icon('minus'),'',p.label+' 한 묶음 빼기')}<b>${n}</b>${btn('add:'+p.id,icon('plus'),'',p.label+' 한 묶음 추가')}</div></article>`
}
export function view(d,s,undo=false){
 const a=analyze(d,s),missing=s.people.filter((_,k)=>!a.assigned[k]),ok=!missing.length&&s.budget>=a.total
 const names=missing.map(p=>esc(p[0]))
 const who=names.join('·')
 const best=solutions(d,s)[0],over=a.total>s.budget
 const faces=ok||over?crumb(ok):'<span class="pets-summary">'+missing.slice(0,3).map(p=>avatar(p[2])).join('')+'</span>'
 const title=over?'예산을 <em>'+money(a.total-s.budget)+'</em> 넘었어요':ok?'<em>'+a.count+'명 모두</em>의 필수를 챙겼어요':'<em>'+who+'</em>'+(names.length>1?'':' 님')+'의 필수가 빠졌어요'
 const single=best&&best.remove.length===1&&best.add.length===1&&best.changes===2
 const how=single?product(d,s,best.remove[0][0]).label+' → '+product(d,s,best.add[0][0]).label:best?[
  best.remove.length?best.remove.reduce((n,[,v])=>n+v,0)+'묶음 빼기':'',
  best.add.length?best.add.reduce((n,[,v])=>n+v,0)+'묶음 추가':''
 ].filter(Boolean).join(' · '):''
 const unpriced=missingPrices(d,s)
 const pending=Object.entries(s.pending||{})
 const priceNames=[...new Set(unpriced.flatMap(r=>r.items.map(p=>p.label)))].join('·')
 const desc=ok?(a.wishes?'희망도 '+a.wishes+'개 더 담았어요.':'지금 바로 나누고 정산할 수 있어요.'):best?how+'  ·  '+a.count+'명 → '+best.count+'명  ·  '+money(a.total)+' → '+money(best.total):priceNames?priceNames+' 가격과 수량을 입력하면 비교할 수 있어요.':'예산 안에 맞는 조합을 찾지 못했어요.'
 return `<section class="intro"><div><h1>${btn('title','<span>'+esc(s.title)+'</span>'+icon('pen'),'rename','바구니 이름 수정')}</h1><p>한 사람당 필수 하나, 여유가 있으면 희망까지 담아 보세요.</p></div>${btn('budget','<span>예산</span><b>'+money(s.budget)+'</b>'+icon('pen'),'budget','예산 변경')}</section>
 <section id="result" class="result ${ok&&a.wishes?'celebrate':''}" aria-live="polite">${faces}<div><h2>${title}</h2><p>${desc}</p></div>${ok&&best?btn('solve','희망 '+(best.wishes-a.wishes)+'개 더 담기','extra-cta'):''}${btn(ok?'split':best?'solve':'gaps',(ok?'정산하기':best?'추천 조합':priceNames?'가격 입력':'이유 보기')+icon('arrow'),'primary')}</section>
 <div class="layout"><section class="panel cart"><div class="head"><h2>${icon('cart')}담은 간식 <small>${a.goods.length}</small></h2>${btn('catalog',icon('plus')+'간식','pale')}</div>
 ${pending.length?'<div class="note">가격 입력 전까지 합계에서 제외돼요.'+pending.map(([id,n])=>btn('price:'+id,product(d,s,id).label+' '+n+'묶음 가격 입력','pale')+btn('dismiss:'+id,'×','round',product(d,s,id).label+' 입력 대기 취소')).join('')+'</div>':''}
 <div class="shelf">${a.goods.length?a.goods.map(p=>card(p,s.cart[p.id])).join(''):btn('catalog',icon('plus')+'첫 상품을 담아 보세요','empty')}</div>
 <div class="total"><div>합계 <strong>${money(a.total)}</strong>${a.total?btn("prices","가격 수정","price-edit"):""}</div><span class="${over?'bad':''}">${money(Math.abs(s.budget-a.total))} ${over?'초과':'남음'}</span></div></section>
 <section class="panel members"><div class="head"><h2>${icon('people')}필수 반영 <small>${a.count}/${s.people.length}</small></h2>${s.people.length<8?btn('new',icon('plus')+'팀원','pale'):''}</div>
 <div class="source-line">출처: GenRank.com <span>API · 질문별 AI 답변</span></div><div class="rows">${s.people.map(([name,t,n],k)=>`<div class="member-row"><button type="button" class="member" data-do="person:${k}" aria-label="${esc(name)} 이름과 취향 수정"><span class="edit">${avatar(n)}<span><b>${esc(name)} ${icon('pen')}</b><small>${d.topics[t].label}${d.topics[t].pending?'':'<time>'+(d.topics[t].archive||d.week)+'</time>'}</small>${s.people[k][3]?.length?'<small class="wish-score">희망 '+a.slots.filter(x=>x.person===k&&!x.must&&x.id).length+'/'+s.people[k][3].length+'</small>':''}</span></span><span class="status ${a.assigned[k]?'':'bad'}">${a.assigned[k]?icon('check')+product(d,s,a.assigned[k]).label:'미반영'}</span></button>${d.topics[t].slug?'<a class="evidence" title="GenRank 원문 · '+(d.topics[t].archive||d.week)+'" aria-label="'+esc(name)+' GenRank 원문" href="https://www.genrank.com/ko-kr/q/'+d.topics[t].slug+'" target="_blank" rel="noopener">'+icon('link')+'</a>':''}</div>`).join('')}</div></section></div>
 <div class="under">${btn('basis',icon('info')+'반영 기준','quiet')}${btn('week',d.previous?'주간 변화 보기':'질문별 근거','quiet')}${undo?btn('undo',icon('reset')+'되돌리기','quiet'):''}${!ok&&a.total?btn('split','현재 바구니 정산','quiet'):''}</div>`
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
