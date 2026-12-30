import test from 'node:test'
import {staticSite,site} from './pages.mjs'
import {pageHref} from './public/view.js'
import assert from 'node:assert/strict'
import d from './data.json' with {type:'json'}
import {build,message} from './server.mjs'
import {verified} from './evidence.mjs'
import {migrate,minimum,weekly,initial,setPrice,restorePrices,valid,analyze,solutions,split} from './public/engine.js'
import {view,header,foot,settlement,selectPreference,preferenceRows} from './public/view.js'
import {enough,project,updateWeek} from './refresh.mjs'
const basic=()=>{const s=initial();s.budget=55000;s.people=s.people.map(p=>p.slice(0,3));return s}
test('GitHub Pages의 모든 HTML은 첫 응답에 본문, 출처, 고유 주소와 검색 정보를 포함한다',()=>{
 const files=staticSite()
 const pages=[...files.keys()].filter(k=>k.endsWith('/index.html')||k==='index.html')
 assert.equal(pages.length,31)
 assert.equal(files.size,40)
 assert.ok(files.has('.nojekyll'))
 assert.ok(files.get('share.png').length>1000)
 assert.equal(pageHref('',site.pathname),'/hanip/')
 assert.equal(pageHref('p/pie',site.pathname),'/hanip/p/pie/')
 assert.equal(pageHref('q/example','/'),'/q/example')
 const titles=new Set()
 for(const name of pages){
  const html=files.get(name),url=site.href+name.slice(0,-10)
  titles.add(html.match(/<title>(.*?)<\/title>/)[1])
  assert.ok(html.includes('rel="canonical" href="'+url+'"'))
  assert.ok(html.includes('property="og:url" content="'+url+'"'))
  assert.ok(html.includes('property="og:image" content="'+site.href+'share.png"'))
  assert.ok(files.get('sitemap.xml').includes('<loc>'+url+'</loc>'))
  assert.match(html,/<main[^>]*>[\s\S]*?<h1>/)
  assert.match(html,/출처: GenRank.com/)
  assert.doesNotMatch(html,/noindex|localhost|127\.0\.0\.1|API_KEY|Bearer /i)
  for(const [,ref] of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)){
   assert.ok(ref.startsWith(site.pathname),ref)
   assert.ok(files.has(ref.slice(site.pathname.length)+(ref.endsWith('/')?'index.html':'')),ref)
  }
 }
 assert.equal(titles.size,pages.length)
 assert.ok(files.get('index.html').includes('51,212원'))
 assert.ok(files.get('index.html').includes('src="/hanip/app.js"'))
})
const scenario=(topics,cart,budget=65000,custom={})=>({...basic(),people:topics.map((t,i)=>['팀원'+i,t,i]),cart,budget,custom})
test('샘플을 실제 가격과 언급으로 계산',()=>{
 const s=basic()
 assert.equal(valid(s,d),true)
 const a=analyze(d,s)
 assert.equal(a.total,51212)
 assert.deepEqual(a.assigned,['pie','noodle','drink',null])
 const [best]=solutions(d,s)
 assert.deepEqual(best.remove,[['mix',1]])
 assert.equal(best.count,4)
 assert.equal(best.total,22847)
 assert.deepEqual(s,basic())
 assert.deepEqual(solutions(d,{...s,cart:best.cart}),[])
})
test('두 명 미반영일 때 한 묶음 교체와 전체 조합 비교',()=>{
 const s=basic();delete s.cart.drink
 const [best,swap]=solutions(d,s)
 assert.equal(best.count,4)
 assert.equal(best.total,22847)
 assert.equal(swap.count,3)
 assert.equal(swap.changes,2)
 assert.equal(swap.total,12805)
})
test('여러 명을 한 상품으로 반영',()=>{
 const s=scenario([3,3,3],{mix:1},45000)
 assert.equal(analyze(d,s).count,0)
 const [best]=solutions(d,s)
 assert.equal(best.count,3)
 assert.deepEqual(best.cart,{pod:1})
})
test('같은 취향 8명 중 5명만 받을 때 한 묶음 더 담는다',()=>{
 const s=scenario(Array(8).fill(8),{noodle:1},9600)
 assert.equal(analyze(d,s).count,5)
 const [best]=solutions(d,s)
 assert.equal(best.count,8)
 assert.equal(best.cart.noodle,2)
})
test('수량을 줄여야 할 경우 기존 묶음 중 최대한 보존',()=>{
 const s=scenario([8],{noodle:10},20000)
 assert.equal(solutions(d,s)[0].cart.noodle,4)
})
test('입력한 포장 수량 1, 세 묶음만 살 수 있는 경우',()=>{
 const s=scenario([2,2,2,2],{},3000,{lotus:[1000,1]})
 assert.equal(solutions(d,s)[0].count,3)
})
test('가격 미확인, 빈 바구니와 예산 부족은 제안 제외',()=>{
 for(const s of [scenario([1],{},1200),scenario([0,3],{},1)])assert.equal(solutions(d,s).length,0)
})
test('적합한 상품이 겹치면 다른 상품으로 배정',()=>{
 const s=scenario([0,2,1],{pie:1,bin:1,stick:1},10000,{stick:[1000,1],bin:[1000,1]})
 assert.deepEqual(analyze(d,s).assigned,['pie','bin','stick'])
})
test('나머지와 공용 상품을 포함한 금액 및 수량 보존',()=>{
 for(let n=1;n<=8;n++){
  const s=scenario(Array(n).fill(0),{pie:2,mix:1},99999)
  const {list,extra}=split(d,s)
  assert.equal(list.reduce((x,p)=>x+p.cost,0),13356)
  assert.equal(list.reduce((x,p)=>x+p.units.pie,0),36)
  assert.equal(extra[0].id,'mix')
 }
})
test('공유 입력 검증과 이름 이스케이프',()=>{
 for(const f of [{people:[]},{budget:0},{cart:{stick:0}},{cart:{pie:21}},{cart:{other:1}},{people:[['이름',99,0]]},{custom:{mix:[-10,1]}}])
  assert.ok(!valid({...basic(),...f},d))
 const s=basic();s.people[3][0]='<b>hi</b>'
 assert.ok(!view(d,s).includes('<b>hi</b>'))
 assert.match(foot(d),/출처: .*GenRank.com/)
 assert.ok(header().includes('사용 방법'))
})
test('측정 주차, 질문, 모델 중 하나라도 빠지면 갱신 중지',()=>{
 const r=d.topics.filter(t=>t.slug&&!t.archive).map(t=>({week_start:d.week,question:{slug:t.slug,text:t.q},responses:t.models.map((model_id,i)=>({model_id,status:'ok',entities:t.entities[i].map(name=>({name}))}))}))
 assert.deepEqual(project(d,d.week,r),d)
 assert.throws(()=>project(d,d.week,r.slice(1)))
 assert.throws(()=>project(d,'2026-12-20',r))
 r[0].responses.pop()
 assert.throws(()=>project(d,d.week,r))
})
test('20% 보존과 질문 수 비용',()=>{
 assert.equal(enough([10,100,1000],[3,29,209],9),true)
 for(const left of [[2,29,209],[3,28,209],[3,29,208],[0,0,0]])assert.equal(enough([10,100,1000],left,9),false)
})
test('추천 결과는 작은 조합의 완전 탐색과 같은 최대 인원',()=>{
 for(const topics of [[0,3,4,6,8],[3,3,6,7,8],[7,8,0,0,0]]){
  for(const budget of [4000,6400,12500,19000,30000,54000,75000]){
   const s=scenario(topics,{},budget)
   const choices=d.items.filter(p=>p.price&&topics.some(j=>d.topics[j].hits[p.id]))
   let count=0
   function enumerate(i,cart,total){
    if(i===choices.length){count=Math.max(count,analyze(d,s,cart).count);return}
    const p=choices[i]
    const n=topics.filter(j=>d.topics[j].hits[p.id]).length
    for(let k=0;k<=Math.ceil(n/p.qty)&&total+k*p.price<=budget;k++)
     enumerate(i+1,k?{...cart,[p.id]:k}:cart,total+k*p.price)
   }
   enumerate(0,{},0)
   assert.equal(solutions(d,s)[0]?.count||0,count)
  }
 }
})
test('가격 미확인인 두 사람에게 해당 후보명을 보여 준다',()=>{
 const s=scenario([2,1,12,0],{pie:1,drink:1,pod:1})
 const missing=structuredClone(d)
 for(const p of missing.items)if(['bin','lotus','stick'].includes(p.id))p.price=0
 const html=view(missing,s)
 assert.match(html,/빈츠·로투스·새우깡 가격/)
 assert.match(html,/가격 입력/)
 assert.doesNotMatch(html,/예산 안에 맞는 조합을 찾지 못했어요/)
 s.custom={stick:[1500,1],bin:[2100,2]}
 assert.equal(solutions(missing,s)[0].count,4)
})
test('8명 전원 미반영 및 예산 초과 안내',()=>{
 const s=scenario(Array(8).fill(8),{})
 assert.ok(s.people.every(([name])=>view(d,s).includes(name)))
 assert.match(view(d,{...s,budget:1,cart:{pie:1}}),/예산을/)
})
test('팀원과 바구니 이름 변경 시 상태가 저장 형식을 통과하고 화면에 반영된다',()=>{
 const s=basic()
 s.title='금요일 간식'
 s.people[3][0]='보리'
 const restored=JSON.parse(JSON.stringify(s))
 assert.ok(valid(restored,d))
 const html=view(d,restored)
 assert.match(html,/금요일 간식/)
 assert.match(html,/보리 이름과 취향 수정/)
 assert.match(html,/보리<\/em> 님의 필수/)
 assert.doesNotMatch(html,/지우/)
 assert.equal(solutions(d,restored)[0].count,4)
})
test('생수와 직접 입력한 가격을 음료에 잘못 이관하지 않음',()=>{
 const v=basic();delete v.version;v.people[2][1]=6;v.custom={water:[1000,20]};v.cart={water:2,pie:1}
 const after=migrate(v)
 assert.equal(after.people[2][1],6);assert.deepEqual(after.cart,{water:2,pie:1});assert.deepEqual(after.custom,{water:[1000,20]})
 assert.match(view(d,after),/손님용 생수/)
 assert.ok(valid(after,d))
})
test('원본 응답에 해당 상품이 빠지면 실제 배정이 달라짐',()=>{
 const data=structuredClone(d)
 data.topics[12].entities=data.topics[12].entities.map(()=>[])
 assert.equal(analyze(verified(data),basic()).count,2)
 assert.equal(analyze(verified(d),basic()).count,3)
 assert.deepEqual(verified(d),d)
})
test('같은 팀 전원 반영에 필요한 최소 예산과 판매 단위 보존',()=>{
 const s=basic(),m=minimum(d,s)
 assert.equal(m.total,17613)
 assert.equal(m.count,4)
 assert.equal(minimum(d,scenario([12,9,11],{})).total,5772)
 assert.equal(solutions(d,{...s,cart:{},budget:17612})[0].count,3)
 assert.equal(minimum(d,scenario([2,1],{},1000)),null)
 assert.equal(minimum(d,scenario([2,1],{},1000,{lotus:[4200,50]})).total,5644)
})
test('새 주차만 갱신하고 과거 답변은 주간 변화에서 제외',async()=>{
 const current=structuredClone(d)
 const sunday='2027-01-03',calls=[]
 const get=async path=>{
  calls.push(path)
  if(path.startsWith('/runs'))return {limits:[10,100,1000],remaining:[9,90,950],obj:{runs:[{week_start:sunday,status:'completed'}]}}
  return {obj:{results:d.topics.filter(t=>t.slug&&!t.archive).map(t=>({question:{text:t.q,slug:t.slug},week_start:sunday,responses:t.models.map((model_id,i)=>({model_id,status:'ok',entities:t===d.topics[3]?[]:t.entities[i].map(name=>({name}))}))}))}}
 }
 assert.equal(await updateWeek(current,d.week,get),current)
 assert.equal(calls.length,0)
 const fresh=await updateWeek(current,sunday,get,async ms=>assert.ok(ms>=3000))
 assert.equal(calls.length,2)
 assert.equal(calls[1].split('slugs=')[1].split(',').length,12)
 assert.equal(fresh.topics[11].archive,'2026-10-25')
 const s=basic();s.cart.pod=1
 assert.equal(weekly(fresh,s).before,4)
 assert.equal(weekly(fresh,s).now,3)
 assert.equal(weekly(fresh,s).changes.length,1)
 assert.equal(weekly({...d,previous:null},s),null)
 assert.equal(d.week,'2026-12-27')
})
test('갱신 지연, 빈 결과, 오류, 손상 시 마지막 정상 자료를 표시',async()=>{
 const json=JSON.stringify(d)
 const start=build(json,{})
 for(const state of ['loading','pending','empty','timeout','error']){
  const html=build(json,{state,at:Date.now()}).get('/')
  assert.ok(html.includes(message({state,at:Date.now()})))
  assert.match(html,/51,212원/)
 }
 assert.match(build(json,{state:'loading',at:Date.now()-4000}).get('/'),/늦어지고/)
 assert.match(build('broken').get('/'),/저장한 자료를 열 수 없어요/)
 assert.equal(build(json,{}).get('/'),start.get('/'))
})
test('출처, 주차, 질문별 원본과 내부 링크는 유지하고 참가격 조사 근거를 표시',()=>{
 const pages=build(JSON.stringify(d),{})
 assert.equal(pages.size,31)
 const guide=pages.get('/guide')
 for(const t of d.topics.filter(t=>t.slug)){
  const html=pages.get('/q/'+t.slug)
  for(const page of [html,guide]){
   assert.ok(page.includes('https://www.genrank.com/ko-kr/q/'+t.slug))
   assert.ok(page.includes(t.archive||d.week))
   assert.ok(page.includes(t.q))
  }
  assert.ok(html.includes('GET /api/v2/questions/results'))
 }
 for(const p of d.items){
  const page=pages.get('/p/'+p.id)
  assert.ok(page.includes(p.price?p.survey.count+'건 평균':'직접 입력'))
  assert.doesNotMatch(page,/coupang|ssg\.com|gmarket\.co\.kr|kurly\.com/)
 }
 for(const html of pages.values()){
  assert.match(html,/출처: GenRank.com/)
  assert.doesNotMatch(html,/undefined|GENRANK_API_KEY|KCA_API_KEY|Bearer /)
  for(const [,href] of html.matchAll(/href="(\/[^"]*)"/g))
   assert.ok(pages.has(href)||['/style.css','/logo.svg'].includes(href))
 }
})

test('지난 주 응답이 없는 질문은 0건으로 처리하지 않는다',()=>{
 const s=basic(),diff=weekly(d,s)
 assert.equal(diff.size,4)
 assert.deepEqual(diff.skipped,[])
 assert.deepEqual([diff.before,diff.now],[2,3])
 assert.ok(diff.changes[0].rows.some(r=>r.label==='초코파이'&&r.from===0&&r.to===1))
 const partial=weekly(d,scenario([2,5,6,11,10],{}))
 assert.equal(partial.size,1)
 assert.deepEqual(partial.skipped,['팀원0','팀원1','팀원2','팀원3'])
 assert.equal(d.previous.topics.length,9)
 for(const t of d.previous.topics){
  assert.equal(t.entities.length,6)
  assert.equal(t.models.length,6)
  assert.deepEqual(t.hits,verified(d).previous.topics.find(row=>row.slug===t.slug).hits)
 }
 assert.equal(weekly(d,scenario([11],{drink:1})).size,0)
 const q=build(JSON.stringify(d),{}).get('/q/'+d.topics[0].slug)
 assert.ok(q.includes(d.previous.week))
})
test('실제 API 답변 수와 측정 주차, CSV 연결과 포장 규격',()=>{
 assert.equal(d.topics.flatMap(t=>t.models).length,80)
 assert.equal(d.topics.filter(t=>t.archive).length,1)
 assert.equal(d.topics[11].archive,'2026-10-25')
 assert.equal(d.items.length,11)
 assert.equal(d.priceDate,'2026-11-20')
 assert.deepEqual(d.items.filter(p=>!p.price).map(p=>p.id),['bin','lotus','cookie','hot'])
 assert.deepEqual(d.items.filter(p=>p.price).map(p=>[p.id,p.price,p.survey.count]),[
  ['pie',6678,416],['mix',38407,21],['drink',1924,140],['noodle',4203,311],
  ['pod',10042,156],['stick',1444,431],['water',11028,155]])
 assert.ok(d.items.every(p=>p.qty>0&&(!p.price?!p.survey:Math.round(p.survey.sum/p.survey.count)===p.price)))
 assert.deepEqual(d.topics[11].hits.drink,[0,4,6])
})

test('한 종류에서 둘 이상 선택하거나 잘못된 희망 번호를 저장할 수 없다',()=>{
 const s=basic()
 for(const ids of [[1],[0],[3,4],[7,8],[5,6],[6,9,11],[12,9],[99],[-1]]){
  s.people[0][3]=ids
  assert.equal(valid(s,d),false)
 }
 s.people[0][3]=[3,5,7,12]
 assert.equal(valid(s,d),true)
})
test('한 병만 있다면 필수가 희망보다 먼저 배정되고 정산에도 반영된다',()=>{
 const s=scenario([0,12],{pie:1,drink:1})
 s.people[0][3]=[9]
 const a=analyze(d,s)
 assert.deepEqual(a.assigned,['pie','drink'])
 assert.equal(a.wishes,0)
 const bill=split(d,s)
 assert.equal(bill.list[1].cost,1924)
 assert.equal(bill.list[0].cost,6678)
 assert.match(view(d,s),/정산하기/)
 assert.match(view(d,s),/희망 1개 더 담기/)
 const best=solutions(d,s)[0]
 assert.equal(best.count,2);assert.equal(best.wishes,1)
})
test('필수를 전원 챙길 수 있으면 희망 때문에 포기하지 않는다',()=>{
 const s=scenario([4,6],{},49435)
 s.people[0][3]=[0,12,8]
 s.people[1][3]=[1,9,7]
 const best=solutions(d,s)[0]
 assert.equal(best.count,2)
 assert.equal(best.wishes,0)
 assert.equal(best.total,49435)
 s.cart=best.cart
 assert.deepEqual(solutions(d,s),[])
 assert.match(view(d,s),/정산하기/)
})
test('8명 모두 5종 선택 시 40개의 수량과 원 단위 비용 보존',()=>{
 const s=basic()
 s.people=Array.from({length:8},(_,i)=>['이름'+i,0,i,[3,6,8,12]])
 const plan=solutions(d,s)[0]
 assert.equal(plan.count,8);assert.equal(plan.wishes,32)
 assert.ok(plan.total<=s.budget)
 s.cart=plan.cart
 const {list,extra}=split(d,s)
 assert.equal(extra.length,0)
 assert.equal(list.reduce((n,p)=>n+p.cost,0),plan.total)
 for(const [k,p] of plan.goods.entries()){
  assert.equal(list.reduce((n,row)=>n+(row.units[p.id]||0),0),plan.units[k])
 }
 assert.match(view(d,s),/희망도 32개/)
})
test('희망을 포함한 조합이 작은 전체 탐색과 일치',()=>{
 const s=scenario([0,3,1],{},25000)
 s.people[0][3]=[3,6];s.people[1][3]=[1];s.people[2][3]=[5]
 const all=['pie','stick','pod','water']
 for(const budget of [1250,1260,2520,4200,10500,13000,16000,24000,50000]){
  s.budget=budget
  let optimum=0
  for(let mask=1;mask<2**all.length;mask++)for(let sticks=1;sticks<=3;sticks++){
   const cart=Object.fromEntries(all.flatMap((id,i)=>mask&(1<<i)?[[id,id==='stick'?sticks:1]]:[]))
   const a=analyze(d,s,cart)
   if(a.total<=budget)optimum=Math.max(optimum,a.count*100+a.wishes)
  }
  const result=solutions(d,s)[0]
  assert.equal(result?result.count*100+result.wishes:0,optimum)
 }
})

test('10만 원 4인 예시에서 필수와 희망을 추가로 챙긴다',()=>{
 const s=initial(),a=analyze(d,s),best=solutions(d,s)[0]
 assert.equal(s.budget,100000)
 assert.equal(s.budget/s.people.length,25000)
 assert.deepEqual([a.count,a.wishes,a.wanted],[3,2,4])
 assert.equal(best.count,4)
 assert.equal(best.wishes,3)
 setPrice(s,'bin',4200,24)
 assert.equal(solutions(d,s)[0].wishes,4)
 assert.ok(best.total<=s.budget)
 assert.match(view(d,s),/100,000원/)
})
test('편집창에서 다섯 줄과 질문 13개를 한 번에 제공한다',()=>{
 const html=preferenceRows(d)
 assert.equal(html.match(/class="flavor-row"/g).length,5)
 assert.equal(html.match(/data-pick="/g).length,13)
 assert.equal(html.match(/data-star="/g).length,5)
 for(const [index,q] of d.topics.entries()){
  assert.ok(html.includes('data-pick="'+index+'"'))
  assert.ok(html.includes('aria-label="'+q.label+'"'))
 }
})
test('같은 줄의 선택 교체, 별표 변경, 재선택으로 해제해도 원본은 유지된다',()=>{
 const original=[0,3,6],pick=(items,id,star=false)=>selectPreference(d.topics,items,id,star)
 assert.deepEqual(pick([],2),[2])
 assert.deepEqual(pick(original,2),[2,3,6])
 assert.deepEqual(pick(original,4),[0,4,6])
 assert.deepEqual(pick(original,6,true),[6,0,3])
 assert.deepEqual(pick(original,3),[0,6])
 assert.deepEqual(pick(original,0),[3,6])
 assert.deepEqual(pick([2],2),[])
 assert.deepEqual(original,[0,3,6])
})
test('정산 내역은 구매 링크 없이 배정 상품과 공용을 포함한 상품별 금액을 제공한다',()=>{
 const s=scenario([0,0],Object.fromEntries(d.items.map(p=>[p.id,1])))
 for(const p of d.items.filter(p=>!p.price))setPrice(s,p.id,3000,p.qty)
 const {text,lines,total}=settlement(d,s)
 assert.equal(lines.at(-1)[0],'공용')
 for(const [name,cost,units] of lines)assert.ok(text.includes(name+' '+cost+' · '+units))
 assert.equal(total,analyze(d,s).total)
 assert.doesNotMatch(text,/https?:\/\/|쿠팡|구매처/)
 assert.equal(text.split('상품별 금액\n')[1].split('\n').length,d.items.length)
 for(const p of d.items){
  assert.ok(text.includes(p.name+' · '))
 }
 assert.doesNotMatch(text,/&amp;|직접 수정/)
 assert.equal(settlement(d,{...s,cart:{}}).text,'')
})
test('정산 내역에 수정한 묶음 수량과 단가, 낱개 수량을 반영한다',()=>{
 const s=scenario([0,1],{pie:2,drink:3},55000,{pie:[3500,12],drink:[1000,1]})
 const {text}=settlement(d,s)
 assert.ok(text.startsWith(s.title+' · 정산 내역\n'))
 assert.ok(text.includes('예상 합계 10,000원'))
 assert.ok(text.includes('12개 × 2묶음 · 7,000원'))
 assert.ok(text.includes('3병 · 3,000원'))
 assert.doesNotMatch(text,/참가격/)
 assert.doesNotMatch(text,/https?:\/\//)
})
test('같은 상품을 둘이 나누면 상품별 금액은 한 번만 넣고 배정이 없는 사람도 표시한다',()=>{
 const s=scenario([0,0,0],{pie:1},55000,{pie:[1001,2]})
 const {text,lines}=settlement(d,s)
 assert.equal(lines.filter(r=>r[2]==='초코파이 1개').length,2)
 assert.match(text,/0원 · 배정 없음/)
 assert.equal(text.split('오리온 초코파이 · ').length-1,1)
 assert.equal(lines.reduce((sum,r)=>sum+parseInt(r[1]),0),1001)
})
test('참가격이 없는 품목은 직접 입력해야 계산하고 참가격 복원으로 지워지지 않는다',()=>{
 const s=scenario([2,10],{})
 assert.equal(solutions(d,s).length,0)
 for(const p of d.items.filter(p=>!p.price)){
  assert.equal(valid({...s,cart:{[p.id]:1}},d),false)
  assert.equal(valid({...s,custom:{[p.id]:[0,p.qty]}},d),false)
 }
 setPrice(s,'hot',5000,5);setPrice(s,'bin',2800,12)
 assert.ok(valid(s,d))
 assert.equal(analyze(d,s).count,2)
 assert.equal(analyze(d,s).total,7800)
 setPrice(s,'pie',6000,18)
 restorePrices(s,d)
 assert.deepEqual(s.custom,{hot:[5000,5],bin:[2800,12]})
 assert.equal(analyze(d,s).total,7800+6678)
})
test('예전 바구니의 미입력 상품은 묶음 수를 보관하고 가격을 받으면 다시 담는다',()=>{
 const saved=scenario([2,10],{bin:2,hot:1},100000,{hot:[5100,5]})
 const s=migrate(saved,d)
 assert.ok(valid(s,d))
 assert.deepEqual(s.pending,{bin:2})
 assert.match(view(d,s),/빈츠 2묶음 가격 입력/)
 assert.equal(analyze(d,s).total,5100)
 setPrice(s,'bin',3000,24)
 assert.ok(valid(s,d))
 assert.deepEqual(s.cart,saved.cart)
 assert.equal(analyze(d,s).total,11100)
})
