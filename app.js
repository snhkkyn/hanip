import {serviceNames} from './view.js?v=26add4936202'
import {firstCounts,survival,plateTest,candidates,questionCover,fillSnacks,snackDemand} from './engine.js?v=26add4936202'
import {onePage,trialBasket} from './view.js?v=26add4936202'
import {snackWeek,welcome,previousGame,snackContrast} from './view.js?v=26add4936202'
import {initial,valid,analyze,products,solutions,missingPrices,migrate,setPrice,restorePrices,match,weekly,minimum,picks,fortnight,lab,coverage,basketPuzzle,savedComparison} from './engine.js?v=26add4936202'
import {cardFacts,cardSVG,cardPNG,illustratedCard} from './card.js?v=26add4936202'
import {icon,art,avatar,picnic,animals} from './art.js?v=26add4936202'
import {view,esc,money,settlement,original,proof,btn,product,categories,selectPreference,preferenceRows,appRoot,pageHref,credit,weekPanel} from './view.js?v=26add4936202'
const $=q=>document.querySelector(q),main=$('main'),dialog=$('dialog')
const d=JSON.parse($('#dataset').textContent)
let direct=true,phase='choose',game=null
let s=initial(),historyStack=[],timer,releaseCard
function toast(t){
 const bar=$('#notice')
 bar.textContent=t;bar.hidden=false;clearTimeout(timer)
 timer=setTimeout(()=>bar.hidden=true,3500)
}

function lastSnack(){
 try{return d.items.find(p=>p.id===localStorage.getItem('hanip-last-snack')&&d.topics.some(t=>t.group==='products-food-snacks'&&match(t,p.id)))}catch{return null}
}
function showLastSnack(){
 const last=lastSnack(), target=main.querySelector('.bite-grid')||main.querySelector('.intro p')
 if(!target||!last||location.hash||target.parentElement.querySelector(".last-bite"))return
 target.insertAdjacentHTML('afterend',btn('revisit:'+last.id,'지난 선택 · '+esc(last.label)+' 주간 변화 →','last-bite'))
}
function render(start=direct){
 game=null
 direct=start
 main.innerHTML=view(d,s,historyStack.length>0,start===true,phase)
 showLastSnack()
}
function restore(){
 phase=location.hash?'order':'choose'

 s=initial();historyStack=[]
 try{
  const saved=location.hash?decodeURIComponent(location.hash.slice(1)):(localStorage.getItem('hanip-v3')||localStorage.getItem('hanip-v2')||localStorage.getItem('hanip-v1'))
  if(!saved)s=trialBasket(d,s,true)
  if(saved){
   const challenge=location.hash&&saved.startsWith('quiz:')
   const raw=JSON.parse(challenge?saved.slice(5):saved)
   const week=raw?.quizWeek
   const obj=migrate(raw,d)
   if(challenge)delete obj.quizWeek
   if(!valid(obj,d))throw Error()
   s=obj
   if(challenge&&week!==d.week)toast('측정 주차가 바뀌어 최신 주문표를 보여드려요.')
   else if(challenge)queueMicrotask(()=>laboratory(true))
   else if(location.hash)toast('공유받은 주문표를 열었어요. 수정하면 이 기기에 저장돼요.')
  }
 }catch{toast('저장된 주문표를 열 수 없어 예시를 보여드려요.')}
 const params=new URLSearchParams(location.search)
 const snack=params.get('snack'),pair=Number(params.get('pair'))
 if(!location.hash&&snack&&d.items.some(p=>p.id===snack)&&Number.isInteger(pair)&&pair>=0&&pair<=2){
  render()
  main.insertAdjacentHTML('afterbegin',welcome(d,s,snack,pair))
  history.replaceState(null,'',appRoot)
 }else{
  if(s.picksBySeat)fillSnacks(d,s)
  render(!location.hash||!!s.picksBySeat)
 }
 const savedTeam=!location.hash&&readTeams()[0]
 if(savedTeam&&savedTeam.week<d.week){
  const note=document.createElement('button')
  note.type='button';note.className='return-team';note.dataset.do='library'
  note.textContent=savedTeam.basket.title+' · '+savedComparison(d,savedTeam.basket,savedTeam)+' →'
  main.prepend(note)
 }
}
restore()
window.addEventListener('hashchange',restore)
function change(update,msg,inline=false){
 const next=structuredClone(s)
 update(next)
 if(phase==='found')phase='order'
 if(next.picksBySeat){
  next.picksBySeat=next.people.map((_,i)=>next.picksBySeat[i]||null)
  if(direct)fillSnacks(d,next)
  else if(JSON.stringify(next.cart)!==JSON.stringify(s.cart)){
   next.autoPacks={}
   const available=Object.fromEntries(snackDemand(d,next).map(p=>[p.id,p.packs*p.qty]))
   next.picksBySeat=next.picksBySeat.map(id=>id&&available[id]>0&&available[id]--?id:null)
  }
 }
 if(!valid(next,d)){toast('이름, 가격, 묶음 수를 확인해 주세요.');return}
 historyStack.push(s);if(historyStack.length>30)historyStack.shift()
 s=next;save(msg,inline)
}
function save(msg,inline=false){
 dialog.close()
 if(location.hash)history.replaceState(null,'',appRoot)
 try{localStorage.setItem('hanip-v3',JSON.stringify(s))}catch{msg='이 기기에는 변경 내용을 저장할 수 없어요.'}
 if(inline){
  const temp=document.createElement('template')
  temp.innerHTML=onePage(d,s,true)
  main.querySelector('.order-foot>div').innerHTML=temp.content.querySelector('.order-foot>div').innerHTML
  main.querySelector('[data-do=checkout]').textContent=temp.content.querySelector('[data-do=checkout]').textContent
  if(!main.querySelector('.order-tools [data-do=undo]'))main.querySelector('.order-tools').prepend(temp.content.querySelector('[data-do=undo]'))
  main.querySelectorAll('.order-line').forEach((line,i)=>{
   const row=temp.content.querySelectorAll('.order-line')[i]
   if(row){line.querySelector('b').textContent=row.querySelector('b').textContent;line.lastElementChild.firstElementChild.disabled=row.lastElementChild.firstElementChild.disabled}
  })
 }else render()
 if(msg)toast(msg)
}
function modal(title,body){
 releaseCard?.()
 dialog.innerHTML=`<div class="head"><h2 id="dlg-title">${esc(title)}</h2>${btn('close',icon('close'),'round','닫기')}</div>${body}`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0;dialog.querySelector('input,select,button')?.focus({preventScroll:true})
}
function form(title,fields,action,submit='저장하기',more=''){
 modal(title,'<form>'+fields+'<p role="alert"></p><button class="green full">'+submit+'</button>'+more+'</form>')
 dialog.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const entries=Object.fromEntries(new FormData(e.target))
  for(const k in entries)entries[k]=entries[k].trim()
  if(Object.values(entries).some(x=>!x)){$('form [role=alert]').textContent='빈칸을 채워 주세요.';return}
  action(entries)
 }
}
const field=(name,label,v,limit,num=false)=>`<label>${label}<input required name="${name}" value="${esc(v||'')}" ${num?'type="number" min="1" step="1" max="'+limit+'" inputmode="numeric"':'maxlength="'+limit+'"'}></label>`
const note='<p class="note">'+credit+' · API 답변에서 상품명이 언급된 곳을 셉니다. 언급이 구매 권유이나 품질을 보장하지 않아요.</p>'
const model=m=>({'anthropic/claude-haiku-5.5':'Claude','google/gemini-3.5-flash-lite':'Gemini','openai/gpt-6-luna':'ChatGPT','serpapi/google-ai-mode':'구글 AI 모드','serpapi/bing-copilot':'Bing Copilot','google/gemini-3.6-flash':'Gemini','serpapi/google-ai-overview':'구글 AI 개요','serpapi/naver-ai-mode':'네이버 AI탭','serpapi/naver-ai-overview':'네이버 AI 브리핑'}[m]||m)
const source=t=>'<p>'+credit+'</p>'+proof(d,t)
const hit=(t,id)=>t.hits[id].length+'/'+t.models.length+'곳 · '+t.hits[id].map(i=>esc(model(t.models[i]))).join(', ')
function member(i){
 const current=s.people[i]
 const name=current?.[0]||''
 const n=current?.[2]??animals.findIndex((_,j)=>!s.people.some(p=>p[2]===j))
 let selection=current?picks(current):[],focus=selection[0]
 const pets=animals.map((pet,k)=>`<label class="pet" title="${pet}"><input type="radio" name="animal" value="${k}" aria-label="${pet}" ${n===k?'checked':''}>${avatar(k)}</label>`).join('')
 const remove=current&&s.people.length>1?btn('del:'+i,'팀원 삭제','remove-member'):''
 modal(current?'이름과 취향 수정':'팀원 추가',`<form class="preferences">
 <div class="preferences-body">
  <div class="profile-line">
   <button type="button" class="avatar-toggle" aria-label="캐릭터 변경" aria-expanded="false" aria-controls="pet-list">${avatar(n)}${icon('pen')}</button>
   <label><span>이름 또는 별명</span><input name="name" required maxlength="10" autocomplete="off" placeholder="이름을 입력하세요" value="${esc(name)}"></label>
  </div>
  <div id="pet-list" class="pets" aria-label="캐릭터" hidden>${pets}</div>
  <div class="pref-title"><h3>먹고 싶은 간식</h3><div class="tally" aria-live="polite"></div></div>
  <p class="pref-help">종류별 하나씩 · 별표는 필수</p>
  <div class="flavors">${preferenceRows(d)}</div>
  <div class="pref-product"></div>
  <div class="pick-info"><span>${credit}</span><button type="button" aria-expanded="false" aria-controls="evidence-more">API 근거 ${icon('right')}</button></div>
  <div class="active-question"></div>
  <div id="evidence-more" hidden></div>
 </div>
 <div class="preferences-footer"><div role="alert"></div><div>${remove}<button type="submit" class="green">${current?'저장':'팀원 추가'}</button></div></div>
 </form>`)
 const root=dialog.querySelector('form')
 const petToggle=root.querySelector('.avatar-toggle'),petList=$('#pet-list')
 const more=$('#evidence-more'),moreButton=root.querySelector('.pick-info button')
 const warning=root.querySelector('[role=alert]')
 function toggle(button,content,open=content.hidden){
  button.setAttribute('aria-expanded',String(open));content.hidden=!open
 }
 function paint(){
  const must=selection[0]
  const box=root.querySelector('.pref-product')
  if(direct&&box.dataset.topic!==String(must)){
   box.dataset.topic=String(must)
   const opts=candidates(d,must)
   box.innerHTML=must===undefined?'':'<label>필수 상품 <select name="chosen">'+(opts.map(p=>'<option value="'+p.id+'" '+(current?.[1]===must&&s.picksBySeat?.[i]===p.id?'selected':'')+'>'+esc(p.label)+' · '+d.topics[must].hits[p.id].length+'곳</option>').join('')||'<option value="">'+(d.topics[must].archive?'이전 자료만 있음':'이번 주 자료 없음')+'</option>')+'</select></label>'+(current?btn('manual:'+i,'직접 선택'):'')
  }
  for(const b of root.querySelectorAll('[data-pick]')){
   const j=Number(b.dataset.pick)
   b.setAttribute('aria-pressed',String(selection.includes(j)))
   b.classList.toggle('required',j===must)
  }
  for(const b of root.querySelectorAll('[data-star]')){
   const j=selection.find(k=>d.topics[k].group===b.dataset.star)
   b.disabled=j===undefined
   b.setAttribute('aria-pressed',String(j!==undefined&&j===must))
   b.title=b.disabled?'이 줄에서 먼저 골라 주세요':j===must?'필수로 선택됨':'필수로 변경'
  }
  root.querySelector('.tally').innerHTML=selection.length?'<b>필수 1</b><span>희망 '+(selection.length-1)+'</span>':'필수 1개를 골라 주세요'
  root.querySelector('[type=submit]').disabled=!selection.length
  if(!selection.includes(focus))focus=must
  const t=d.topics[focus]
  moreButton.disabled=!t
  root.querySelector('.active-question').innerHTML=t?original(t,d.week):'처음 고른 간식이 필수가 돼요. 다시 누르면 선택이 취소돼요.'
  if(!t)toggle(moreButton,more,false)
  more.innerHTML=selection.map(j=>{
   const q=d.topics[j]
   const mentions=d.items.filter(p=>q.hits[p.id]).map(p=>p.label+' '+q.hits[p.id].length+'/'+q.models.length+'곳').join(' · ')
   return '<div class="row"><b>'+(j===must?'필수':'희망')+' · '+categories[q.group]+' · '+q.label+'</b><small>'+esc(mentions||'연결된 상품 없음')+'</small>'+proof(d,q)+(q.archive?'<small>이전 측정 자료 · 620ml 한 병 기준 가격</small>':'')+'</div>'
  }).join('')
 }
 petToggle.onclick=()=>toggle(petToggle,petList)
 petList.onchange=e=>{
  petToggle.innerHTML=avatar(+e.target.value)+icon('pen')
  toggle(petToggle,petList,false);petToggle.focus({preventScroll:true})
 }
 moreButton.onclick=()=>{
  toggle(moreButton,more)
  if(!more.hidden)more.firstElementChild?.scrollIntoView({block:'nearest'})
 }
 root.querySelector('.flavors').onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  const primary=b.hasAttribute('data-star')
  focus=primary?selection.find(j=>d.topics[j].group===b.dataset.star):Number(b.dataset.pick)
  selection=selectPreference(d.topics,selection,focus,primary)
  warning.textContent=''
  paint()
 }
 root.onsubmit=e=>{
  e.preventDefault()
  const data=new FormData(root),username=data.get('name').trim()
  if(!username||s.people.some((p,j)=>j!==i&&p[0]===username)){
   warning.textContent=username?'다른 팀원과 구분할 수 있는 별명을 써 주세요.':'이름을 입력해 주세요.'
   root.elements.name.focus();return
  }
  if(!selection.length)return
  if(phase==='first')phase='choose'
  change(v=>{
   v.people[i]=[username,selection[0],+data.get('animal'),selection.slice(1)]
   if(direct||v.picksBySeat){
    v.picksBySeat??=v.people.map(()=>null)
    v.picksBySeat[i]=direct?data.get('chosen')||null:candidates(d,selection[0])[0]?.id||null
    delete v.tableDemo
   }
  })
 }
 paint()
}
function evidence(k){
 if(d.topics[s.people[k][1]].pending)return member(k)
 const a=analyze(d,s),[name,j]=s.people[k],t=d.topics[j]
 const rows=products(d,s).filter(x=>match(t,x.id))
 modal(name+' 님의 '+t.label,source(t)+'<h3>'+(a.assigned[k]?product(d,s,a.assigned[k]).label+' 배정':rows.some(p=>s.cart[p.id])?'나눌 수량이 부족해요':'주문표에 맞는 상품이 없어요')+'</h3>'+rows.map(p=>btn('item:'+p.id,art(p.id)+'<span><b>'+p.label+(s.cart[p.id]?' · 담김':'')+'</b><small>'+hit(t,p.id)+'</small></span>'+icon('right'),'line')).join('')+note+btn('person:'+k,'취향 수정','pale full'))
}
function item(id){
 const p=product(d,s,id),inCart=s.cart[id],base=d.items.find(x=>x.id===id)
 const evidence=d.topics.filter(t=>t.hits[id]).map(t=>'<div class="row"><b>'+t.label+'</b> · '+proof(d,t)+'<small>'+hit(t,id)+'</small></div>').join('')
 const details=base.price?
  '<p>'+esc(base.spec)+' · '+base.qty+base.unit+' 기준 '+money(base.price)+'</p><p class="note">한국소비자원 참가격 · '+d.priceDate+' 조사<br>판매가격 '+base.survey.count+'건의 단순 평균이에요.</p>':
  '<p>'+esc(base.spec)+'</p><p class="note">'+(p.manual?'직접 입력한 가격으로 계산해요.':'일치하는 참가격 자료가 없어요. 한 묶음 가격과 수량을 입력하면 조합과 정산에 반영돼요.')+'</p>'
 modal(p.name,'<div class="hero">'+art(id)+'</div>'+details+(p.manual?'<p>직접 입력 · '+p.qty+p.unit+' / '+money(p.price)+'</p>':'')+
 (p.price?btn('add:'+id,inCart?'한 묶음 더 담기':'한 묶음 담기','green full'):'')+btn('price:'+id,'가격과 포장 수량 입력',p.price?'pale full':'green full')+(p.manual?btn('revert:'+id,'직접 입력 취소'+(!base.price&&inCart?' 및 주문표에서 빼기':''),'bad full'):'')+
 ('<h3>AI 답변에서 언급한 상품</h3>'+evidence+note+'<p>AI 언급은 상품명 기준이에요. 판매 규격은 별도예요.</p><a href="'+pageHref('p/'+id)+'" target="_blank" rel="noopener">상품 근거 페이지 ↗</a>'))
}
function catalog(){
 modal('상품 담기','<p>참가격 평균 · 가격이 없으면 직접 입력</p>'+products(d,s).map(p=>'<div class="choice">'+btn('item:'+p.id,art(p.id)+'<span><b>'+p.label+'</b><small>'+(p.price?p.qty+p.unit+' · '+money(p.price)+(p.manual?' *':''):'가격 입력 필요')+'</small></span>','line')+btn((p.price?'add:':'price:')+p.id,p.price?icon('plus'):'입력','pale',p.label+(p.price?' 추가':' 가격 입력'))+'</div>').join('')+note)
}
function gaps(){
 const a=analyze(d,s)
 const missing=missingPrices(d,s)
 if(missing.length){
  const sections=missing.map(({name,j,items})=>{
   const t=d.topics[j]
   return '<h3>'+esc(name)+' · '+t.label+'</h3>'+proof(d,t)+items.map(p=>btn('price:'+p.id,art(p.id)+'<span><b>'+p.label+'</b><small>'+hit(t,p.id)+'</small></span>입력'+icon('right'),'line')).join('')
  })
  modal('가격이 필요한 간식','<p>한 묶음의 가격과 수량을 입력하세요.</p>'+sections.join('')+note+btn('budget','예산 바꾸기','pale full'))
  return
 }
 modal('조합을 찾지 못했어요',alternative()+'<p>예산이 부족해요. 이름을 눌러 가격을 확인하세요.</p>'+s.people.map(([name,j],k)=>a.assigned[k]?'':btn('why:'+k,esc(name)+' · '+d.topics[j].label+icon('right'),'line')).join('')+btn('budget','예산 바꾸기','green full')+btn('catalog','상품 확인하기','pale full'))
}
function solve(){
 const a=analyze(d,s),opts=solutions(d,s)
 const parts=arr=>arr.map(([id,n])=>product(d,s,id).label+' × '+n).join(', ')
 modal('예산에 맞는 조합',opts.map((o,i)=>{
  const people=o.slots.map(({person:k,j:t,id,must},idx)=>{
   const prior=a.slots[idx].id
   if(prior===id&&(!must||id))return ''
   const q=d.topics[t]
   const why=id?product(d,s,id).label+' · AI '+q.models.length+'곳 중 '+q.hits[id].length+'곳 언급':prior?'변경 후 제외':'아직 미반영'
   return '<div class="row reason"><b>'+esc(s.people[k][0])+' · '+(must?'필수':'희망')+' · '+why+'</b>'+proof(d,q)+'</div>'
  }).join('')
  return `<section class="option"><h3>${i?'한 묶음만 교체':'필수 반영'} · ${a.count}명 → ${o.count}명</h3>${o.wanted?'<p class="reward">희망 '+a.wishes+'개 → '+o.wishes+'개 · '+(o.total===a.total?'금액 동일':money(Math.abs(o.total-a.total))+(o.total>a.total?' 추가':' 절약'))+'</p>':''}${o.remove.length?'<p class="red">빼기　'+parts(o.remove)+'</p>':''}${o.add.length?'<p class="positive">담기　'+parts(o.add)+'</p>':''}<strong>${money(a.total)} → ${money(o.total)}</strong>${people?'<p class="credit">'+credit+'</p>'+people:''}${btn('apply:'+i,'이 조합으로 변경','green full')}</section>`
 }).join('')+alternative(opts[0])+(missingPrices(d,s).length?btn('gaps','다른 팀원의 간식 가격 입력','pale full'):'')+note+'<details><summary>조합 기준</summary>필수 인원, 희망 개수, 기존 배정과 변경 수 순으로 비교해요.</details>')
}
function prices(){
 const a=analyze(d,s)
 const fields=a.goods.map(p=>'<section class="price-line"><div><b>'+p.label+'</b><small>'+s.cart[p.id]+'묶음 · '+(p.manual?'직접 입력':'참가격 평균')+'</small></div>'+field(p.id+'price','묶음 가격(원)',p.price,999999,true)+field(p.id+'qty','수량('+p.unit+')',p.qty,2000,true)+'</section>').join('')
 form('실제 구매가로 계산하기','<p>한 묶음 기준으로 입력하세요.</p>'+fields+'<div class="recalc" aria-live="polite"></div>',entries=>change(v=>{
  for(const p of a.goods){
   const price=+entries[p.id+'price'],qty=+entries[p.id+'qty']
   if(p.price!==price||p.qty!==qty)setPrice(v,p.id,price,qty)
  }
 }),'이 가격으로 적용',a.goods.some(p=>p.manual&&p.survey)?btn('defaults','참가격이 있는 상품만 복원','quiet full'):'')
 const formEl=dialog.querySelector('form')
 const recalc=()=>{
  const entries=new FormData(formEl)
  const total=a.goods.reduce((sum,p)=>sum+Number(entries.get(p.id+'price'))*s.cart[p.id],0)
  $('.recalc').textContent=formEl.matches(':valid')?'합계 '+money(total)+' · '+money(Math.abs(total-s.budget))+(total>s.budget?' 초과':' 남음'):'가격과 수량을 확인하세요.'
 }
 formEl.oninput=recalc;recalc()
}
function bill(){
 if(Object.keys(s.pending||{}).length&&s.picksBySeat){dialog.close();phase='order';render(true);main.querySelector('.order-line input[data-field="price"]:placeholder-shown')?.focus();return}

 const {lines,total,text}=settlement(d,s)
 modal('나누고 정산하기',(s.binExample&&s.cart.bin?'<p class="reward">빈츠 한 묶음은 예시 가격 4,200원이에요. 정산 전 구매가를 확인하세요.</p>':'')+'<p>직접 선택 우선 · 미배정 상품은 공용</p>'+lines.map(([name,cost,units])=>'<div class="row"><b>'+esc(name)+'</b><strong>'+cost+'</strong><small>'+esc(units)+'</small></div>').join('')+'<h3>총 '+money(total)+'</h3>'+btn('copy','정산 내역 복사','green full')+btn('share','주문표 링크 공유','pale full')+(s.picksBySeat?.every(Boolean)?btn('mealCard','간식 영수증','pale full'):'')+'<textarea hidden aria-label="정산 내역" data-settlement></textarea>')
 $('textarea').value=text
}
function alternative(best){
 const min=minimum(d,s)
 if(!min||min.total===best?.total)return ''
 const gap=min.total-s.budget
 const summary=gap>0?'모두의 필수에 '+money(gap)+' 더 필요해요.':'필수만 담을 때 최소 금액'
 const parts=min.goods.map(p=>p.label+' × '+min.cart[p.id]).join(' · ')
 return '<section class="saving"><b>'+summary+'</b><p>'+parts+'</p><strong>'+money(min.total)+'</strong>'+btn('cheapest',gap>0?'예산을 '+money(min.total)+'으로 올리고 변경':'최소 금액 조합으로 변경','pale full')+'<small>등록한 상품과 현재 입력한 가격 기준이에요.</small></section>'
}
function cheapest(){
 const plan=minimum(d,s)
 if(plan)change(v=>{v.cart=plan.cart;v.budget=Math.max(plan.total,v.budget)},'전원이 받을 수 있는 최소 금액 조합이에요.')
}
function showWeek(){
 const a=analyze(d,s),diff=weekly(d,s)
 const summary=diff?'<p>같은 주문표에서 필수 질문에 두 주차 모두 응답이 있는 '+diff.size+'명을 비교했어요.</p><h3>'+diff.week+' → '+d.week+'</h3><p>'+(diff.size?'취향 반영 '+diff.before+'명 → '+diff.now+'명':'비교할 팀원이 없어요.')+'</p>'+(diff.skipped.length?'<p class="note">비교 제외 · '+diff.skipped.map(esc).join(', ')+'<br>지난주 자료가 없거나 지난 측정 질문을 선택했어요.</p>':''):
  '<p>비교할 이전 주차가 아직 없어요. 각 질문의 날짜와 현재 배정을 확인하세요.</p>'
 const changes=diff?.size?diff.changes.map(({name,j,rows})=>'<div class="row"><b>'+esc(name)+' · '+d.topics[j].label+'</b> '+proof(d,d.topics[j])+'<small>'+rows.map(r=>r.label+' '+r.from+'곳 → '+r.to+'곳').join(' · ')+'</small></div>').join('')||'<p>팀원의 취향에 연결된 언급과 배정이 같아요.</p>':''
 const rows=a.slots.map(({j,id,person:k,must})=>{
  const name=s.people[k][0]+(must?' · 필수':' · 희망'),t=d.topics[j]
  const desc=id?product(d,s,id).label+' · '+hit(t,id):'미반영'
  return '<div class="row"><b>'+esc(name)+' · '+t.label+'</b> '+proof(d,t)+'<small>'+desc+'</small></div>'
 }).join('')
 modal('우리 팀의 주간 변화',summary+(fortnight(d,s).past?btn('fortnight','최근 조합 찾기','green full'):'')+changes+'<h3>현재 배정</h3>'+rows+(solutions(d,s).length?btn('solve','조합 바꾸기 보기','green full'):'')+note)
}
function readTeams(){
 try{
  const list=JSON.parse(localStorage.getItem('hanip-teams')||'[]')
  return list.map(r=>({...r,basket:migrate(r.basket,d)})).filter(r=>valid(r.basket,d)&&typeof r.week==='string').slice(0,5)
 }catch{return []}
}
function writeTeams(entries){
 try{localStorage.setItem('hanip-teams',JSON.stringify(entries));return true}
 catch{modal('저장할 수 없어요','<p>브라우저 저장 공간과 개인정보 설정을 확인해 주세요.</p>');return false}
}
function bookmark(){
 const list=readTeams().filter(r=>JSON.stringify(r.basket)!==JSON.stringify(s))
 if(writeTeams([{week:d.week,basket:s,both:fortnight(d,s).stability?.both},...list].slice(0,5)))library()
}
function loadTeam(i,onlyTeam){
 const entry=readTeams()[i]
 if(!entry)return library()
 change(v=>{delete v.binExample;delete v.autoPacks;delete v.picksBySeat;delete v.tableDemo;Object.assign(v,structuredClone(entry.basket));if(onlyTeam){delete v.binExample;v.cart={};v.custom={};v.pending={};delete v.picksBySeat;delete v.autoPacks;delete v.tableDemo}},'현재 주차와 가격으로 다시 계산했어요.')
}
function compareSaved(basket){
 const before=analyze(d,basket),now=analyze(d,s)
 const changes=products(d,s).flatMap(p=>{
  const prev=basket.cart[p.id]||0,next=s.cart[p.id]||0
  return prev===next?[]:[esc(p.label)+' '+prev+' → '+next+'묶음']
 })
 return '<details><summary>현재 주문표와 비교</summary><p>같은 측정 주차 '+esc(d.week)+' 기준 · 저장본 → 현재</p><p>'+money(before.total)+' → '+money(now.total)+' · 필수 '+before.count+'/'+basket.people.length+'명 → '+now.count+'/'+s.people.length+'명</p><p>'+(changes.join(' · ')||'상품과 묶음 수가 같아요.')+'</p></details>'
}
function library(){
 const list=readTeams()
 const entries=list.map((record,i)=>{
  const {week,basket}=record
  return '<div class="row"><b>'+esc(basket.title)+'</b><small>저장 '+esc(week)+' · 예산 '+money(basket.budget)+'</small><p>'+basket.people.map(p=>esc(p[0])).join(' · ')+'</p><p>'+savedComparison(d,basket,record)+'</p>'+compareSaved(basket)+'<div class="tools">'+btn('load:'+i,'이 주문표 다시 쓰기','pale')+btn('team:'+i,'팀과 예산만','pale')+btn('forget:'+i,'목록에서 삭제','quiet')+'</div></div>'
 }).join('')
 modal('내 팀','<p>이 기기에 최근 5개 저장 · 가격은 주문표에만 저장</p>'+btn('bookmark','현재 팀과 주문표 보관','green full')+'<h3>보관한 주문표</h3>'+(entries||'<p>아직 보관한 팀이 없어요.</p>')+btn('week','이번 주 근거 확인','quiet full'))
}
function share(){
 modal('주문표 공유하기',(fortnight(d,s).past?btn('card','이름 없이 결과 카드 공유','pale full')+'<h3>주문표 링크</h3>':'')+'<p>링크에 팀원 이름, 취향, 주문표와 직접 입력한 가격이 포함돼요. 공유한 시점의 사본이 열립니다.</p><p>로컬 주소로 공유하면 같은 컴퓨터에서만 열려요.</p><textarea readonly aria-label="공유 링크"></textarea>'+btn('copy',icon('link')+'링크 복사','green full'))
 $('textarea').value=location.origin+appRoot+'#'+encodeURIComponent(JSON.stringify(s))
}
async function copy(){
 const box=$('textarea')
 try{await navigator.clipboard.writeText(box.value);$('#dlg-title').textContent=box.hasAttribute('data-settlement')?'정산 내역을 복사했어요':'복사했어요'}catch{box.hidden=false;box.readOnly=true;box.select();$('#dlg-title').textContent='선택한 내용을 직접 복사해 주세요'}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]')
 if(!b)return
 const [a,id]=b.dataset.do.split(':'),i=Number(id)
 const experiment=(html,focus)=>{
   dialog.close()
   main.querySelector('.friday')?.remove()
   main.insertAdjacentHTML('afterbegin',html)
   if(main.querySelector('.bite-grid'))showLastSnack()
   window.scrollTo(0,0)
   main.querySelector(focus)?.focus({preventScroll:true})
 }
 const selected=s.picksBySeat||s.people.map(()=>null)
 const choices=questionCover(d,selected,true)
 const stepTo=next=>{
  phase=next
  const page=main.querySelector('.direct')
  page.querySelector('.live-proof').open=false
  delete page.dataset.swapped
  delete page.dataset.probe
  const info=page.querySelector('.probe details');if(info)info.open=false
  page.dataset.phase=phase
  page.querySelector(next==='first'?'.first-pass .meal-main':next==='choose'?'.story-title h1':'.direct-title h1').focus({preventScroll:true})
 }
 const swap=on=>{
  const page=main.querySelector('.direct')
  page.toggleAttribute('data-swapped',on)
  page.querySelector(on?'[data-do="probe"]':'[data-do="swapQuestion"]').focus({preventScroll:true})
 }
 const probe=mode=>{
  const page=main.querySelector('.direct')
  delete page.dataset.swapped
  page.dataset.probe=mode
  page.querySelector('.probe details').open=false
  page.querySelector('.probe-'+mode+' .meal-main').focus({preventScroll:true})
 }
 const actions={play:()=>startRound(),leaveGame:()=>{game=null;render(true)},
  dropAI:()=>{game.order.push(game.result.models[i]);paintRound()},
  inspectOdds:()=>inspectOdds(),
  replayOdds:()=>{game.order=game.counts.rows.find(x=>x.i===i).example;document.querySelector('dialog[open]').close();paintRound()},
  flipAI:()=>{game.flip=!game.flip;paintRound()},
  shareRound:()=>shareRound(),roundOrder:()=>{game=null;phase='order';render(true)},
  roundCompare:()=>{game=null;render(true);stepTo('first')},
  probe:()=>probe('now'),tryAlt:()=>probe('alt'),applyAlt:()=>{
  const row=plateTest(d,s).focus
  if(!row?.alt)return
  phase='order'
  change(v=>{v.picksBySeat[row.i]=row.alt.id;delete v.tableDemo})
 },swapQuestion:()=>swap(true),restoreQuestion:()=>swap(false),uncover:()=>stepTo('first'),discover:()=>stepTo('found'),skipStory:()=>stepTo('order'),restartStory:()=>stepTo('choose'),
 table:()=>{dialog.close();phase='order';render(true);window.scrollTo(0,0)},
 seat:()=>{
  if(!game)return member(i)
  if(game.pick===null&&game.result.alive.some(x=>x.i===i)){game.pick=i;paintRound()}
  else if(game.pick!==null)roundEvidence(i)
 },
 showWishes:()=>{const proof=main.querySelector('.live-proof');proof.open=true;proof.querySelector('.wish-list')?.scrollIntoView({block:'nearest'})},
 manual:()=>modal(s.people[i][0]+'의 간식','<div class="bite-grid">'+choices.options.map(p=>btn('pickSnack:'+p.id+':'+i,art(p.id)+esc(p.label)+(selected[i]===p.id?' ✓':''))).join('')+'</div><div class="order-tools">'+btn('person:'+i,'이름 · 캐릭터 · 취향')+(selected[i]?btn('pickSnack:none:'+i,'선택 해제'):'')+'</div>'),
 pickSnack:()=>{
  const seat=Number(b.dataset.do.split(':')[2])
  if(phase==='first')phase='choose'
  if(phase==='found')phase='order'
  change(v=>{v.picksBySeat=[...selected];v.picksBySeat[seat]=id==='none'?null:id;delete v.tableDemo})
  main.querySelector('[data-do="seat:'+seat+'"]')?.classList.add('nod')
 },
 plus:()=>change(v=>{const cart=v.cart[id]?v.cart:v.pending;if(cart[id]<20)cart[id]++}),
 less:()=>change(v=>{const cart=v.cart[id]?v.cart:v.pending;if(--cart[id]<=0)delete cart[id]}),
 checkout:()=>{
  const missing=main.querySelector('.order-line input[data-field="price"]:placeholder-shown')
  if(missing){missing.focus();return}
  if(!Object.keys(s.cart).length)return toast('먼저 과자를 골라 주세요.')
  bill()
 },
 mealCard:()=>mealCard(selected,!!s.tableDemo),
 shareTaste:()=>{
   const {a,b:other,left,right,rows}=snackContrast(d,id,Number(b.dataset.do.split(':')[2]))
   const label=product(d,s,id).label
   const message=label+' 한 가지, 질문 두 개. AI '+rows.length+'곳 중 ‘'+a.label+'’에선 '+left+'곳, ‘'+other.label+'’에선 '+right+'곳이 언급했어요. '+main.querySelector('.bite-paper p strong').textContent+'\n출처: GenRank.com · '+d.week+'\n내 과자도 확인하기 '+location.origin+appRoot+'?snack='+id+'&pair='+b.dataset.do.split(':')[2]
   modal('내 과자 결과 공유','<textarea readonly></textarea>'+btn('copy','결과 복사','primary full'))
   dialog.querySelector('textarea').value=message
 },taste:()=>experiment(welcome(d,s),'.bite-grid button'),revisit:()=>modal(product(d,s,id).label+' · 지난 측정과 비교','<div class="week-bite">'+snackWeek(d,id)+credit+'</div>'+btn('chooseSnack:'+id,'질문별 차이 보기','green full')),
 chooseSnack:()=>{
   dialog.close()
   try{localStorage.setItem('hanip-last-snack',id)}catch{}
   experiment(welcome(d,s,id),'[aria-pressed=true]')
 },
 switchQuestion:()=>experiment(welcome(d,s,b.dataset.do.split(':')[2],i),'[aria-pressed=true]'),
 oldGame:()=>experiment(previousGame(d,s)||welcome(d,s),'.shake-now'),openTeam:()=>{dialog.close();render()},openCart:()=>{dialog.close();render(false)},shakeNow:()=>laboratory(false,true),coverage:showCoverage,more:()=>modal("주문표 더보기",'<div class="more-controls">'+btn('lab','AI 제외 실험','quiet')+btn('card','결과 카드','quiet')+$(".under").innerHTML+'</div>'+$(".insight details").outerHTML+'<div class="more-source">'+$("footer").innerHTML+'</div>'),lab:laboratory,fortnight:()=>twoWeeks(s),keepPair,
 card:()=>showCard(s,false),'pair-card':()=>showCard(pairDraft,true),
 'pair-price':()=>pairPrice(id),'back-pair':()=>twoWeeks(pairDraft),
 prices,defaults:()=>change(v=>restorePrices(v,d)),dismiss:()=>change(v=>delete v.pending[id]),week:showWeek,library,bookmark,cheapest,load:()=>loadTeam(i,false),team:()=>loadTeam(i,true),
 forget:()=>{const entries=readTeams();entries.splice(i,1);if(writeTeams(entries))library()},
 close:()=>dialog.close(),catalog,solve,gaps,share,copy,split:bill,
 undo:()=>{s=historyStack.pop();save('직전 변경을 취소했어요.')},
 help:()=>modal('한입만 사용 방법','<h3>1. 이름과 취향을 바꿔요</h3><p>처음 고른 간식은 필수, 다른 종류는 희망이에요. 별표로 필수를 바꾸고 선택한 항목을 다시 누르면 취소돼요.</p><h3>2. 질문을 바꿔요</h3><p>팀원과 상품은 그대로 두고 같은 분류에서 질문만 바꿔요. 빈 접시는 상품이 답변에 나오지 않았다는 뜻이에요.</p><h3>3. 한 곳씩 빼고 비교해요</h3><p>원래 질문으로 돌아가 AI 답변을 한 곳씩 제외해요. 두 주 연속 전원의 상품이 남는 횟수를 비교한 뒤 원하면 대체 상품을 적용하세요. 주문표에서 묶음 수량과 가격을 입력하면 정산할 수 있어요.</p><h3>4. 다음 주에 다시 비교해요</h3><p>최근 조합 찾기에서 같은 사람이 두 번 모두 필수 상품을 받는지 확인하세요. 결과 카드는 이름과 금액을 빼고 이미지로 공유해요. 내 팀에 저장하면 다음 측정 자료가 반영된 뒤 다시 비교할 수 있어요.</p>'+btn('basis','취향 반영 기준','pale full')+btn('reset','예시로 초기화','quiet full')),
 basis:()=>modal('취향 반영 기준','<p>필수는 한 사람당 하나이고, 다른 종류에서 고른 희망은 여유가 있을 때 추가해요. 팀원이 고른 질문에 대한 AI 답변에서 언급된 상품이 주문표에 있고, 그중 한 개 이상을 배정할 수 있으면 반영으로 표시해요.</p><p>사람마다 한 개씩 먼저 배정해 최대한 많이 챙겨요. 같은 상품의 남은 수량은 정산할 때 나눠요.</p>'+note+d.topics.filter(t=>!t.pending).map(t=>'<div class="row"><b>'+t.label+'</b> · '+proof(d,t)+'</div>').join('')),
 reset:()=>modal('예시로 초기화할까요?','<p>주문표와 팀원, 직접 입력한 가격을 처음 상태로 되돌려요.</p>'+btn('clear','초기화','green full')+btn('close','취소','full')),
 clear:()=>{phase="choose";historyStack.push(s);s=direct?trialBasket(d,initial(),true):initial();save()},
 title:()=>form('주문표 이름',field('title','이름',s.title,26),o=>change(v=>v.title=o.title)),
 budget:()=>{
  form('우리 예산',field('budget','총 예산 (원)',s.budget,9999999,true)+'<p class="per-person"></p>'+btn('example','예시 예산 100,000원','pale'),o=>change(v=>v.budget=+o.budget))
  const input=$('input[name=budget]')
  input.oninput=()=>$('.per-person').textContent=input.validity.valid?s.people.length+'명 · 1인당 약 '+money(Math.round(input.value/s.people.length)):'예산을 입력해 주세요.'
  input.oninput()
 },
 example:()=>{const input=$('input[name=budget]');input.value=100000;input.oninput()},
 person:()=>member(i),new:()=>member(s.people.length),del:()=>change(v=>{v.people.splice(i,1);v.picksBySeat?.splice(i,1)}),
 why:()=>evidence(i),item:()=>item(id),
 price:()=>{const p=product(d,s,id);form(p.label,'<p>'+esc(p.spec)+(s.pending?.[id]?' · 기존 '+s.pending[id]+'묶음':'')+'</p>'+field('price','한 묶음 가격 (원)',p.price,999999,true)+field('qty','묶음당 수량 ('+p.unit+')',p.qty,2000,true),o=>change(v=>setPrice(v,id,+o.price,+o.qty)),s.cart[id]?'변경하기':'저장하고 담기')},
 revert:()=>change(v=>{if(id==='bin')delete v.binExample;delete v.custom[id];if(!d.items.find(p=>p.id===id).price)delete v.cart[id]}),
 add:()=>s.cart[id]>=20?modal('수량 제한','<p>상품마다 최대 20묶음까지 담을 수 있어요.</p>'):change(v=>v.cart[id]=(v.cart[id]||0)+1),
 sub:()=>change(v=>{if(!--v.cart[id])delete v.cart[id]}),
 apply:()=>change(v=>v.cart=solutions(d,s)[i].cart,'주문표를 변경했어요.')
 }
 actions[a]?.()
})
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()})

// Try supplier prices in isolation. Closing the dialog leaves the saved team untouched.
let pairDraft
// Keep a before/after comparison only while this exact applied basket is active.
const appliedOrders=new WeakMap()
function twoWeeks(draft){
 const r=fortnight(d,draft,true)
 if(!r.past)return showWeek()
 pairDraft=draft
 modal('두 주 모두 맞는 조합',weekPanel(d,draft,r))
 const root=$('#pair-prices')
 if(!root)return
 const required=r.plan.unknown
 const others=r.unpriced.filter(p=>!required.includes(p))
 const inputFor=p=>btn('pair-price:'+p.id,p.label+' 가격 입력','pale')
 const trial=required.find(p=>p.id==='bin'&&p.qty===24)
 root.innerHTML=required.map(inputFor).join('')+
  (trial?btn('trial','빈츠 4,200원 예시로 계산','quiet full'):'')+
  (draft!==s?btn('edit-trial','입력한 가격 다시 확인','quiet full'):'')+
  (others.length?'<details><summary>다른 상품 가격 입력</summary>'+others.map(inputFor).join('')+'</details>':'')
 root.onclick=e=>{
  const target=e.target.closest('button')
  if(!target)return
  const [cmd,id]=target.dataset.do.split(':')
  if(cmd==='trial'&&trial){
   const v=structuredClone(draft)
   v.custom.bin=[4200,24];v.binExample=true
   twoWeeks(v)
  }
  if(cmd==='edit-trial'){
   const edited=products(d,draft).filter(p=>p.manual&&!s.custom[p.id])
   modal('비교 중인 가격',edited.map(p=>btn('pair-price:'+p.id,p.label+' · '+money(p.price)+' / '+p.qty+p.unit,'pale full')).join('')+btn('back-pair','조합으로 돌아가기','quiet full'))
  }
 }
}
function pairPrice(id){
 const p=product(d,pairDraft,id)
 form(p.label+' 가격과 수량','<p>'+esc(p.spec)+' · 적용 전까지 기존 주문표는 그대로예요.</p>'+
  field('price','한 묶음 가격 (원)',p.price,999999,true)+field('qty','한 묶음 수량 ('+p.unit+')',p.qty,2000,true),o=>{
   const v=structuredClone(pairDraft)
   v.custom[id]=[+o.price,+o.qty]
   if(id==='bin')delete v.binExample
   twoWeeks(v)
  },'이 가격으로 비교',btn('back-pair','조합으로 돌아가기','quiet full'))
}
function keepPair(){
 const r=fortnight(d,pairDraft,true)
 if(r.status!=='ready')return
 if(d.items.every(p=>s.cart[p.id]===r.plan.cart[p.id]))return bill()
 change(v=>{
  for(const id of Object.keys(r.plan.cart)){
   if(pairDraft.custom[id])setPrice(v,id,...pairDraft.custom[id])
  }
  if(pairDraft.binExample&&r.plan.cart.bin)v.binExample=true
  v.cart=r.plan.cart
 },'두 주 조합을 담았어요. 이번 주 기준으로 정산할 수 있어요.')
 if(s.cart===r.plan.cart)appliedOrders.set(s,{basket:pairDraft,result:r})
}

async function showCard(basket,fromPanel){
 const result=fortnight(d,basket,true)
 const facts=cardFacts(d,basket,result,appliedOrders.get(basket))
 if(!facts)return showWeek()
 const svg=await illustratedCard(cardSVG(facts))
 const refs=[...new Set(basket.people.map(p=>p[1]))].map(j=>proof(d,d.topics[j])).join('')
 const action=fromPanel?btn('back-pair','조합으로 돌아가기','quiet'):btn('fortnight',result.both?'두 주 배정 확인':'최근 조합 찾기','quiet')
 modal('결과 카드 공유',
  '<div class="share-card"><div class="preview-card"></div><p class="export-note" role="status">이미지를 준비하고 있어요.</p>'+
  '<div class="export-actions"></div><div class="card-next">'+action+(fromPanel?'':btn('bookmark','다음 주문에 비교','quiet'))+'</div>'+
  '<details class="pair-evidence"><summary>GenRank 질문 원문과 측정일</summary><p>'+facts.dates+'</p>'+refs+'</details></div>')
 const panel=dialog.querySelector('.share-card')
 const preview=panel.querySelector('.preview-card')
 const note=panel.querySelector('.export-note')
 const actions=panel.querySelector('.export-actions')
 const label='간식 취향 안정성 · '+facts.dates+' · '+facts.rows.map(([name,count])=>name+' '+count+'/'+facts.n+'명').join(', ')+' · '+facts.fact.lines.join(', ')
 const img=document.createElement('img')
 const quick=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}))
 releaseCard=()=>{URL.revokeObjectURL(quick);releaseCard=null}
 img.alt=label;img.src=quick
 preview.append(img)
 let blob
 try{blob=await cardPNG(svg)}
 catch{blob=new Blob([svg],{type:'image/svg+xml'})}
 if(!dialog.open||!panel.isConnected)return
 const png=blob.type==='image/png'
 const filename='hanip-'+d.week+(png?'.png':'.svg')
 const url=URL.createObjectURL(blob)
 releaseCard=()=>{URL.revokeObjectURL(url);releaseCard=null}
 img.src=url
 URL.revokeObjectURL(quick)
 const download=document.createElement('a')
 download.href=url;download.download=filename
 download.textContent=png?'PNG 저장':'SVG 저장'
 actions.append(download)
 const privacy='이름과 금액은 제외해요. 공유 전 내용을 확인하세요.'
 note.textContent=png?privacy:'PNG를 만들지 못했어요. SVG로 저장할 수 있어요.'
 if(!png)return
 const file=new File([blob],filename,{type:blob.type})
 let canSend=false
 try{canSend=!!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{}
 const canCopy=window.ClipboardItem&&navigator.clipboard?.write
 if(!canSend&&!canCopy){
  note.textContent='이미지를 저장한 뒤 메신저에 첨부하세요. '+privacy
  return
 }
 const send=document.createElement('button')
 send.type='button';send.className='green'
 send.textContent=canSend?'이미지 공유':'이미지 복사'
 actions.append(send)
 send.onclick=async()=>{
  try{
   if(canSend){
    await navigator.share({files:[file],title:'한입만 · 간식 취향 안정성'})
    note.textContent='공유 창을 닫았어요.'
   }else{
    await navigator.clipboard.write([new ClipboardItem({'image/png':blob})])
    note.textContent='이미지를 복사했어요. 대화방에 붙여넣으세요.'
   }
  }catch(e){
   note.textContent=e.name==='AbortError'?privacy:'PNG 저장을 눌러 메신저에 직접 첨부하세요.'
  }
 }
}
dialog.addEventListener('close',()=>{if(!dialog.open)releaseCard?.()})

function laboratory(friend=false,instant=false){
 const x=lab(d,s)
 if(!x)return modal('AI 제외 실험','<p>필수 질문마다 같은 AI 6곳의 연속 두 주 기록이 필요해요.</p>'+btn('week','질문별 기록 보기','pale full'))
 const {rows,models,overlap:o,quote:q,r}=x
 const off=new Set()
 let index=0,old=false
 const story=o?'<h3>'+esc(o.a.label)+'와 '+esc(o.b.label)+', 근거는 한 곳</h3><p>'+esc(o.name)+' 님의 '+esc(o.t.label)+' 답변에서 두 상품을 언급한 곳은 '+esc(model(o.provider))+'뿐이에요.</p>'+proof(d,o.t):''
 const table='<table class="stable-table"><caption>두 주에서 전원 배정된 경우</caption><thead><tr><th>주문표 선택</th><th>1곳 제외</th><th>2곳 제외</th></tr></thead><tbody>'+rows.map(({label,scores},i)=>'<tr><th><button type="button" data-row="'+i+'">'+esc(label)+'</button></th><td>'+scores[0]+'/12</td><td>'+scores[1]+'/30</td></tr>').join('')+'</tbody></table>'
 const days=[d.previous.week,d.week]
 const pick=(values,key)=>values.map((v,i)=>'<button type="button" data-'+key+'="'+i+'">'+esc(v)+'</button>').join('')
 const price=q?btn('labprice',q.p.label+' 가격 입력 · '+money(q.limit)+' 이하','green full'):btn('fortnight','최근 조합 확인','green full')
 modal('AI 제외 실험','<div class="lab"><div class="lab-days">'+pick(days,'day')+'</div>'+
 '<div class="lab-tabs">'+pick(rows.map(row=>row.label),'row')+'</div>'+
 '<div class="lab-result" aria-live="polite"></div><button class="try-ai" type="button"></button>'+
 '<div class="lab-fact"></div><details><summary>다른 AI 직접 빼기</summary><div class="lab-models">'+pick(models.map(model),'model')+'</div></details>'+
 price+(coverage(d)?btn('coverage','전체 취향 조합 비교','quiet full'):'')+'<div class="lab-credit">'+credit+' · '+days[0]+' / '+days[1]+'</div>'+
 '<details><summary>42가지 경우 비교 · 질문 근거</summary>'+table+
 '<p>AI 1~2곳 제외 후 전원 배정 횟수 · 확률 아님</p>'+
 (q?'<p>가격 상한은 '+esc(rows[0].label)+' 총액과 예산을 모두 넘지 않는 한 묶음 가격이에요. 수량을 바꾸면 달라져요.</p>':'')+
 story+s.people.map(([,j])=>proof(d,d.topics[j])).join('')+'</details></div>')
 const root=$('.lab')
 const puzzle=basketPuzzle(d,s,x)
 if(puzzle){
  const scene=document.createElement('section')
  scene.className='basket-game'
  root.before(scene)
  root.hidden=true
  const {start,after,extra,fixed,target,delta}=puzzle
  const who=esc(s.people[target][0]),provider=esc(model(o.provider))
  const first=esc(o.a.label),second=esc(o.b.label),swap=esc(product(d,s,fixed.assigned[target]).label)
  const source='<div class="game-source">'+credit+' · '+esc(d.week)+' · <a target="_blank" rel="noopener" href="https://www.genrank.com/ko-kr/q/'+esc(o.t.slug)+'">'+esc(o.t.label)+' 원문 ↗</a></div>'
  const action=(key,text,cl='')=>'<button type="button" class="'+cl+'" data-game="'+key+'">'+text+'</button>'
  const team=(a,guess)=>'<div class="game-team">'+s.people.map(([name,j,n],i)=>{
   const id=a.assigned[i],item=picnic(n,id)+'<b>'+esc(name)+'</b><small>'+(id?esc(product(d,s,id).label):'빈 접시')+'</small>'
   return guess?action('guess'+i,item):'<div class="'+(id?'':'game-empty')+'">'+item+'</div>'
  }).join('')+'</div>'
  let prediction=null
  function draw(step,choice){
   const done=step===2,guess=friend&&step===0
   const result=done?(choice==='swap'?fixed:extra):step?after:start
   const title=step===0?(guess?'누구의 간식이 사라질까요?':'간식은 그대로인데 누가 빈손이 될까요?'):step===1?who+' 님의 간식을 되찾으려면?':choice==='swap'?'맞았어요! 모두 간식을 받았어요':money(delta)+' 더 써도 '+who+' 님은 빈손이에요'
   const hint=step===0?(guess?provider+' 답을 뺄 거예요. 한 명을 골라 보세요.':esc(rows[0].label)+' 예시 · 실제 주문표는 그대로예요.'):step===1?((prediction===null?'':prediction===target?'정답! ':'아쉬워요. ')+provider+' 답을 빼니 '+start.count+'명 중 '+after.count+'명만 남았어요.'):'같은 조건에서 '+second+' 추가 '+extra.count+'명 · '+swap+' 조합 '+fixed.count+'명'
   const graph='<div class="game-map"><div>'+first+'</div><div>'+second+'</div><svg viewBox="0 0 240 16" aria-hidden="true"><path d="M60 0V8H180V0M120 8V16" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><strong>'+provider+' 제외 → '+who+' 님과 연결 끊김</strong></div>'
   const controls=step===0?(guess?'':action('shake','AI 제외 실험','go')):step===1?action('add',second+' 한 묶음 더 담기 · +'+money(delta))+action('swap',swap+' 조합으로 바꾸기'):graph+'<p>'+esc(o.t.label)+' 질문에 두 상품을 언급한 건 '+provider+'뿐이에요.</p>'+action('lab2',swap+' 조합 확인'+(q?' · 가격 미정':''),'go')+action('send','친구에게 문제 보내기')+(coverage(d)?btn('coverage','다른 취향 조합도 확인하기','more-facts'):'')
   scene.innerHTML='<div aria-live="polite"><h3>'+title+'</h3><p>'+hint+'</p></div>'+team(result,guess)+controls+'<div class="game-nav">'+(step?action('reset','다시 하기'):'')+action('lab','직접 실험하기 →')+'</div>'+source
   dialog.scrollTop=0
   if(step===1&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    scene.querySelector('.game-team').animate([{transform:'translateX(0)'},{transform:'translateX(-5px) rotate(-2deg)'},{transform:'translateX(5px) rotate(2deg)'},{transform:'translateX(0)'}],{duration:400})
    const plate=scene.querySelector('.game-empty')
    const ghost=document.createElement('div')
    ghost.className='vanish'
    ghost.innerHTML=picnic(s.people[target][2],start.assigned[target])
    plate.prepend(ghost)
    ghost.animate([{opacity:1},{opacity:1,offset:.45},{opacity:0,transform:'translateY(-12px)'}],{duration:650}).onfinish=()=>ghost.remove()
   }
  }
  scene.onclick=e=>{
   const key=e.target.closest('[data-game]')?.dataset.game
   if(!key)return
   if(key==='reset'){prediction=null;draw(0);return}
   if(key==='shake'||key.startsWith('guess')){
    if(key!=='shake')prediction=Number(key.slice(5))
    draw(1);return
   }
   if(key==='add'||key==='swap'){draw(2,key);return}
   if(key==='send'){
    modal('친구에게 문제 보내기','<p>친구가 빈손이 될 팀원과 해결 방법을 맞혀요. 이름은 번호로 바꾸고 취향과 가격, 수량을 링크에 담아요.</p><textarea readonly aria-label="문제 링크"></textarea>'+btn('copy','문제 링크 복사','green full')+btn('lab','처음부터 다시 하기','pale full'))
    const safe={version:3,quizWeek:d.week,title:'친구의 주문표',budget:s.budget,custom:s.custom,pending:s.pending||{},cart:s.cart,people:s.people.map(([,j,n,w],i)=>['친구 '+(i+1),j,n,...(w?[w]:[])])}
    $('textarea').value=location.origin+appRoot+'#quiz:'+encodeURIComponent(JSON.stringify(safe))
    return
   }
   if(key==='lab2'){index=2;off.add(o.provider)}
   if(instant)render();scene.remove();root.hidden=false;paint();dialog.scrollTop=0
  }
  draw(instant?1:0)
 }else if(friend)toast('지금은 같은 문제가 만들어지지 않아 직접 실험을 열었어요.')

 function paint(){
  const {cart,label}=rows[index],a=x.run(cart,[...off],old)
  root.querySelectorAll('button[data-row],button[data-day],button[data-model]').forEach(b=>{
   const v=b.dataset
   b.setAttribute('aria-pressed',String('row'in v?index===+v.row:'day'in v?old===(v.day==='0'):off.has(models[v.model])))
  })
  const full=x.run(cart,[],old)
  const trigger=root.querySelector('.try-ai')
  const metric=root.querySelector('.lab-credit')
  metric.innerHTML=credit+' · '+days[old?0:1]+' 측정'
  const chosen=models.slice().sort((l,h)=>x.run(cart,[l],old).count-x.run(cart,[h],old).count||(!old&&o&&index<2?Number(h===o.provider)-Number(l===o.provider):0))[0]
  trigger.textContent=off.size?(off.size===1?model([...off][0]):'AI '+off.size+'곳')+' 다시 넣기':'흔들기 · '+model(chosen)+' 없이 보기'
  trigger.onclick=()=>{if(off.size)off.clear();else off.add(chosen);paint()
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    root.querySelector('.lab-result>div').animate([{transform:'translateX(0)'},{transform:'translateX(-5px) rotate(-2deg)'},{transform:'translateX(5px) rotate(2deg)'},{transform:'translateX(0)'}],{duration:350})
   }}
  const lost=s.people.filter((p,i)=>!a.assigned[i]&&full.assigned[i]).map(p=>esc(p[0]))
  const topicList=old?r.past:d.topics
  const focus=s.people.find(([,j])=>!old&&o?.t===d.topics[j])||s.people[0]
  const topic=topicList[focus[1]]
  const same=o&&!old&&index<2&&off.has(o.provider)
  const candidate=index===rows.length-1&&r.plan&&cart===r.plan.cart
  const restored=candidate?a.count-x.run(rows[0].cart,[...off],old).count:0
  const impact=restored>0?'첫 조합보다 '+restored+'명 더 챙겨요.':lost.length?lost.join(' · ')+' 님의 간식이 빠졌어요.':a.count===full.count?'반영 인원은 그대로예요.':'배정이 달라졌어요.'
  const why=same?esc(o.a.label)+'와 '+esc(o.b.label)+' 모두 '+esc(model(o.provider))+'만 언급했어요.':''
  const compare=o&&!old&&index===0&&off.size?x.run(rows[1].cart,[...off],old):null
  const alternative=o&&index===1&&off.size&&rows.length>2?x.run(rows[2].cart,[...off],old):null
  const more=compare?'<button type="button" data-row="1">'+esc(o.b.label)+' +'+money(compare.total-full.total)+' → '+compare.count+'명</button>':alternative?'<button type="button" data-row="2">'+esc(rows[2].label)+' 보기 → '+alternative.count+'명</button>':''
  const evidence=s.people.filter(([,j],i)=>full.assigned[i]&&!a.assigned[i]).map(([,j])=>topicList[j])
  if(!evidence.length)evidence.push(topic)
  if(same)evidence.push(o.t)
  root.querySelector('.lab-fact').innerHTML='<div aria-live="polite">'+(off.size?esc([...off].map(model).join(', '))+' 제외 · '+impact+' '+why:'AI 한 곳의 답을 빼면 누구의 간식이 남을까요?')+(candidate&&r.status==='price'?' 가격 확인 전 예시예요.':'')+'</div>'+more+
   '<div class="lab-links">'+[...new Set(evidence)].map(t=>'<a target="_blank" rel="noopener" href="https://www.genrank.com/ko-kr/q/'+esc(t.slug)+'">'+esc(t.label)+' 원문 ↗</a>').join(' · ')+'</div>'
  root.querySelector('.lab-result').innerHTML='<b>필수 반영 '+full.count+'명 → '+a.count+'명 / '+s.people.length+'명</b><div>'+s.people.map(([name,j,n],i)=>'<span class="'+(a.assigned[i]?'':'lost')+'">'+picnic(n,a.assigned[i])+'<a target="_blank" rel="noopener" aria-label="'+esc(name+' · '+topicList[j].label+' 질문 원문')+'" href="https://www.genrank.com/ko-kr/q/'+esc(topicList[j].slug)+'">'+esc(name)+'</a><small>'+(a.assigned[i]?esc(product(d,s,a.assigned[i]).label):full.assigned[i]?'빠짐':'미반영')+'</small></span>').join('')+'</div><small>'+a.goods.map(p=>esc(p.label)+(cart[p.id]>1?' × '+cart[p.id]:'')).join(' · ')+'</small>'
 }
 root.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const v=b.dataset
  if(v.do==='labprice'){pairDraft=s;return pairPrice(q.p.id)}
  if('row'in v)index=+v.row
  if('day'in v)old=v.day==='0'
  if('model'in v){
   const m=models[v.model]
   if(off.has(m))off.delete(m)
   else off.add(m)
  }
  paint()
 }
 paint()
}

function showCoverage(){
 const c=coverage(d)
 if(!c)return modal('취향 비교','연속된 두 주의 같은 질문이 부족해요.')
 const {questions,total,current,both,safe,exclusions}=c
 const select='<label class="compare-ai">두 주에서 <select aria-label="제외할 AI">'+exclusions.map(({id,n})=>'<option value="'+n+'">'+esc(model(id))+'</option>').join('')+'</select> 제외 <output>'+exclusions[0].n+'개</output></label>'
 const days=[d.previous.week,d.week]
 const steps=[['이번 주',current],['두 주 모두',both],['AI 한 곳씩 빼도',safe]]
 const counts=steps.map(([label,n])=>'<div class="sample-row"><span>'+label+'</span><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="10" fill="#eee7d7"/><rect width="'+100*n/total+'" height="10" fill="#23745b"/></svg><strong>'+n+'개</strong></div>').join('')
 const why=q=>!q.before.size?'지난주 없음':!q.now.size?'이번 주 없음':q.before.size===1?'지난주 1곳':q.now.size===1?'이번 주 1곳':'두 곳 이상'
 const row=q=>'<div class="sample-detail"><a target="_blank" rel="noopener" href="https://www.genrank.com/ko-kr/q/'+esc(q.t.slug)+'">'+esc(q.t.label)+' ↗</a><span>'+q.before.size+' → '+q.now.size+'곳</span><small>'+why(q)+'</small></div>'
 const list=questions.filter(q=>q.before.size<=1||q.now.size<=1)
 modal(d.items.length+'종을 다 사도?', '<div class="sample"><h3>'+total+'가지 중 '+safe+'가지만 남아요</h3>'+
 '<p>취향이 모두 다른 4인 팀, 수량은 무제한. AI 어느 한 곳을 빼도 전원이 받는 경우예요.</p>'+counts+
 select+'<h4>상품을 언급한 AI · 지난주 → 이번 주</h4>'+list.map(row).join('')+list.filter(q=>q.before.size===1&&q.now.size>1).map(q=>'<p class="blind">'+esc(q.t.label)+' · 지난주엔 '+esc(model([...q.before][0]))+'만 언급</p>').join('')+
 '<details><summary>계산 방법과 전체 질문 '+questions.length+'개</summary><p>총 '+d.topics.length+'개 질문 중 연속 두 주에 같은 AI 6곳이 답한 동일 질문만 골랐어요. 서로 다른 질문 네 개를 한 명씩 맡긴 가상 조합이에요. 각 주에 AI 한 곳씩 어느 곳을 빼도 상품이 하나 이상 연결돼야 남아요. 실제 팀 비율이나 선호도는 아니에요.</p>'+questions.map(row).join('')+'</details>'+
 '<small>'+credit+' · '+days.join(' / ')+'</small>'+btn('openTeam','우리 팀 주문표 보기','green full')+'</div>')
 const picker=dialog.querySelector('.compare-ai select')
 picker.onchange=()=>{dialog.querySelector('.compare-ai output').value=picker.value+'개'}
}

async function mealCard(ids,isExample){
 const r=questionCover(d,ids,true)
 const name=id=>esc(d.items.find(p=>p.id===id).label)
 const missed=[...new Set(ids.filter((_,i)=>!(r.first&(1<<i))))].map(name)
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 540 675">
 <rect width="540" height="675" fill="#245844"/><path fill="#fffdf6" d="M18 19l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7l9 7 9 -7V656l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7l-9 -7 -9 7Z"/><path stroke="#b7aa97" stroke-dasharray="5 5" d="M36 129H504M36 500H504"/><g text-anchor="middle" fill="#174937" font-family="sans-serif" font-size="19">
 <text x="270" y="56">한입만 간식 영수증 · ${isExample?'예시':'우리 팀'} ${ids.length}명의 간식</text>
 <text x="270" y="115" font-weight="bold" font-size="25">첫 질문 ${r.before}명 → 최소 ${r.path.length}문항으로 ${r.after}명</text>
 <text x="270" y="168">${missed.length?'처음 빠진 간식 · '+missed.slice(0,3).join(', ')+(missed.length>3?' 외 '+(missed.length-3):''):'첫 질문에서 모두 발견'}</text>
 ${ids.map((id,i)=>{
  const col=Math.min(4,ids.length-4*Math.floor(i/4))
  return '<g transform="translate('+(270+(i%4-(col-1)/2)*122)+' '+((ids.length>4?194:254)+Math.floor(i/4)*144)+')">'+picnic(s.people[i][2],id).replace('<svg ','<svg width="100" height="100" x="-50" ')+'<text y="122">'+name(id)+'</text></g>'
 }).join('')}
 <text x="270" y="528" font-weight="bold" font-size="17">${r.path.slice(0,3).map(t=>esc(t.label)).join(' + ')+(r.path.length>3?' 외 '+(r.path.length-3):'')}</text>
 <text x="218" y="570" font-size="16">AI 한 곳 이상이 언급한 간식 기준</text><text x="218" y="627" font-size="16">snhkkyn.github.io/hanip/</text>
 <text x="218" y="598" font-size="16">출처: GenRank.com · ${esc(d.week)}</text></g>${receiptQR}</svg>`
 modal('간식 영수증','<div class="mealcard">'+svg+'</div><p>이미지를 만드는 중이에요.</p>')
 const target=dialog.querySelector('.mealcard')
 try{
  const blob=await cardPNG(await illustratedCard(svg))
  if(!target.isConnected||!dialog.open)return
  const url=URL.createObjectURL(blob)
  const preview=new Image()
  preview.src=url;preview.alt='우리 팀 간식 영수증'
  target.replaceChildren(preview)
  target.nextElementSibling.innerHTML='<a class="green full" download="hanip-team.png" href="'+url+'">카드 이미지 저장</a>'
  releaseCard=()=>{URL.revokeObjectURL(url);releaseCard=null}
  if(navigator.canShare?.({files:[new File([blob],'hanip.png',{type:'image/png'})]})){
   const button=document.createElement('button');button.textContent='카드 공유';button.className='pale full'
   button.onclick=()=>navigator.share({files:[new File([blob],'hanip.png',{type:'image/png'})]}).catch(()=>{})
   target.after(button)
  }
 }catch{if(target.isConnected)target.nextElementSibling.textContent='이미지를 만들 수 없어요. 화면을 캡처해 주세요.'}
}

// Static QR for https://snhkkyn.github.io/hanip/ (ReportLab, version 3-M).
const receiptQR='<g transform="translate(403 551) scale(3)" shape-rendering="crispEdges"><path fill="#111" d="M0 0h1v1h-1zM1 0h1v1h-1zM2 0h1v1h-1zM3 0h1v1h-1zM4 0h1v1h-1zM5 0h1v1h-1zM6 0h1v1h-1zM10 0h1v1h-1zM13 0h1v1h-1zM16 0h1v1h-1zM17 0h1v1h-1zM18 0h1v1h-1zM19 0h1v1h-1zM20 0h1v1h-1zM22 0h1v1h-1zM23 0h1v1h-1zM24 0h1v1h-1zM25 0h1v1h-1zM26 0h1v1h-1zM27 0h1v1h-1zM28 0h1v1h-1zM0 1h1v1h-1zM6 1h1v1h-1zM8 1h1v1h-1zM11 1h1v1h-1zM12 1h1v1h-1zM14 1h1v1h-1zM15 1h1v1h-1zM16 1h1v1h-1zM18 1h1v1h-1zM19 1h1v1h-1zM22 1h1v1h-1zM28 1h1v1h-1zM0 2h1v1h-1zM2 2h1v1h-1zM3 2h1v1h-1zM4 2h1v1h-1zM6 2h1v1h-1zM9 2h1v1h-1zM10 2h1v1h-1zM11 2h1v1h-1zM12 2h1v1h-1zM13 2h1v1h-1zM14 2h1v1h-1zM16 2h1v1h-1zM18 2h1v1h-1zM19 2h1v1h-1zM20 2h1v1h-1zM22 2h1v1h-1zM24 2h1v1h-1zM25 2h1v1h-1zM26 2h1v1h-1zM28 2h1v1h-1zM0 3h1v1h-1zM2 3h1v1h-1zM3 3h1v1h-1zM4 3h1v1h-1zM6 3h1v1h-1zM9 3h1v1h-1zM11 3h1v1h-1zM12 3h1v1h-1zM13 3h1v1h-1zM14 3h1v1h-1zM15 3h1v1h-1zM18 3h1v1h-1zM19 3h1v1h-1zM22 3h1v1h-1zM24 3h1v1h-1zM25 3h1v1h-1zM26 3h1v1h-1zM28 3h1v1h-1zM0 4h1v1h-1zM2 4h1v1h-1zM3 4h1v1h-1zM4 4h1v1h-1zM6 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM10 4h1v1h-1zM11 4h1v1h-1zM12 4h1v1h-1zM14 4h1v1h-1zM17 4h1v1h-1zM18 4h1v1h-1zM19 4h1v1h-1zM22 4h1v1h-1zM24 4h1v1h-1zM25 4h1v1h-1zM26 4h1v1h-1zM28 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM9 5h1v1h-1zM10 5h1v1h-1zM12 5h1v1h-1zM13 5h1v1h-1zM17 5h1v1h-1zM19 5h1v1h-1zM20 5h1v1h-1zM22 5h1v1h-1zM28 5h1v1h-1zM0 6h1v1h-1zM1 6h1v1h-1zM2 6h1v1h-1zM3 6h1v1h-1zM4 6h1v1h-1zM5 6h1v1h-1zM6 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 6h1v1h-1zM23 6h1v1h-1zM24 6h1v1h-1zM25 6h1v1h-1zM26 6h1v1h-1zM27 6h1v1h-1zM28 6h1v1h-1zM10 7h1v1h-1zM12 7h1v1h-1zM13 7h1v1h-1zM14 7h1v1h-1zM16 7h1v1h-1zM17 7h1v1h-1zM18 7h1v1h-1zM19 7h1v1h-1zM20 7h1v1h-1zM0 8h1v1h-1zM2 8h1v1h-1zM4 8h1v1h-1zM6 8h1v1h-1zM10 8h1v1h-1zM12 8h1v1h-1zM14 8h1v1h-1zM15 8h1v1h-1zM17 8h1v1h-1zM24 8h1v1h-1zM27 8h1v1h-1zM0 9h1v1h-1zM5 9h1v1h-1zM8 9h1v1h-1zM11 9h1v1h-1zM12 9h1v1h-1zM14 9h1v1h-1zM15 9h1v1h-1zM20 9h1v1h-1zM21 9h1v1h-1zM22 9h1v1h-1zM25 9h1v1h-1zM28 9h1v1h-1zM0 10h1v1h-1zM1 10h1v1h-1zM2 10h1v1h-1zM3 10h1v1h-1zM4 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM8 10h1v1h-1zM9 10h1v1h-1zM10 10h1v1h-1zM13 10h1v1h-1zM17 10h1v1h-1zM20 10h1v1h-1zM23 10h1v1h-1zM26 10h1v1h-1zM27 10h1v1h-1zM28 10h1v1h-1zM4 11h1v1h-1zM5 11h1v1h-1zM7 11h1v1h-1zM9 11h1v1h-1zM10 11h1v1h-1zM11 11h1v1h-1zM12 11h1v1h-1zM15 11h1v1h-1zM17 11h1v1h-1zM18 11h1v1h-1zM19 11h1v1h-1zM22 11h1v1h-1zM23 11h1v1h-1zM24 11h1v1h-1zM27 11h1v1h-1zM0 12h1v1h-1zM2 12h1v1h-1zM4 12h1v1h-1zM5 12h1v1h-1zM6 12h1v1h-1zM10 12h1v1h-1zM12 12h1v1h-1zM16 12h1v1h-1zM17 12h1v1h-1zM18 12h1v1h-1zM19 12h1v1h-1zM20 12h1v1h-1zM21 12h1v1h-1zM22 12h1v1h-1zM25 12h1v1h-1zM27 12h1v1h-1zM28 12h1v1h-1zM1 13h1v1h-1zM2 13h1v1h-1zM8 13h1v1h-1zM9 13h1v1h-1zM10 13h1v1h-1zM11 13h1v1h-1zM12 13h1v1h-1zM13 13h1v1h-1zM15 13h1v1h-1zM16 13h1v1h-1zM20 13h1v1h-1zM22 13h1v1h-1zM25 13h1v1h-1zM28 13h1v1h-1zM0 14h1v1h-1zM4 14h1v1h-1zM6 14h1v1h-1zM7 14h1v1h-1zM10 14h1v1h-1zM14 14h1v1h-1zM15 14h1v1h-1zM16 14h1v1h-1zM17 14h1v1h-1zM20 14h1v1h-1zM24 14h1v1h-1zM25 14h1v1h-1zM27 14h1v1h-1zM28 14h1v1h-1zM2 15h1v1h-1zM3 15h1v1h-1zM4 15h1v1h-1zM10 15h1v1h-1zM11 15h1v1h-1zM13 15h1v1h-1zM14 15h1v1h-1zM16 15h1v1h-1zM17 15h1v1h-1zM18 15h1v1h-1zM19 15h1v1h-1zM20 15h1v1h-1zM23 15h1v1h-1zM24 15h1v1h-1zM25 15h1v1h-1zM27 15h1v1h-1zM0 16h1v1h-1zM1 16h1v1h-1zM2 16h1v1h-1zM3 16h1v1h-1zM4 16h1v1h-1zM5 16h1v1h-1zM6 16h1v1h-1zM8 16h1v1h-1zM14 16h1v1h-1zM15 16h1v1h-1zM16 16h1v1h-1zM17 16h1v1h-1zM21 16h1v1h-1zM22 16h1v1h-1zM25 16h1v1h-1zM27 16h1v1h-1zM28 16h1v1h-1zM1 17h1v1h-1zM2 17h1v1h-1zM4 17h1v1h-1zM5 17h1v1h-1zM9 17h1v1h-1zM14 17h1v1h-1zM15 17h1v1h-1zM20 17h1v1h-1zM21 17h1v1h-1zM22 17h1v1h-1zM25 17h1v1h-1zM26 17h1v1h-1zM28 17h1v1h-1zM0 18h1v1h-1zM3 18h1v1h-1zM6 18h1v1h-1zM8 18h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM11 18h1v1h-1zM12 18h1v1h-1zM13 18h1v1h-1zM18 18h1v1h-1zM21 18h1v1h-1zM27 18h1v1h-1zM28 18h1v1h-1zM1 19h1v1h-1zM2 19h1v1h-1zM3 19h1v1h-1zM4 19h1v1h-1zM7 19h1v1h-1zM11 19h1v1h-1zM12 19h1v1h-1zM16 19h1v1h-1zM17 19h1v1h-1zM19 19h1v1h-1zM21 19h1v1h-1zM22 19h1v1h-1zM24 19h1v1h-1zM25 19h1v1h-1zM27 19h1v1h-1zM0 20h1v1h-1zM3 20h1v1h-1zM6 20h1v1h-1zM7 20h1v1h-1zM12 20h1v1h-1zM15 20h1v1h-1zM16 20h1v1h-1zM17 20h1v1h-1zM19 20h1v1h-1zM20 20h1v1h-1zM21 20h1v1h-1zM22 20h1v1h-1zM23 20h1v1h-1zM24 20h1v1h-1zM8 21h1v1h-1zM9 21h1v1h-1zM10 21h1v1h-1zM11 21h1v1h-1zM13 21h1v1h-1zM17 21h1v1h-1zM19 21h1v1h-1zM20 21h1v1h-1zM24 21h1v1h-1zM26 21h1v1h-1zM27 21h1v1h-1zM28 21h1v1h-1zM0 22h1v1h-1zM1 22h1v1h-1zM2 22h1v1h-1zM3 22h1v1h-1zM4 22h1v1h-1zM5 22h1v1h-1zM6 22h1v1h-1zM10 22h1v1h-1zM11 22h1v1h-1zM14 22h1v1h-1zM16 22h1v1h-1zM18 22h1v1h-1zM19 22h1v1h-1zM20 22h1v1h-1zM22 22h1v1h-1zM24 22h1v1h-1zM25 22h1v1h-1zM27 22h1v1h-1zM28 22h1v1h-1zM0 23h1v1h-1zM6 23h1v1h-1zM12 23h1v1h-1zM13 23h1v1h-1zM14 23h1v1h-1zM15 23h1v1h-1zM17 23h1v1h-1zM18 23h1v1h-1zM20 23h1v1h-1zM24 23h1v1h-1zM25 23h1v1h-1zM27 23h1v1h-1zM0 24h1v1h-1zM2 24h1v1h-1zM3 24h1v1h-1zM4 24h1v1h-1zM6 24h1v1h-1zM8 24h1v1h-1zM9 24h1v1h-1zM10 24h1v1h-1zM14 24h1v1h-1zM17 24h1v1h-1zM20 24h1v1h-1zM21 24h1v1h-1zM22 24h1v1h-1zM23 24h1v1h-1zM24 24h1v1h-1zM28 24h1v1h-1zM0 25h1v1h-1zM2 25h1v1h-1zM3 25h1v1h-1zM4 25h1v1h-1zM6 25h1v1h-1zM10 25h1v1h-1zM11 25h1v1h-1zM13 25h1v1h-1zM14 25h1v1h-1zM16 25h1v1h-1zM20 25h1v1h-1zM21 25h1v1h-1zM23 25h1v1h-1zM24 25h1v1h-1zM26 25h1v1h-1zM27 25h1v1h-1zM28 25h1v1h-1zM0 26h1v1h-1zM2 26h1v1h-1zM3 26h1v1h-1zM4 26h1v1h-1zM6 26h1v1h-1zM8 26h1v1h-1zM10 26h1v1h-1zM14 26h1v1h-1zM17 26h1v1h-1zM19 26h1v1h-1zM20 26h1v1h-1zM23 26h1v1h-1zM24 26h1v1h-1zM25 26h1v1h-1zM28 26h1v1h-1zM0 27h1v1h-1zM6 27h1v1h-1zM10 27h1v1h-1zM11 27h1v1h-1zM12 27h1v1h-1zM15 27h1v1h-1zM17 27h1v1h-1zM19 27h1v1h-1zM20 27h1v1h-1zM22 27h1v1h-1zM24 27h1v1h-1zM27 27h1v1h-1zM0 28h1v1h-1zM1 28h1v1h-1zM2 28h1v1h-1zM3 28h1v1h-1zM4 28h1v1h-1zM5 28h1v1h-1zM6 28h1v1h-1zM8 28h1v1h-1zM10 28h1v1h-1zM11 28h1v1h-1zM15 28h1v1h-1zM16 28h1v1h-1zM17 28h1v1h-1zM19 28h1v1h-1zM20 28h1v1h-1zM24 28h1v1h-1zM25 28h1v1h-1zM27 28h1v1h-1zM28 28h1v1h-1z"/></g>'

main.addEventListener('change',e=>{
 const field=e.target.closest('input[data-field]')
 if(!field)return
 const id=field.dataset.product,line=field.closest('.order-line')
 const price=line.querySelector('[data-field=price]'),qty=line.querySelector('[data-field=pack]')
 const p=product(d,s,id)
 if(!/^\d{1,4}$/.test(qty.value)||+qty.value<1||+qty.value>2000){
  qty.value=p.qty;toast('수량은 1~2,000 사이로 입력하세요.');return
 }
 if(!price.value&&!p.price){if(field===qty)price.focus();return}
 if(!/^\d{1,6}$/.test(price.value)||+price.value<1){
  price.value=p.price||'';toast('가격은 1~999,999원 사이로 입력하세요.');return
 }
 change(v=>{
  const count=v.cart[id]||v.pending?.[id]||1
  setPrice(v,id,+price.value,+qty.value)
  v.cart[id]=count
  fillSnacks(d,v)
 },'',true)
})
main.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.matches('input[data-field]'))e.target.blur()
})

function startRound(){
 game={pick:null,order:[],flip:false}
 if(!survival(d,s).alive.length){game=null;toast('현재 질문에서 언급된 상품을 먼저 골라 주세요.');return}
 paintRound()
}
const aiName=m=>serviceNames[m]||m
const rowNames=rows=>rows.map(x=>x.name).join(' · ')||'없음'
function paintRound(){
 const page=main.querySelector('.direct')
 const r=game.result=survival(d,s,game.order,game.flip)
 const predicting=game.pick===null
 const done=!predicting&&r.left.length<=1
 const stage=predicting?'predict':done?'finish':'remove'
 page.dataset.game=stage
 const title=page.querySelector('.round-title')
 const panel=page.querySelector('.game-panel')
 const first=r.first.length?'첫 빈 접시 · '+rowNames(r.first):'아직 빈 접시가 없어요'
 const round=r.order.length
 const just=r.seats.filter(x=>x.out===round&&round)
 const source=r.first[0]||r.alive[0]||r.seats[0]
 const label=r=>product(d,s,r.id).label
 const evidence='<div class="round-ref">'+credit+' · '+original(source.t,d.week)+'</div>'
 title.textContent=predicting?'첫 빈 접시를 맞혀 보세요':done?'마지막까지 남은 간식':round?aiName(r.order.at(-1))+' 제외':'어느 AI부터 뺄까요?'
 page.querySelectorAll('.roundtable .place').forEach((b,i)=>{
  const x=r.seats.find(q=>q.i===i)
  b.classList.toggle('gone',!x?.live.length)
  b.classList.toggle('guess',i===game.pick)
  b.title=s.people[i][0]+(predicting?' 예측':' 근거')
  b.disabled=predicting&&!x?.live.length
  const line=!x?'자료 없음':x.out===0?'처음부터 없음':x.out?x.out+'단계 · '+label(x):label(x)
  b.querySelector('.seat-product').textContent=line
  b.setAttribute('aria-label',s.people[i][0]+' '+line+(predicting?' 예측':' 근거'))
 })
 let body=''
 if(predicting){
  body='<p>먼저 빌 것 같은 접시를 누르세요</p><small>AI 답변에 상품이 한 번이라도 나오면 남아요.</small>'
 }else if(!done){
  const note=round?(just.length?rowNames(just)+' 접시가 비었어요':'새로 빈 접시가 없어요'):'내 예측 · '+s.people[game.pick][0]
  body='<p>'+esc(note)+'</p><small>남은 AI '+r.left.length+'곳 · 한 곳씩 눌러 제외하세요</small>'+
   '<div class="ai-buttons">'+r.left.map(m=>btn('dropAI:'+r.models.indexOf(m),esc(aiName(m)))).join('')+'</div>'
 }else{
  const base=survival(d,s,game.order,false)
  const hit=r.first.some(x=>x.i===game.pick)
  const names=r.alive.length?rowNames(r.alive):'남은 접시 없음'
  const prev=base.seats.filter(x=>x.then?.length&&!x.now.length)
  const protectedRows=base.seats.filter(x=>x.then?.length&&x.now.length)
  const a=game.counts=firstCounts(r)
  const shown=a.pair||a.rows.slice().sort((x,y)=>y.solo-x.solo).slice(0,2)
  const fact=(a.pair?'둘 다 '+shown[0].sources.length+'곳 언급 · ':'')+'단독 첫 빈 접시 / '+a.total+'가지 순서'
  const compare=r.shift?btn('flipAI',game.flip?'원래 질문으로 되돌리기':esc(r.shift.b.label)+'로 다시 판정','meal-main'):''
  body='<p>'+esc(aiName(r.left[0]))+'만 남기면 · '+esc(names)+'</p>'+
   '<div class="verdict">'+esc(r.first.length?first:'추가로 빈 접시 없음')+' · '+(hit?'예측 적중':'내 예측 '+esc(s.people[game.pick][0]))+'</div>'+
   (game.flip?'<small>질문 변경 전 첫 빈 접시 · '+esc(rowNames(base.first))+'<br>시작부터 미언급 · '+esc(rowNames(r.seats.filter(x=>x.out===0)))+'</small>':'')+
   btn('inspectOdds',esc(fact)+'<br><strong>'+esc(shown.map(x=>x.name+' '+x.solo+'회').join(' · '))+'  〉</strong>','odds')+
   compare+
   '<div class="round-tools">'+btn('shareRound','결과 공유')+btn('play','다시 예측')+btn('roundOrder','주문·정산')+'</div>'+
   '<details><summary>순서와 근거 · 지난주 비교</summary><div class="round-stat">전부 비우려면 최소 '+r.minimum+'곳 제외<br>가장 많이 남기는 AI · '+(r.best.length?esc(aiName(r.best[0].m))+(r.best.length>1?' 외 '+(r.best.length-1)+'곳':'')+' ('+r.best[0].n+'명)':'없음')+'</div>'+
   '<div>제외 순서 · '+esc(r.order.map(aiName).join(' → '))+'</div>'+
   '<div>가장 많이 남기는 AI · '+esc(r.best.map(x=>aiName(x.m)).join(', ')||'없음')+'</div>'+
   (r.shift?'<div>질문 변경 · '+original(r.shift.a,d.week)+' → '+original(r.shift.b,d.week)+'</div>':'')+
   r.seats.map(x=>'<div>'+esc(x.name)+' · '+esc(label(x))+' · '+(x.out===0?'시작부터 없음':x.out?x.out+'번째 제외 때 사라짐':'끝까지 남음')+'<br>'+original(x.t,d.week)+' · '+esc(x.sources.map(aiName).join(', ')||'언급 없음')+'</div>').join('')+
   '<div>원래 질문 · '+esc(d.previous?.week||'이전 주')+' / '+esc(d.week)+'<br>두 주 연속 언급 · '+esc(rowNames(protectedRows))+'<br>지난주에만 언급 · '+esc(rowNames(prev))+'<br>비교 자료 없음 · '+esc(rowNames(base.seats.filter(x=>!x.then)))+'</div>'+
   btn('roundCompare','두 주 교체 실험으로')+'</details>'
 }
 panel.innerHTML='<div role="status">'+body+'</div>'+(done?'<div class="round-end-ref">'+credit+' · '+esc(d.week)+' · '+'<a href="https://www.genrank.com/ko-kr/q/'+esc((game.flip?r.shift.b:source.t).slug)+'" target="_blank" rel="noopener noreferrer">'+esc((game.flip?r.shift.b:source.t).label)+' ↗</a>'+'</div>':evidence)+btn('leaveGame','취향 설정으로','leave-game')
}
function roundEvidence(i){
 const x=game.result.seats.find(x=>x.i===i)
 if(!x)return toast('현재 질문 자료가 없어요.')
 modal(esc(x.name)+'의 접시','<p>'+esc(product(d,s,x.id).label)+' · 남은 언급 '+x.live.length+'곳</p>'+original(x.t,d.week)+'<p>'+esc(x.sources.map(m=>aiName(m)+(game.order.includes(m)?' (제외)':'')).join(' · ')||'언급 없음')+'</p>'+credit)
}

function inspectOdds(){
 const {rows,total,ties,none,pair}=game.counts
 const list=[...new Set([...(pair||[]),...rows])]
 const reason=list.map(x=>{
  const y=rows.find(y=>y!==x&&y.sources.every(m=>x.sources.includes(m)))
  return y?x.name+'의 언급이 다 사라지면 '+y.name+'의 언급도 남지 않아요. 그래서 '+x.name+' 혼자 먼저 빌 수 없어요.':''
 }).find(Boolean)
 modal('누가 혼자 먼저 빌까요?', '<p>'+esc(reason||'각 상품을 언급한 마지막 AI가 빠지는 순간을 비교해요.')+'</p><small>한 곳을 남기는 전체 '+total+'가지 순서 · 공동 첫 탈락 '+ties+'회 · 전원 유지 '+none+'회<br>시작부터 언급이 없는 접시는 제외해요.</small>'+
 list.map(x=>'<section class="proof"><b>'+esc(x.name+' · '+product(d,s,x.id).label)+' · '+x.solo+'회</b><br>'+esc(x.sources.map(aiName).join(', '))+'<br>'+original(x.t,d.week)+(x.example?btn('replayOdds:'+x.i,'이 순서로 확인','green'):'')+'</section>').join('')+credit)
}
function shareRound(){
 const r=game.result
 const snacks=rows=>rows.map(x=>product(d,s,x.id).label).join(', ')||'없음'
 const text=['한입만 · AI 간식 생존 실험',d.week+' 측정',game.flip?'질문 변경 · '+r.shift.b.label:'원래 질문','제외 순서 · '+r.order.map(aiName).join(' → '),'첫 빈 접시 · '+snacks(r.first),aiName(r.left[0])+'만 남기면 · '+snacks(r.alive),'모든 접시가 비려면 최소 '+r.minimum+'곳 제외','단독 첫 빈 접시 / '+game.counts.total+'가지 순서',...game.counts.rows.map(x=>snacks([x])+' '+x.solo+'회'),'공동 '+game.counts.ties+'회 · 전원 유지 '+game.counts.none+'회','출처: GenRank.com','https://snhkkyn.github.io/hanip/?start=survival'].join('\n')
 modal('실험 결과 공유','<p>이름과 가격은 포함하지 않아요.</p><textarea aria-label="실험 결과" rows="9" readonly>'+esc(text)+'</textarea>'+btn('copy','결과 복사','green full'))
}
