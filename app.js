import {initial,valid,analyze,products,solutions,missingPrices,migrate,setPrice,restorePrices,match,weekly,minimum,picks} from './engine.js'
import {icon,art,avatar,animals} from './art.js'
import {view,esc,money,settlement,original,proof,btn,product,categories,selectPreference,preferenceRows,appRoot,pageHref} from './view.js'
const $=q=>document.querySelector(q),main=$('main'),dialog=$('dialog')
const d=JSON.parse($('#dataset').textContent)
let s=initial(),historyStack=[],timer
function toast(t){
 const bar=$('#notice')
 bar.textContent=t;bar.hidden=false;clearTimeout(timer)
 timer=setTimeout(()=>bar.hidden=true,3500)
}
function render(){main.innerHTML=view(d,s,historyStack.length>0)}
function restore(){
 s=initial();historyStack=[]
 try{
  const saved=location.hash?decodeURIComponent(location.hash.slice(1)):(localStorage.getItem('hanip-v3')||localStorage.getItem('hanip-v2')||localStorage.getItem('hanip-v1'))
  if(saved){
   const obj=migrate(JSON.parse(saved),d)
   if(!valid(obj,d))throw Error()
   s=obj
   if(location.hash)toast('공유받은 바구니를 열었어요. 수정하면 이 기기에 저장돼요.')
  }
 }catch{toast('저장된 바구니를 열 수 없어 예시를 보여드려요.')}
 render()
}
restore()
window.addEventListener('hashchange',restore)
function change(update,msg){
 const next=structuredClone(s)
 update(next)
 if(!valid(next,d)){toast('이름, 가격, 묶음 수를 확인해 주세요.');return}
 historyStack.push(s);if(historyStack.length>30)historyStack.shift()
 s=next;save(msg)
}
function save(msg){
 dialog.close()
 if(location.hash)history.replaceState(null,'',appRoot)
 try{localStorage.setItem('hanip-v3',JSON.stringify(s))}catch{msg='이 기기에는 변경 내용을 저장할 수 없어요.'}
 render();if(msg)toast(msg)
}
function modal(title,body){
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
const note='<p class="note">출처: GenRank.com · API 답변에서 상품명이 언급된 곳을 셉니다. 언급이 구매 추천이나 품질을 보장하지 않아요.</p>'
const model=m=>({'anthropic/claude-haiku-5.5':'Claude','google/gemini-3.5-flash-lite':'Gemini','openai/gpt-6-luna':'ChatGPT','serpapi/google-ai-mode':'구글 AI 모드','serpapi/bing-copilot':'Bing Copilot','google/gemini-3.6-flash':'Gemini','serpapi/google-ai-overview':'구글 AI 개요','serpapi/naver-ai-mode':'네이버 AI탭','serpapi/naver-ai-overview':'네이버 AI 브리핑'}[m]||m)
const source=t=>'<p>출처: GenRank.com</p>'+proof(d,t)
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
  <p class="pref-help">종류별로 하나씩 골라요. 별표를 누르면 필수가 바뀌어요.</p>
  <div class="flavors">${preferenceRows(d)}</div>
  <div class="pick-info"><span>출처: GenRank.com</span><button type="button" aria-expanded="false" aria-controls="evidence-more">API 근거 ${icon('right')}</button></div>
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
  change(v=>{v.people[i]=[username,selection[0],+data.get('animal'),selection.slice(1)]})
 }
 paint()
}
function evidence(k){
 if(d.topics[s.people[k][1]].pending)return member(k)
 const a=analyze(d,s),[name,j]=s.people[k],t=d.topics[j]
 const rows=products(d,s).filter(x=>match(t,x.id))
 modal(name+' 님의 '+t.label,source(t)+'<h3>'+(a.assigned[k]?product(d,s,a.assigned[k]).label+' 배정':rows.some(p=>s.cart[p.id])?'나눌 수량이 부족해요':'바구니에 맞는 상품이 없어요')+'</h3>'+rows.map(p=>btn('item:'+p.id,art(p.id)+'<span><b>'+p.label+(s.cart[p.id]?' · 담김':'')+'</b><small>'+hit(t,p.id)+'</small></span>'+icon('right'),'line')).join('')+note+btn('person:'+k,'취향 수정','pale full'))
}
function item(id){
 const p=product(d,s,id),inCart=s.cart[id],base=d.items.find(x=>x.id===id)
 const evidence=d.topics.filter(t=>t.hits[id]).map(t=>'<div class="row"><b>'+t.label+'</b> · '+proof(d,t)+'<small>'+hit(t,id)+'</small></div>').join('')
 const details=base.price?
  '<p>'+esc(base.spec)+' · '+base.qty+base.unit+' 기준 '+money(base.price)+'</p><p class="note">한국소비자원 참가격 · '+d.priceDate+' 조사<br>판매가격 '+base.survey.count+'건의 단순 평균이에요.</p>':
  '<p>'+esc(base.spec)+'</p><p class="note">'+(p.manual?'직접 입력한 가격으로 계산해요.':'일치하는 참가격 자료가 없어요. 한 묶음 가격과 수량을 입력하면 추천과 정산에 반영돼요.')+'</p>'
 modal(p.name,'<div class="hero">'+art(id)+'</div>'+details+(p.manual?'<p>직접 입력 · '+p.qty+p.unit+' / '+money(p.price)+'</p>':'')+
 (p.price?btn('add:'+id,inCart?'한 묶음 더 담기':'한 묶음 담기','green full'):'')+btn('price:'+id,'가격과 포장 수량 입력',p.price?'pale full':'green full')+(p.manual?btn('revert:'+id,'직접 입력 취소'+(!base.price&&inCart?' 및 바구니에서 빼기':''),'bad full'):'')+
 ('<h3>AI 답변에서 언급한 상품</h3>'+evidence+note+'<p>AI 답변의 상품명을 기준으로 판매 규격을 연결했어요. 해당 묶음이 직접 언급된 것은 아닐 수 있어요.</p><a href="'+pageHref('p/'+id)+'" target="_blank" rel="noopener">상품 근거 페이지 ↗</a>'))
}
function catalog(){
 modal('상품 담기','<p>참가격 조사 평균을 사용해요. 가격이 없는 상품은 직접 입력하면 담을 수 있어요.</p>'+products(d,s).map(p=>'<div class="choice">'+btn('item:'+p.id,art(p.id)+'<span><b>'+p.label+'</b><small>'+(p.price?p.qty+p.unit+' · '+money(p.price)+(p.manual?' *':''):'가격 입력 필요')+'</small></span>','line')+btn((p.price?'add:':'price:')+p.id,p.price?icon('plus'):'입력','pale',p.label+(p.price?' 추가':' 가격 입력'))+'</div>').join('')+note)
}
function gaps(){
 const a=analyze(d,s)
 const missing=missingPrices(d,s)
 if(missing.length){
  const sections=missing.map(({name,j,items})=>{
   const t=d.topics[j]
   return '<h3>'+esc(name)+' · '+t.label+'</h3>'+proof(d,t)+items.map(p=>btn('price:'+p.id,art(p.id)+'<span><b>'+p.label+'</b><small>'+hit(t,p.id)+'</small></span>입력'+icon('right'),'line')).join('')
  })
  modal('가격이 필요한 간식','<p>아직 참고가가 없는 상품이에요. 살 곳의 한 묶음 가격과 수량을 입력해 주세요.</p>'+sections.join('')+note+btn('budget','예산 바꾸기','pale full'))
  return
 }
 modal('조합을 찾지 못했어요',alternative()+'<p>현재 예산으로 더 많은 취향을 담기 어려워요. 이름을 누르면 해당 상품과 가격 입력 방법을 볼 수 있어요.</p>'+s.people.map(([name,j],k)=>a.assigned[k]?'':btn('why:'+k,esc(name)+' · '+d.topics[j].label+icon('right'),'line')).join('')+btn('budget','예산 바꾸기','green full')+btn('catalog','상품 확인하기','pale full'))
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
  return `<section class="option"><h3>${i?'한 묶음만 교체':'필수 반영'} · ${a.count}명 → ${o.count}명</h3>${o.wanted?'<p class="reward">희망 '+a.wishes+'개 → '+o.wishes+'개 · '+(o.total===a.total?'금액 동일':money(Math.abs(o.total-a.total))+(o.total>a.total?' 추가':' 절약'))+'</p>':''}${o.remove.length?'<p class="red">빼기　'+parts(o.remove)+'</p>':''}${o.add.length?'<p class="positive">담기　'+parts(o.add)+'</p>':''}<strong>${money(a.total)} → ${money(o.total)}</strong>${people?'<p class="credit">출처: GenRank.com</p>'+people:''}${btn('apply:'+i,'이 조합으로 변경','green full')}</section>`
 }).join('')+alternative(opts[0])+(missingPrices(d,s).length?btn('gaps','다른 팀원의 간식 가격 입력','pale full'):'')+note+'<p>필수를 받는 인원을 먼저 늘리고, 같은 인원이면 희망을 더 많이 담아요. 그다음 기존 배정과 변경 수를 고려해요.</p>')
}
function prices(){
 const a=analyze(d,s)
 const fields=a.goods.map(p=>'<section class="price-line"><div><b>'+p.label+'</b><small>'+s.cart[p.id]+'묶음 · '+(p.manual?'직접 입력':'참가격 평균')+'</small></div>'+field(p.id+'price','묶음 가격(원)',p.price,999999,true)+field(p.id+'qty','수량('+p.unit+')',p.qty,2000,true)+'</section>').join('')
 form('실제 구매가로 계산하기','<p>한 묶음의 가격과 낱개 수를 적어 주세요. 수량은 나눠 먹을 수 있는 단위로 입력하세요.</p>'+fields+'<div class="recalc" aria-live="polite"></div>',entries=>change(v=>{
  for(const p of a.goods){
   const price=+entries[p.id+'price'],qty=+entries[p.id+'qty']
   if(p.price!==price||p.qty!==qty)v.custom[p.id]=[price,qty]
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
 const {lines,total,text}=settlement(d,s)
 modal('나누고 정산하기','<p>상품마다 취향이 맞는 사람끼리 나눈 예시예요. 주인이 없는 상품은 공용으로 남겨요.</p>'+lines.map(([name,cost,units])=>'<div class="row"><b>'+esc(name)+'</b><strong>'+cost+'</strong><small>'+esc(units)+'</small></div>').join('')+'<h3>총 '+money(total)+'</h3>'+btn('copy','정산 내역 복사','green full')+'<small>사람별 분담금과 상품별 수량·금액을 복사해요.</small><textarea hidden aria-label="정산 내역" data-settlement></textarea>')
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
 const summary=diff?'<p>같은 바구니에서 필수 질문에 두 주차 모두 응답이 있는 '+diff.size+'명을 비교했어요.</p><h3>'+diff.week+' → '+d.week+'</h3><p>'+(diff.size?'취향 반영 '+diff.before+'명 → '+diff.now+'명':'비교할 팀원이 없어요.')+'</p>'+(diff.skipped.length?'<p class="note">비교 제외 · '+diff.skipped.map(esc).join(', ')+'<br>지난주 자료가 없거나 지난 측정 질문을 선택했어요.</p>':''):
  '<p>비교할 이전 주차가 아직 없어요. 각 질문의 날짜와 현재 배정을 확인하세요.</p>'
 const changes=diff?.size?diff.changes.map(({name,j,rows})=>'<div class="row"><b>'+esc(name)+' · '+d.topics[j].label+'</b> '+proof(d,d.topics[j])+'<small>'+rows.map(r=>r.label+' '+r.from+'곳 → '+r.to+'곳').join(' · ')+'</small></div>').join('')||'<p>팀원의 취향에 연결된 언급과 배정이 같아요.</p>':''
 const rows=a.slots.map(({j,id,person:k,must})=>{
  const name=s.people[k][0]+(must?' · 필수':' · 희망'),t=d.topics[j]
  const desc=id?product(d,s,id).label+' · '+hit(t,id):'미반영'
  return '<div class="row"><b>'+esc(name)+' · '+t.label+'</b> '+proof(d,t)+'<small>'+desc+'</small></div>'
 }).join('')
 modal('우리 팀의 주간 변화',summary+changes+'<h3>현재 배정</h3>'+rows+(solutions(d,s).length?btn('solve','추천 조합 보기','green full'):'')+note)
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
 if(writeTeams([{week:d.week,basket:s},...list].slice(0,5)))library()
}
function loadTeam(i,onlyTeam){
 const entry=readTeams()[i]
 if(!entry)return library()
 change(v=>{Object.assign(v,structuredClone(entry.basket));if(onlyTeam){v.cart={};v.custom={};v.pending={}}},'현재 주차와 가격으로 다시 계산했어요.')
}
function library(){
 const list=readTeams()
 const entries=list.map(({week,basket},i)=>'<div class="row"><b>'+esc(basket.title)+'</b><small>'+esc(week)+' 주차 · '+money(basket.budget)+'</small><p>'+basket.people.map(p=>esc(p[0])).join(' · ')+'</p><div class="tools">'+btn('load:'+i,'전체 열기','pale')+btn('team:'+i,'팀과 예산만','pale')+btn('forget:'+i,'목록에서 삭제','quiet')+'</div></div>').join('')
 modal('내 팀','<p>이 기기에 최근 5개까지 보관해요. 다시 열면 최신 확정 주차로 계산해요. 직접 입력한 가격은 전체 열기에서만 유지돼요.</p>'+btn('bookmark','현재 팀과 바구니 보관','green full')+'<h3>보관한 바구니</h3>'+(entries||'<p>아직 보관한 팀이 없어요.</p>')+btn('week','이번 주 근거 확인','quiet full'))
}
function share(){
 modal('바구니 공유하기','<p>링크에 팀원 이름, 취향, 바구니와 직접 입력한 가격이 포함돼요. 공유한 시점의 사본이 열립니다.</p><p>로컬 주소로 공유하면 같은 컴퓨터에서만 열려요.</p><textarea readonly aria-label="공유 링크"></textarea>'+btn('copy',icon('link')+'링크 복사','green full'))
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
 const actions={
 prices,defaults:()=>change(v=>restorePrices(v,d)),dismiss:()=>change(v=>delete v.pending[id]),week:showWeek,library,bookmark,cheapest,load:()=>loadTeam(i,false),team:()=>loadTeam(i,true),
 forget:()=>{const entries=readTeams();entries.splice(i,1);if(writeTeams(entries))library()},
 close:()=>dialog.close(),catalog,solve,gaps,share,copy,split:bill,
 undo:()=>{s=historyStack.pop();save('직전 변경을 취소했어요.')},
 help:()=>modal('한입만 사용 방법','<h3>1. 이름과 취향을 바꿔요</h3><p>처음 고른 간식은 필수, 다른 종류는 희망이에요. 별표로 필수를 바꾸고 선택한 항목을 다시 누르면 취소돼요.</p><h3>2. 예산을 정하고 상품을 담아요</h3><p>간식 목록에서 가격이 없는 상품은 직접 입력해 담으세요. 합계 옆 가격 수정에서 구매가와 포장 수량을 바꿀 수 있어요. 수량은 묶음 기준이고 *는 직접 입력한 값이에요.</p><h3>3. 빠진 사람이 있는지 확인해요</h3><p>팀원 이름을 누르면 근거가 나와요. 조합을 적용한 뒤 정산 화면에서 사람별 분담금과 상품별 금액을 복사하세요.</p>'+btn('basis','취향 반영 기준','pale full')+btn('reset','예시로 초기화','quiet full')),
 basis:()=>modal('취향 반영 기준','<p>필수는 한 사람당 하나이고, 다른 종류에서 고른 희망은 여유가 있을 때 추가해요. 팀원이 고른 질문에 대한 AI 답변에서 언급된 상품이 바구니에 있고, 그중 한 개 이상을 배정할 수 있으면 반영으로 표시해요.</p><p>사람마다 한 개씩 먼저 배정해 최대한 많이 챙겨요. 같은 상품의 남은 수량은 정산할 때 나눠요.</p>'+note+d.topics.filter(t=>!t.pending).map(t=>'<div class="row"><b>'+t.label+'</b> · '+proof(d,t)+'</div>').join('')),
 reset:()=>modal('예시로 초기화할까요?','<p>바구니와 팀원, 직접 입력한 가격을 처음 상태로 되돌려요.</p>'+btn('clear','초기화','green full')+btn('close','취소','full')),
 clear:()=>{historyStack.push(s);s=initial();save()},
 title:()=>form('바구니 이름',field('title','이름',s.title,26),o=>change(v=>v.title=o.title)),
 budget:()=>{
  form('우리 예산',field('budget','총 예산 (원)',s.budget,9999999,true)+'<p class="per-person"></p>'+btn('example','예시 예산 100,000원','pale'),o=>change(v=>v.budget=+o.budget))
  const input=$('input[name=budget]')
  input.oninput=()=>$('.per-person').textContent=input.validity.valid?s.people.length+'명 · 1인당 약 '+money(Math.round(input.value/s.people.length)):'예산을 입력해 주세요.'
  input.oninput()
 },
 example:()=>{const input=$('input[name=budget]');input.value=100000;input.oninput()},
 person:()=>member(i),new:()=>member(s.people.length),del:()=>change(v=>v.people.splice(i,1)),
 why:()=>evidence(i),item:()=>item(id),
 price:()=>{const p=product(d,s,id);form(p.label,'<p>'+esc(p.spec)+(s.pending?.[id]?' · 기존 '+s.pending[id]+'묶음':'')+'</p>'+field('price','한 묶음 가격 (원)',p.price,999999,true)+field('qty','묶음당 수량 ('+p.unit+')',p.qty,2000,true),o=>change(v=>setPrice(v,id,+o.price,+o.qty)),s.cart[id]?'변경하기':'저장하고 담기')},
 revert:()=>change(v=>{delete v.custom[id];if(!d.items.find(p=>p.id===id).price)delete v.cart[id]}),
 add:()=>s.cart[id]>=20?modal('수량 제한','<p>상품마다 최대 20묶음까지 담을 수 있어요.</p>'):change(v=>v.cart[id]=(v.cart[id]||0)+1),
 sub:()=>change(v=>{if(!--v.cart[id])delete v.cart[id]}),
 apply:()=>change(v=>v.cart=solutions(d,s)[i].cart,'바구니를 변경했어요.')
 }
 actions[a]?.()
})
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()})
