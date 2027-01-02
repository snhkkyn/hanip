import test from 'node:test'
import {cardFacts,cardSVG} from './public/card.js'
import {stability,savedComparison} from './public/engine.js'
import {fortnight} from './public/engine.js'
import {weekPanel} from './public/view.js'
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
 assert.equal(files.size,46)
 for(const image of ['friends','friends2','oak','snacks','icons']){
  assert.equal(files.get(image+'.webp').toString('ascii',8,12),'WEBP')
 }
 for(const ref of files.get('style.css').toString().matchAll(/url\(([\w.-]+\.webp)\)/g))assert.ok(files.has(ref[1]))
 assert.ok(files.has('card.js'))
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
   assert.ok(files.has(ref.slice(site.pathname.length).split('?')[0]+(ref.endsWith('/')?'index.html':'')),ref)
  }
 }
 assert.equal(titles.size,pages.length)
 assert.ok(files.get('index.html').includes('22,847원'))
 const version=files.get('index.html').match(/src="\/hanip\/app\.js(\?v=[a-f0-9]{12})"/)[1]
 assert.ok(files.get('index.html').includes('style.css'+version))
 for(const [name,src] of files)if(name.endsWith('.js')){
  for(const [,ref] of String(src).matchAll(/from\s*['"](\.\/[^'"]+)['"]/g))assert.ok(ref.endsWith(version),ref)
 }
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
 assert.match(html,/보리<\/em> · 필수 간식 누락/)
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
  assert.match(html,/22,847원/)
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

test('한 묶음 교체로도 지난주에 빠지는 사람과 두 주 후보를 구분한다',()=>{
 const s=initial(),snapshot=structuredClone(s),r=fortnight(d,s,true)
 assert.equal(r.status,'price')
 assert.deepEqual([r.before.count,r.now.count,r.single.before.count,r.single.now.count],[2,3,3,4])
 assert.equal(r.single.before.assigned[0],null)
 assert.equal(r.single.now.total,22847)
 assert.equal(r.plan.total,16169)
 assert.deepEqual(r.unpriced.map(p=>p.id).sort(),['bin','cookie'])
 const html=weekPanel(d,s,r)
 assert.match(html,/가격 미확정/)
 assert.match(html,/민지 님의 필수가 빠져요/)
 assert.match(html,/두 주 모두 언급된 <b>빈츠/)
 assert.doesNotMatch(html,/data-do="keepPair"/)
 assert.deepEqual(s,snapshot)
})

test('예시와 실제 입력에 따라 합계와 예산 판정이 달라진다',()=>{
 const s=initial()
 s.custom.bin=[4200,24];s.binExample=true
 const r=fortnight(d,s,true)
 assert.equal(r.status,'ready')
 assert.deepEqual(r.plan.cart,{bin:1,pod:1,noodle:1,drink:1})
 assert.deepEqual([r.plan.before.count,r.plan.now.count,r.plan.now.wishes],[4,4,3])
 assert.match(weekPanel(d,s,r),/예시 가격으로 조합 적용/)
 s.cart=r.plan.cart
 assert.ok(valid(s,d)&&fortnight(d,s).both)
 assert.equal(settlement(d,s).total,20369)
 assert.match(settlement(d,s).text,/빈츠는 예시 가격/)
 assert.match(settlement(d,s).text,/두 주 모두 4명의 필수 취향 반영 · 2026-12-20 \/ 2026-12-27/)
 setPrice(s,'bin',5000,24)
 assert.equal(s.binExample,undefined)
 assert.doesNotMatch(settlement(d,s).text,/예시 가격/)
 s.budget=21168
 const over=fortnight(d,s)
 assert.equal(over.status,'over')
 assert.match(weekPanel(d,s,over),/예산보다 1원/)
 assert.doesNotMatch(weekPanel(d,s,over),/data-do="keepPair"/)
 s.budget++
 assert.equal(fortnight(d,s).status,'ready')
})

test('같은 주에는 한 봉을 중복 배정하지 않고 두 주의 수량을 더하지 않는다',()=>{
 const s=scenario([0,0],{},5000,{bin:[2300,1]})
 const r=fortnight(d,s)
 assert.equal(r.plan.total,4600)
 assert.deepEqual(r.plan.cart,{bin:2})
 s.custom.bin[1]=2
 assert.deepEqual(fortnight(d,s).plan.cart,{bin:1})
 s.custom.cookie=[1200,2]
 assert.deepEqual(fortnight(d,s).plan.cart,{cookie:1})
})

test('연속 주차, 양쪽의 같은 질문과 응답이 있을 때만 두 주를 비교한다',()=>{
 const s=initial()
 for(const previous of [null,{...d.previous,week:d.week},{...d.previous,week:'2026-12-13'}]){
  assert.equal(fortnight({...d,previous},s).status,'gap')
 }
 assert.deepEqual(fortnight(d,scenario([2,5,6,11],{})).skipped,['팀원0','팀원1','팀원2','팀원3'])
 for(const change of [{q:'바뀐 질문'},{models:[]},{pending:true},{archive:d.week}]){
  const v=structuredClone(d)
  Object.assign(v.topics[0],change)
  assert.deepEqual(fortnight(v,s),{status:'missing',skipped:['민지']})
  assert.equal(weekly(v,s).size,3)
 }
 const v=structuredClone(d)
 v.topics[0].hits={}
 assert.equal(fortnight(v,s).status,'none')
})

test('두 주에 다른 상품으로 배정되는 경우도 후보를 놓치지 않는다',()=>{
 const v=structuredClone(d)
 v.topics[0].hits={pie:[0]}
 v.previous.topics.find(t=>t.slug===v.topics[0].slug).hits={bin:[0]}
 const r=fortnight(v,scenario([0],{},12000,{bin:[3000,1]}))
 assert.deepEqual(r.plan.cart,{bin:1,pie:1})
 assert.equal(r.plan.before.assigned[0],'bin')
 assert.equal(r.plan.now.assigned[0],'pie')
})

test('두 주 최소금액을 작은 바구니 전수 비교로 검산한다',()=>{
 const v=structuredClone(d)
 const ids=['bin','cookie','pie']
 for(const j of [0,1]){
  v.topics[j].hits=j?{pie:[0],cookie:[1]}:{bin:[0],cookie:[1]}
  v.previous.topics.find(t=>t.slug===v.topics[j].slug).hits=j?{bin:[0],cookie:[1]}:{pie:[0],bin:[1]}
 }
 for(const qty of [1,2,3])for(const team of [[0],[0,1],[0,0,1],[0,1,1,1]]){
  const s=scenario(team,{},15000,{bin:[3800,qty],cookie:[2000,1],pie:[4200,2]})
  let min=Infinity
  const bound=team.length+1
  for(let k=1;k<bound**3;k++){
   const cart=Object.fromEntries(ids.map((id,i)=>[id,Math.floor(k/bound**i)%bound]).filter(x=>x[1]))
   const a=weekly(v,{...s,cart})
   if(a.before===team.length&&a.now===team.length)min=Math.min(min,analyze(v,s,cart).total)
  }
  assert.equal(fortnight(v,s).plan.total,min)
 }
})

test('첫 HTML과 두 주의 팀원별 근거에서 GenRank 질문으로 직접 이동한다',()=>{
 const s=initial(),r=fortnight(d,s,true)
 const html=weekPanel(d,s,r)
 const home=build().get('/')
 assert.match(home,/최근 조합 찾기/)
 for(const [,j] of s.people){
  const href='href="https://www.genrank.com/ko-kr/q/'+d.topics[j].slug+'"'
  assert.ok(home.includes(href)&&html.includes(href))
 }
 assert.match(html,/2026-12-20 → 2026-12-27/)
 assert.match(html,/API 근거 보기/)
})

test('같은 인원수라도 다른 사람이면 두 주 연속으로 세지 않는다',()=>{
 const left={assigned:['pie','mix',null,null]}
 const right={assigned:[null,null,'pod','pie']}
 assert.deepEqual(stability(left,right),{weeks:[1,1,1,1],both:0,once:4,neither:0})
 const other={assigned:['bin',null,'mix',null]}
 assert.deepEqual(stability(left,other),{weeks:[2,1,1,0],both:1,once:2,neither:1})
})

test('닉네임이 같아도 각 배정과 두 주 연속 반영 결과를 분리한다',()=>{
 const s=initial()
 s.people.forEach(p=>p[0]='친구')
 const r=fortnight(d,s,true)
 assert.deepEqual(r.stability,{both:2,once:1,neither:1,weeks:[1,2,2,0]})
 assert.equal(r.single.stability.both,3)
 assert.equal(r.plan.stability.both,4)
 const html=weekPanel(d,s,r)
 assert.match(html,/누가 두 주 모두 받나요/)
 assert.match(html,/한 주만 충족/)
 assert.match(html,/두 주 모두 미반영/)
 assert.match(html,/결과 카드 공유/)
})

test('카드에는 실제 집계와 질문별 근거만 포함하고 이름과 직접 입력값은 제외한다',()=>{
 const s=initial()
 s.title='고유한 바구니 <script>'
 s.people[0][0]='숨길이름'
 s.custom.bin=[93271,24]
 const r=fortnight(d,s,true)
 const facts=cardFacts(d,s,r)
 const svg=cardSVG(facts)
 assert.deepEqual(facts.rows.map(row=>row[1]),[2,3,4])
 assert.match(svg,/예산 초과/)
 assert.match(svg,/1080" height="1350/)
 assert.match(svg,/0\/6곳 → 1\/6곳/)
 assert.match(svg,/5\/6곳 → 6\/6곳/)
 assert.match(svg,/출처: GenRank.com/)
 assert.match(svg,/2026-12-20  →  2026-12-27/)
 assert.doesNotMatch(svg,/고유한|<script|숨길이름|준호|수아|지우|93,?271|location|href=/)
 assert.equal(cardFacts(d,s,{status:'gap'}),null)
 assert.doesNotMatch(view({...d,previous:null},s),/data-do="card"/)
})

test('변경 전후와 미확정 후보를 구분하고 적용된 바구니의 수치만 요약한다',()=>{
 const s=initial()
 assert.match(cardSVG(cardFacts(d,s,fortnight(d,s,true))),/가격 미확정/)
 s.custom.bin=[4200,24];s.binExample=true
 const result=fortnight(d,s,true)
 const after={...s,cart:result.plan.cart}
 const r=fortnight(d,after,true)
 const f=cardFacts(d,after,r,{basket:s,result})
 assert.equal(f.both,4)
 assert.deepEqual(f.rows,[['변경 전 주문표',2],['한 묶음 교체',3],['변경 후 · 예시 가격',4]])
 assert.equal(cardFacts(d,after,r).comparison,false)
 assert.doesNotMatch(cardSVG(f),/4,?200|20,?369/)
})

test('내 팀은 과거에 저장한 안정성 수치가 있을 때만 차이를 낸다',()=>{
 const s=initial()
 for(const record of [{week:d.week,both:1},{week:'2026-12-20'},{week:'2026-12-20',both:7}]){
  assert.equal(savedComparison(d,s,record),'두 주 모두 2/4명')
 }
 for(const [both,expected] of [[1,'1명 증가'],[2,'인원 동일'],[3,'1명 감소']]){
  assert.ok(savedComparison(d,s,{week:'2026-12-20',both}).endsWith(expected))
 }
 assert.match(savedComparison({...d,previous:null},s,{}),/부족/)
})

test('1~8인과 수량 제한에도 항상 인원별 합계가 맞는다',()=>{
 for(let n=1;n<=8;n++){
  for(const qty of [1,2,4,8]){
   const s=scenario(Array(n).fill(12),{drink:1},50000,{drink:[700,qty]})
   const r=fortnight(d,s,true),{both,once,neither}=r.stability
   assert.equal(both,Math.min(n,qty))
   assert.equal(both+once+neither,n)
   assert.equal(r.plan.stability.both,n)
   assert.equal(r.plan.cart.drink,Math.ceil(n/qty))
   assert.match(cardSVG(cardFacts(d,s,r)),/GenRank.com/)
  }
 }
})

test('배포용 31개 문서에서 원문 직접 연결과 공유 카드 모듈을 확인한다',()=>{
 const files=staticSite()
 const pages=[...files].filter(([k])=>k.endsWith('index.html'))
 assert.equal(pages.length,31)
 for(const [k,html] of pages){
  assert.match(String(html),/href="https:\/\/www\.genrank\.com\/ko-kr\/q\//,k)
 }
 assert.ok(String(files.get('app.js')).includes("from './card.js?v="))
 const home=String(files.get('index.html'))
 assert.match(home,/두 주 모두 3명 충족/)
 assert.match(home,/22,847원/)
 assert.match(home,/4개 질문 · 1명 → 4명/)
 assert.match(home,/준호의 신라면 외 2명 발견/)
 assert.match(home,/지난주 없던 초코파이 등장/)
 assert.match(home,/data-do="card"/)
 assert.ok(files.has('card.js'))
})

import {lab} from './public/engine.js'
test('실험실은 교체한 바구니와 추가 구매 및 두 주 후보를 같은 조건에서 비교한다',()=>{
 const s=initial(),x=lab(d,s)
 assert.deepEqual(x.rows.map(row=>row.scores),[[5,10],[5,10],[12,30]])
 assert.equal(x.quote.limit,6678)
 assert.equal(x.run(x.rows[0].cart,[]).total,22847)
 assert.equal(x.run(x.rows[1].cart,[]).total,24291)
 assert.equal(x.run(x.rows[0].cart,[x.overlap.provider]).count,3)
 assert.equal(x.run(x.rows[0].cart,[]).count,4)
 assert.equal(x.run(x.rows[2].cart,x.models).count,0)
 assert.deepEqual(s,initial())
 assert.equal(lab({...d,previous:null},s),null)
 s.custom.bin=[4200,24]
 assert.equal(lab(d,s).r.plan.total,20369)
})

test('추가 지출과 대체 후보를 같은 응답 제외 조건으로 검산한다',()=>{
 const state=initial(),x=lab(d,state)
 const [base,extra,alternative]=x.rows.map(row=>x.run(row.cart,[x.overlap.provider]))
 assert.equal(extra.total-base.total,1444)
 assert.deepEqual([base.count,extra.count,alternative.count],[3,3,4])
 assert.equal(Boolean(extra.assigned[0]),false)
 assert.ok(alternative.assigned.every(Boolean))
 assert.deepEqual(state,initial())
})

import {basketPuzzle} from './public/engine.js'
test('흔들기 문제는 한 명만 빠지고 추가 구매로 해결되지 않을 때만 낸다',()=>{
 const s=initial(),x=lab(d,s),p=basketPuzzle(d,s,x)
 assert.deepEqual([p.target,p.delta,p.start.count,p.after.count,p.extra.count,p.fixed.count],[0,1444,4,3,3,4])
 assert.equal(basketPuzzle(d,s,{...x,rows:[x.rows[0],x.rows[2],x.rows[2]]}),null)
 assert.equal(basketPuzzle(d,s,null),null)
 assert.deepEqual(s,initial())
})

import {coverage} from './public/engine.js'
test('두 주의 9개 질문에서 4개를 뽑는 126가지 조합을 전수 검산한다',()=>{
 const x=coverage(d)
 assert.deepEqual([x.questions.length,x.total,x.current,x.both,x.safe],[9,126,126,70,35])
 const qs=d.topics.filter(q=>!q.archive&&d.previous.topics.some(t=>t.slug===q.slug&&t.q===q.q))
 const all=[]
 for(let mask=0;mask<2**qs.length;mask++){
  const group=qs.filter((_,i)=>mask&(1<<i))
  if(group.length===4)all.push(group)
 }
 const validFor=(group,drop)=>group.every(q=>[q,d.previous.topics.find(t=>t.slug===q.slug)].every(t=>d.items.some(item=>t.hits[item.id]?.some(i=>t.models[i]!==drop))))
 assert.equal(all.length,x.total)
 assert.equal(all.filter(g=>validFor(g,null)).length,x.both)
 for(const {id,n} of x.exclusions)assert.equal(all.filter(g=>validFor(g,id)).length,n)
 assert.equal(all.filter(g=>x.exclusions.every(({id})=>validFor(g,id))).length,x.safe)
 assert.deepEqual(x.exclusions.map(v=>v.n),[35,70,70,70,70,70])
 assert.equal(coverage({...d,previous:null}),null)
 assert.equal(coverage({...d,topics:d.topics.slice(0,3)}),null)
})

import {snackContrast} from './public/view.js'
test('질문별 비교는 공통 서비스만 세고 순서가 바뀌어도 같은 서비스끼리 연결한다',()=>{
 const sample={week:'x',topics:[{slug:'food-snacks-best-office-snack',models:['a','b','c'],hits:{bin:[0,1]}},{models:['b','a','d'],hits:{bin:[0,2]}}].map(t=>({...t,group:'products-food-snacks'}))}
 const r=snackContrast(sample,'bin')
 assert.deepEqual([r.left,r.right,r.rows.length],[2,1,2])
 assert.equal(r.rows[1].right,true)
 sample.topics[1].archive='old'
 assert.equal(snackContrast(sample,'bin'),null)
})

import {snackWeek as compareSnackWeeks,welcome as snackScreen} from './public/view.js'
test('과자별 최대 차이는 같은 측정의 공통 응답에서 자동 선택한다',()=>{
 const r=snackContrast(d,'bin',0)
 assert.equal(r.left-r.right,Math.max(...r.ranked.map(x=>x.count))-Math.min(...r.ranked.map(x=>x.count)))
 assert.ok(r.rows.every(x=>r.ranked.every(q=>q.t.models.includes(x.m))))
 assert.ok(snackScreen(d,initial(),'bin').includes('최대 차이'))
 assert.match(compareSnackWeeks({...d,previous:null},'bin'),/없어요/)
 assert.match(compareSnackWeeks(d,'bin'),/공통/)
})

import {questionCover} from './public/engine.js'
test('다섯 과자의 모든 비어 있지 않은 선택에서 최소 질문 수를 전수 대조',()=>{
 const {options,topics}=questionCover(d,[])
 for(let bits=1;bits<2**options.length;bits++){
  const ids=options.filter((_,i)=>bits&(1<<i)).map(p=>p.id)
  ids.push(ids[0])
  const actual=questionCover(d,ids)
  const covers=ts=>ids.every(id=>ts.some(t=>t.hits[id]?.length))
  assert.equal(actual.after,ids.length)
  assert.ok(covers(actual.path))
  for(let k=0;k<2**topics.length;k++){
   const subset=topics.filter((_,i)=>k&(1<<i))
   if(subset.length<actual.path.length)assert.ok(!covers(subset))
  }
 }
 assert.equal(questionCover({...d,topics:[]},['pie']).after,0)
})

import {fillSnacks,snackDemand} from './public/engine.js'
import {trialBasket,onePage} from './public/view.js'
test('과자 자동 담기는 사용자가 먼저 담은 수량을 보존하고 중복 선택 수량만 늘린다',()=>{
 const s=initial()
 s.cart.stick=1
 s.picksBySeat=['stick','stick','pie',null]
 fillSnacks(d,s)
 assert.equal(s.cart.stick,2)
 assert.equal(s.cart.pie,1)
 assert.deepEqual(s.autoPacks,{stick:1})
 s.picksBySeat.fill(null)
 fillSnacks(d,s)
 assert.deepEqual(s.cart,{...initial().cart,stick:1})
})
test('같은 과자를 고른 두 명에게 나눠 정산하고 가격 미입력분은 분리한다',()=>{
 const s=fillSnacks(d,{...initial(),cart:{},picksBySeat:['pie','stick','lotus','bin']})
 assert.equal(snackDemand(d,s).filter(x=>!x.price).length,2)
 s.picksBySeat[2]='stick'
 fillSnacks(d,s)
 assert.deepEqual(s.pending,{bin:1})
 assert.equal(s.cart.stick,2)
 assert.equal(split(d,s).list[2].units.stick,1)
 assert.equal(split(d,s).list[1].units.stick,1)
 assert.match(onePage(d,s),/부분합 · 가격 제외 1개/)
 assert.ok(valid(s,d))
})

import {weeklyMention} from './public/view.js'
test('주간 변화는 동일 질문과 양쪽의 공통 서비스만 비교한다',()=>{
 const topic=d.topics[0]
 const previous={week:'2026-12-20',topics:[topic]}
 assert.equal(weeklyMention({...d,previous},topic,['pie']),'')
 assert.equal(weeklyMention({...d,previous:null},topic,['pie']),'')
 assert.equal(weeklyMention(d,topic,[null]),'')
 assert.equal(weeklyMention(d,{...topic,q:'다른 질문'},['pie']),'')
 assert.equal(weeklyMention(d,{...topic,models:topic.models.map(m=>'new-'+m)},['pie']),'')
})

test('첫 질문에서 빠진 과자와 건너뛰기를 같은 테이블에 표시한다',()=>{
 const s=fillSnacks(d,{...initial(),cart:{},picksBySeat:['pie','stick','lotus','bin']})
 const html=onePage(d,s,false,'choose')
 assert.match(html,/data-phase="choose"/)
 assert.match(html,/주문·정산 바로가기/)
 assert.match(html,/민지의 초코파이 언급이 사라졌어요/)
 assert.match(html,/수아.*미언급/)
 assert.match(html,/class="add-seat"/)
 s.picksBySeat.fill('pie')
 assert.doesNotMatch(onePage(d,s,false,'first'),/not-first/)
 s.picksBySeat.fill(null)
 assert.match(onePage(d,s,false,'choose'),/첫 취향 고르기/)
})

import {candidates} from './public/engine.js'
test('다섯 종류의 필수 상품과 희망을 같은 테이블에서 계산한다',()=>{
 const s=initial()
 s.people=[0,3,9,5,7].map((j,i)=>['팀원'+i,j,i,i===0?[4,12,6,8]:[]])
 const basket=trialBasket(d,s)
 const r=questionCover(d,basket.picksBySeat,true)
 assert.equal(r.before,1)
 assert.equal(r.after,5)
 assert.equal(r.path.length,5)
 assert.match(onePage(d,basket),/희망 발견 0 → 4\/4건/)
 assert.ok(!basket.cart.mix&&!basket.pending.mix)
 for(const [i,t] of d.topics.entries()){
  const list=candidates(d,i)
  if(t.archive||t.pending){assert.deepEqual(list,[]);continue}
  assert.ok(list.length&&list.every(p=>t.hits[p.id].length))
  assert.deepEqual(candidates(d,i).map(p=>t.hits[p.id].length),list.map(p=>t.hits[p.id].length).sort((a,b)=>b-a))
 }
 assert.deepEqual(candidates({...d,topics:[]},0),[])
})

import {questionShift} from './public/engine.js'
test('같은 팀·상품으로 질문만 바꿀 때 민지의 빈츠만 사라지고 주문은 유지된다',()=>{
 const s=trialBasket(d,initial()),before=structuredClone(s)
 const x=questionShift(d,s)
 assert.equal(x.a.group,x.b.group)
 assert.equal(x.b.label,'가성비 과자')
 assert.deepEqual(x.lost.map(r=>[r.name,r.from,r.to]),[['민지',6,0]])
 assert.equal(x.n,6)
 assert.deepEqual(s,before)
 s.people[1][1]=0
 s.picksBySeat[1]='stick'
 const pair=questionShift(d,s)
 assert.equal(pair.lost.length,1)
 assert.equal(pair.rows.length,2)
 assert.equal(pair.rows[1].to,2)
})
test('공통 응답이 없거나 차이가 없을 때와 이전 주차 질문은 비교하지 않는다',()=>{
 const s=trialBasket(d,initial()),a=d.topics[0]
 for(const b of [{...a},{...a,models:['other']},{...a,hits:{},archive:'2026-10-25'},{...a,hits:{},pending:true}]){
  assert.equal(questionShift({...d,topics:[a,b]},s),null)
 }
 const b={...a,models:[a.models[2],a.models[0]],hits:{bin:[0]}}
 const x=questionShift({...d,topics:[a,b]},s)
 assert.deepEqual([x.n,x.rows[0].from,x.rows[0].to,x.lost.length],[2,2,1,0])
})

import {plateTest} from './public/engine.js'
test('질문 변경으로 준호가 빠지고, 같은 서비스 한 곳을 두 주에서 빼면 민지에게 영향이 있다',()=>{
 const s=trialBasket(d,initial(),true),snapshot=structuredClone(s)
 assert.deepEqual(questionShift(d,s).lost.map(r=>r.name),['준호'])
 const r=plateTest(d,s)
 assert.equal(r.cases.length,6)
 assert.deepEqual(r.cases[0].lost.map(x=>x.name),['민지'])
 assert.equal(r.cases[0].model,'openai/gpt-6-luna')
 assert.deepEqual([r.focus.id,r.focus.alt.id,r.common.length,r.both.length,r.changed.length],['pie','bin',6,0,6])
 assert.deepEqual(s,snapshot)
 s.picksBySeat[0]='bin'
 fillSnacks(d,s)
 assert.equal(s.cart.pie,undefined)
 assert.equal(s.pending.bin,1)
 assert.equal(plateTest(d,s).both.length,6)
 assert.equal(plateTest({...d,previous:null},s).common.length,0)
 s.picksBySeat[0]=null
 assert.equal(plateTest(d,s).common.length,0)
})
test('첫 HTML에서 두 실험의 출처와 주차를 결과 근처에 표시한다',()=>{
 const html=build().get('/')
 for(const key of ['first-source','metric-links','proof-row']){
  const part=html.split('class="'+key+'"')[1].split('</div>')[0]
  assert.match(part,/href="https:\/\/www.genrank.com\/ko-kr\/q\//)
  assert.ok(part.includes(d.week))
 }
})

import {survival} from './public/engine.js'
test('AI 생존 실험은 제외 순서, 동률, 바뀐 질문, 최소 제외 수를 구분하고 주문은 유지한다',()=>{
 const s=trialBasket(d,initial(),true),before=structuredClone(s)
 const r=survival(d,s),m=r.models
 const order=[2,1,3,0,4].map(i=>m[i])
 const f=survival(d,s,order)
 assert.equal(f.minimum,6)
 assert.equal(f.best[0].n,3)
 assert.deepEqual(f.first.map(x=>x.i),[0])
 assert.deepEqual(f.alive.map(x=>x.i),[1,3])
 const flip=survival(d,s,order,true)
 assert.equal(flip.minimum,5)
 assert.equal(flip.seats[1].out,0)
 assert.deepEqual(flip.alive.map(x=>x.i),[3])
 assert.deepEqual(s,before)
 assert.deepEqual(survival(d,s,[m[0],m[3],m[5]]).first.map(x=>x.i),[3])
 s.people[1][1]=0;s.picksBySeat[1]='pie'
 assert.equal(survival(d,s,[m[2],m[2],'unknown']).first.length,2)
 assert.equal(survival(d,s,[m[2],m[2],'unknown']).order.length,1)
})

import {firstCounts} from './public/engine.js'
test('전체 순서에서 단독, 공동, 유지 판정이 중복되지 않는다',()=>{
 const r=survival(d,trialBasket(d,initial(),true))
 const a=firstCounts(r)
 assert.deepEqual(a.rows.map(x=>x.solo),[444,0,0,180])
 assert.equal(a.ties,96)
 for(const x of a.rows.filter(x=>x.example))assert.deepEqual(survival(d,trialBasket(d,initial(),true),x.example).first.map(y=>y.i),[x.i])
 assert.equal(a.total,720)
 assert.equal(a.rows.reduce((n,x)=>n+x.solo,a.ties+a.none),720)
 const b=firstCounts({models:[1,2],seats:[[],[1],[1]].map(sources=>({sources}))})
 assert.deepEqual([b.rows.length,b.ties,b.none],[2,1,1])
})
