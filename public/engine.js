export const initial=()=>({
 version:3,title:"우리 팀 간식 주문표",budget:100000,
 people:[["민지",0,0,[6]],["준호",8,1,[0]],["수아",12,2,[7]],["지우",3,3,[2]]],
 cart:{pie:1,mix:1,drink:1,noodle:1},custom:{}
})
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
export const match=(topic,id)=>topic.hits[id]?.length||0
function upgrade(raw){
 const s=structuredClone(raw)
 if(s.version===3)return s
 if(s.version===2){
  for(const p of s.people)if(p[1]===6)p[1]=12
 }else if(s.version!=null)throw Error('지원하지 않는 저장 버전')
 // Original baskets used indices 5 and 6 for water. Keep quantities and overrides.
 s.version=3
 return s
}
// An older basket may contain an item that no longer has a reference price.
export function migrate(raw,d){
 const s=upgrade(raw)
 if(!d)return s
 s.pending??={}
 for(const {id,price} of d.items){
  if(!price&&s.cart[id]&&!s.custom[id]){
   s.pending[id]=s.cart[id]
   delete s.cart[id]
  }else if(s.pending[id]&&(price||s.custom[id])){
   s.cart[id]??=s.pending[id]
   delete s.pending[id]
  }
 }
 return s
}
export function setPrice(s,id,price,qty){
 if(id==='bin')delete s.binExample
 s.custom[id]=[price,qty]
 s.cart[id]??=s.pending?.[id]??1
 if(s.pending)delete s.pending[id]
}
export function restorePrices(s,d){
 for(const p of d.items)if(p.price&&s.cart[p.id])delete s.custom[p.id]
}
export const picks=p=>[p[1],...(p[3]||[])]
export function valid(s,d){
 const has=k=>d.items.some(x=>x.id===k)
 const name=(x,len)=>typeof x==="string"&&x.trim().length>0&&x.length<=len
 return !!s&&name(s.title,26)&&int(s.budget,1,9999999)&&
 Array.isArray(s.people)&&int(s.people.length,1,8)&&s.people.every(p=>Array.isArray(p)&&name(p[0],10)&&int(p[1],0,d.topics.length-1)&&int(p[2],0,7)&&
 (p[3]===undefined||Array.isArray(p[3])&&p[3].length<=4&&p[3].every(j=>int(j,0,d.topics.length-1)))&&
 new Set(picks(p).map(j=>d.topics[j].group)).size===picks(p).length)&&
 (s.picksBySeat===undefined||(Array.isArray(s.picksBySeat)&&s.picksBySeat.length===s.people.length&&s.picksBySeat.every(id=>id===null||has(id))))&&
 (s.autoPacks===undefined||(s.autoPacks&&Object.getPrototypeOf(s.autoPacks)===Object.prototype&&Object.entries(s.autoPacks).every(([k,n])=>has(k)&&int(n,1,20))))&&
 [s.custom,s.cart,s.pending??{}].every(x=>x&&Object.getPrototypeOf(x)===Object.prototype)&&
 Object.entries(s.pending??{}).every(([k,n])=>has(k)&&int(n,1,20)&&!s.cart[k]&&!s.custom[k]&&!d.items.find(x=>x.id===k).price)&&
 Object.entries(s.custom).every(([k,v])=>has(k)&&Array.isArray(v)&&int(v[0],1,999999)&&int(v[1],1,2000))&&
 (s.binExample===undefined||(s.binExample===true&&s.custom.bin?.[0]===4200&&s.custom.bin[1]===24))&&
 Object.entries(s.cart).every(([k,v])=>has(k)&&int(v,1,20)&&(s.custom[k]||d.items.find(x=>x.id===k).price>0))
}
export function products(d,s){
 return d.items.map(x=>({...x,price:s.custom[x.id]?.[0]??x.price,qty:s.custom[x.id]?.[1]??x.qty,manual:!!s.custom[x.id]}))
}
export function analyze(d,s,cart=s.cart){
 const goods=products(d,s).filter(x=>cart[x.id])
 const units=goods.map(x=>cart[x.id]*x.qty)
 const total=goods.reduce((a,x)=>a+cart[x.id]*x.price,0)
 const slots=s.people.map((p,k)=>({person:k,j:p[1],must:true}))
 for(const [k,p] of s.people.entries())for(const j of p[3]||[])slots.push({person:k,j,must:false})
 const slotWeights=slots.map(({j})=>goods.map(x=>match(d.topics[j],x.id)))
 const weights=s.people.map(p=>goods.map(x=>Math.max(...picks(p).map(j=>match(d.topics[j],x.id)))))
 const ranks=slotWeights.map(w=>goods.map((_,i)=>i).filter(i=>w[i]>0).sort((i,j)=>w[j]-w[i]))
 // Find a maximum matching between people and individual units of eligible products.
 const occupied=goods.map(()=>[])
 function place(k,seen){
   for(const i of ranks[k]){
     if(seen.has(i))continue
     seen.add(i)
     if(occupied[i].length<units[i]){occupied[i].push(k);return true}
     for(let j=0;j<occupied[i].length;j++){
       if(place(occupied[i][j],seen)){occupied[i][j]=k;return true}
     }
   }
   return false
 }
 // Reserve primary matches first. Augmenting paths can move a match, never drop it.
 slots.map((_,i)=>i).sort((i,j)=>Number(slots[j].must)-Number(slots[i].must)||ranks[i].length-ranks[j].length||i-j).forEach(k=>place(k,new Set()))
 slots.forEach((slot,k)=>slot.id=goods[occupied.findIndex(list=>list.includes(k))]?.id||null)
 const assigned=slots.slice(0,s.people.length).map(x=>x.id)
 const support=slots.reduce((sum,x)=>sum+(x.id?match(d.topics[x.j],x.id):0),0)
 const wishes=slots.filter(x=>!x.must&&x.id).length
 const count=assigned.filter(Boolean).length
 const owners=occupied.map(list=>list.map(k=>slots[k].person))
 return {assigned,total,count,support,weights,goods,units,owners,cart,slots,wishes,wanted:slots.length-s.people.length}
}
function demandVectors(d,s,all){
 // Enumerate unique demand vectors, including partial coverage. Each person needs one unit.
 let needs=new Map([['',all.map(()=>0)]])
 for(const [,topic] of s.people){
  const next=new Map(needs)
  for(const vector of needs.values()){
   all.forEach((p,i)=>{
    if(!match(d.topics[topic],p.id))return
    const v=vector.slice()
    v[i]++
    next.set(v.join(),v)
   })
  }
  needs=next
 }
 return needs
}
// Minimum pack cost for a complete matching without assuming a preference for the old cart.
export function minimum(d,s){
 const goods=products(d,s).filter(p=>p.price&&s.people.some(([,j])=>match(d.topics[j],p.id)))
 let best=null
 for(const v of demandVectors(d,s,goods).values()){
  if(v.reduce((n,x)=>n+x,0)!==s.people.length)continue
  const cart={},cost=v.reduce((sum,n,i)=>{
   if(!n)return sum
   const p=goods[i],qty=Math.ceil(n/p.qty)
   cart[p.id]=qty
   return sum+qty*p.price
  },0)
  if(!best||cost<best.total)best=analyze(d,s,cart)
 }
 return best
}
// Each group has at most one selection per person. Keep the cheapest pack mix
// for every achievable pair of primary and optional counts, then combine groups.
function wishCart(d,s,all){
 const groups=new Map()
 for(const p of s.people)for(const j of picks(p)){
  const t=d.topics[j],g=t.group
  if(!groups.has(g))groups.set(g,[])
  groups.get(g).push({t,must:j===p[1]})
 }
 let plans=[{must:0,extra:0,total:0,cart:{}}]
 function keep(table,plan){
  const k=plan.must+':'+plan.extra
  if(!table.has(k)||table.get(k).total>plan.total)table.set(k,plan)
 }
 for(const selections of groups.values()){
  const goods=all.filter(p=>selections.some(({t})=>match(t,p.id)))
  let states=new Map([['0',{v:goods.map(()=>0),must:0,extra:0}]])
  for(const {t,must} of selections){
   const next=new Map(states)
   for(const state of states.values())for(const [i,p] of goods.entries()){
    if(!match(t,p.id))continue
    const v=state.v.slice();v[i]++
    const key=v.join(),n=state.must+Number(must)
    if(!next.has(key)||next.get(key).must<n)next.set(key,{v,must:n,extra:state.extra+Number(!must)})
   }
   states=next
  }
  const choices=new Map()
  for(const {v,must,extra} of states.values()){
   const cart={}
   let total=0
   v.forEach((n,i)=>{if(n){const p=goods[i];cart[p.id]=Math.ceil(n/p.qty);total+=p.price*cart[p.id]}})
   if(total<=s.budget)keep(choices,{must,extra,total,cart})
  }
  const next=new Map()
  for(const a of plans)for(const b of choices.values()){
   const total=a.total+b.total
   if(total<=s.budget)keep(next,{must:a.must+b.must,extra:a.extra+b.extra,total,cart:{...a.cart,...b.cart}})
  }
  plans=[...next.values()]
 }
 return plans.sort((a,b)=>b.must-a.must||b.extra-a.extra||a.total-b.total)[0].cart
}
export function solutions(d,s){
 const base=analyze(d,s)
 if(base.total<=s.budget&&base.count===s.people.length&&base.wishes===base.wanted)return []
 const all=products(d,s).filter(p=>p.price>0&&(s.cart[p.id]||s.people.some(person=>picks(person).some(j=>match(d.topics[j],p.id)))))
 const options=[],seen=new Set()
 const old=all.map(p=>s.cart[p.id]||0)
 const cheapest=all.map((_,i)=>i).sort((a,b)=>all[a].price-all[b].price)
 function check(packs){
  const key=packs.join()
  if(seen.has(key))return
  seen.add(key)
  const cart={},remove=[],add=[]
  let changes=0
  all.forEach((p,i)=>{
   if(packs[i])cart[p.id]=packs[i]
   const diff=packs[i]-old[i]
   changes+=Math.abs(diff)
   if(diff)(diff<0?remove:add).push([p.id,Math.abs(diff)])
  })
  if(!changes)return
  const a=analyze(d,s,cart)
  if(!a.count||a.total>s.budget||((a.count<base.count||a.count===base.count&&a.wishes<=base.wishes)&&base.total<=s.budget))return
  const lost=a.assigned.filter((x,k)=>!x&&base.assigned[k]).length
  options.push({...a,changes,remove,add,lost})
 }
 if(base.wanted){
  const plan=wishCart(d,s,all)
  const packs=all.map(p=>plan[p.id]||0)
  check(packs)
  let left=s.budget-packs.reduce((sum,n,i)=>sum+n*all[i].price,0)
  for(const i of cheapest){const n=Math.min(Math.max(0,old[i]-packs[i]),Math.floor(left/all[i].price));packs[i]+=n;left-=n*all[i].price}
  check(packs)
 }
 const needs=demandVectors(d,s,all)
 // With obligatory units secured, keep as many existing packs as the budget allows.
 for(const vector of needs.values()){
  const packs=vector.map((n,i)=>Math.ceil(n/all[i].qty))
  let left=s.budget-packs.reduce((sum,n,i)=>sum+n*all[i].price,0)
  if(left<0)continue
  for(const i of cheapest){
   const keep=Math.min(Math.max(0,old[i]-packs[i]),Math.floor(left/all[i].price))
   packs[i]+=keep
   left-=keep*all[i].price
  }
  check(packs)
 }
 // A single swap remains useful even if the best basket requires more changes.
 for(const [i,n] of old.entries())if(n)for(const [j,m] of old.entries()){
  if(i===j||m>=20)continue
  const packs=old.slice();packs[i]--;packs[j]++;check(packs)
 }
 options.sort((a,b)=>b.count-a.count||b.wishes-a.wishes||a.lost-b.lost||a.changes-b.changes||b.support-a.support||a.total-b.total)
 const best=options[0]
 if(!best)return []
 const swap=options.find(a=>a.changes===2&&a.add.length===1&&a.remove.length===1)
 return [best,...(swap&&swap!==best?[swap]:[])]
}
export function split(d,s){
 const a=analyze(d,s)
 const list=s.people.map(([name])=>({name,cost:0,units:{}}))
 const extra=[]
 for(const [j,p] of a.goods.entries()){
  const picked=list.map((_,i)=>i).filter(i=>s.picksBySeat?.[i]===p.id)
  const interested=picked.length?picked:list.map((_,i)=>i).filter(i=>a.weights[i][j]>0)
  if(!interested.length){extra.push(p); continue}
  const order=picked.length?picked:[...a.owners[j],...interested.filter(i=>!a.owners[j].includes(i))]
  let prev=0
  for(let k=0;k<a.units[j];k++){
   const dst=list[order[k%order.length]]
   const next=Math.round((k+1)*p.price/p.qty)
   dst.cost+=next-prev;prev=next
   dst.units[p.id]=(dst.units[p.id]||0)+1
  }
 }
 return {list,extra}
}

export function missingPrices(d,s){
 const a=analyze(d,s),items=products(d,s)
 return s.people.flatMap(([name,j],i)=>{
  if(a.assigned[i])return []
  const eligible=items.filter(p=>match(d.topics[j],p.id))
  if(!eligible.length||eligible.some(p=>p.price))return []
  return [{name,j,items:eligible}]
 })
}
// Hold team, basket and prices fixed so that only GenRank signals change.
export function weekly(d,s){
 const previous=d.previous
 if(!previous||previous.week>=d.week)return null
 const oldTopics=comparableTopics(d,previous)
 const eligible={...s,people:s.people.filter(([,j])=>oldTopics[j])}
 const skipped=s.people.filter(([,j])=>!oldTopics[j]).map(([name])=>name)
 const topics=oldTopics.map((t,j)=>t||d.topics[j])
 const before=analyze({...d,topics},eligible),now=analyze(d,eligible)
 const changes=eligible.people.flatMap(([name,j],k)=>{
  const t=d.topics[j],old=topics[j]
  if(!t.slug||t.archive)return []
  const rows=d.items.flatMap(p=>{
   const from=match(old,p.id),to=match(t,p.id)
   return from===to?[]:[{label:p.label,from,to}]
  })
  return rows.length||before.assigned[k]!==now.assigned[k]?[{name,j,rows}]:[]
 })
 return {size:eligible.people.length,skipped,before:before.count,now:now.count,week:previous.week,changes}
}

function comparableTopics(d,previous){
 return d.topics.map(t=>t.archive||t.pending||!t.models?.length?null:
  previous.topics.find(o=>!o.archive&&!o.pending&&o.slug===t.slug&&o.models?.length&&o.q===t.q))
}

// Each week is a separate allocation of the SAME packs. Never add demand across weeks.
function completePacks(data,s,goods){
 let plans=new Map([['',goods.map(()=>0)]])
 for(const [,j] of s.people){
  const next=new Map()
  for(const counts of plans.values())for(let i=0;i<goods.length;i++){
   if(!match(data.topics[j],goods[i].id))continue
   const v=counts.slice()
   v[i]++
   next.set(v.join(),v)
  }
  plans=next
 }
 const packs=new Map()
 for(const counts of plans.values()){
  const v=counts.map((n,i)=>Math.ceil(n/goods[i].qty))
  packs.set(v.join(),v)
 }
 return [...packs.values()]
}

export function fortnight(d,s,compareSwap=false){
 const old=d.previous
 if(!old||Date.parse(d.week)-Date.parse(old.week)!==7*86400000)return {status:'gap'}
 const past=comparableTopics(d,old)
 const skipped=s.people.filter(([,j])=>!past[j]).map(p=>p[0])
 if(skipped.length)return {status:'missing',skipped}
 // Only primary preferences are compared. Never reuse a current answer for an absent week.
 const team={...s,people:s.people.map(p=>p.slice(0,3))}
 const prior={...d,week:old.week,topics:past}
 const before=analyze(prior,team),now=analyze(d,team)
 const goods=products(d,s).filter(p=>team.people.some(([,j])=>match(past[j],p.id)||match(d.topics[j],p.id)))
 const first=completePacks(prior,team,goods),second=completePacks(d,team,goods)
 const seen=new Set(),unpriced=new Set(),alternatives=new Set()
 let best,quote
 for(const a of first)for(const b of second){
  const v=a.map((n,i)=>Math.max(n,b[i]))
  const key=v.join()
  if(seen.has(key))continue
  seen.add(key)
  const cart={},unknown=[]
  let total=0,kept=0
  v.forEach((n,i)=>{
   if(!n)return
   const p=goods[i]
   cart[p.id]=n
   kept+=Math.min(n,s.cart[p.id]||0)
   total+=n*p.price
   if(!p.price){unknown.push(p);unpriced.add(p)}
  })
  // Every complete basket contains at least one of these pairwise maxima.
  const candidate={cart,total,kept,unknown}
  if(unknown.length){
   if(!quote||unknown.length<quote.unknown.length)alternatives.clear()
   if(!quote||unknown.length<=quote.unknown.length)unknown.forEach(p=>alternatives.add(p))
   if(!quote||unknown.length<quote.unknown.length||
    (unknown.length===quote.unknown.length&&total<quote.total))quote=candidate
  }else if(!best||total<best.total||(total===best.total&&kept>best.kept))best=candidate
 }
 const status=best?(best.total<=s.budget?'ready':'over'):quote?'price':'none'
 const target=best||quote
 const compare=cart=>{
  const before=analyze(prior,team,cart),now=analyze(d,s,cart)
  return {before,now,stability:stability(before,now)}
 }
 const plan=target?{...target,...compare(target.cart)}:null
 // Show the contrast with a single swap on the current order, keeping both weeks' inputs fixed.
 const swap=!compareSwap||now.count===team.people.length?null:solutions(d,s).find(a=>
  a.count===team.people.length&&a.changes===2&&a.add.length===1&&a.remove.length===1&&a.total<=s.budget)
 const single=swap?{...compare(swap.cart),remove:swap.remove[0][0],add:swap.add[0][0]}:null
 return {status,before,now,stability:stability(before,now),past,plan,single,unpriced:[...(best?unpriced:alternatives)],both:before.count===s.people.length&&now.count===s.people.length}
}

// Count actual assignments by member index, even if nicknames repeat or products change.
export function stability(before,now){
 const weeks=before.assigned.map((id,i)=>Number(Boolean(id))+Number(Boolean(now.assigned[i])))
 const count=n=>weeks.filter(x=>x===n).length
 return {weeks,both:count(2),once:count(1),neither:count(0)}
}

// Store only the two-week aggregate next to a local bookmark. Compare the same order only.
export function savedComparison(d,basket,record){
 const r=fortnight(d,basket)
 if(!r.stability)return '두 주의 필수 질문 기록이 부족해요.'
 const n=basket.people.length,k=r.stability.both
 const current='두 주 모두 '+k+'/'+n+'명'
 if(!Number.isInteger(record.both)||record.both<0||record.both>n||record.week>=d.week)return current
 const delta=k-record.both
 return '저장 당시 '+record.both+'/'+n+'명 → '+current+' · '+(delta?Math.abs(delta)+'명 '+(delta>0?'증가':'감소'):'인원 동일')
}

// Replay stored answers by provider identity, not by array position.
export function lab(d,s){
 const r=fortnight(d,s,true)
 if(!r.past)return null
 const team={...s,people:s.people.map(p=>p.slice(0,3))}
 const models=d.topics[team.people[0][1]].models
 if(models.length!==6||new Set(models).size!==6||team.people.some(([,j])=>
  [r.past[j],d.topics[j]].some(t=>t.models.length!==6||models.some(m=>!t.models.includes(m)))))return null
 const run=(cart,excluded,old=false)=>{
  const topics=(old?r.past:d.topics).map(t=>t&&({...t,hits:Object.fromEntries(Object.entries(t.hits).map(([id,list])=>
   [id,list.filter(i=>!excluded.includes(t.models[i]))]))}))
  return analyze({...d,topics},team,cart)
 }
 const scenarios=[models.map(m=>[m]),models.flatMap((m,i)=>models.slice(i+1).map(b=>[m,b]))]
 const stats=cart=>scenarios.map(cases=>[true,false].reduce((n,old)=>n+cases.filter(x=>run(cart,x,old).count===team.people.length).length,0))
 const base=r.single?.now.cart||s.cart
 const rows=[{label:r.single?'한 묶음 교체':'현재 주문표',cart:base}]
 const goods=products(d,s)
 let overlap
 for(const [name,j] of team.people){
  const t=d.topics[j]
  const only=p=>match(t,p.id)===1
  const a=goods.find(p=>base[p.id]&&only(p))
  const b=a&&goods.find(p=>!base[p.id]&&p.price&&only(p)&&t.hits[p.id][0]===t.hits[a.id][0])
  if(!b)continue
  overlap={name,t,a,b,provider:t.models[t.hits[a.id][0]]}
  rows.push({label:b.label+' 추가',cart:{...base,[b.id]:1}})
  break
 }
 let quote
 if(r.plan){
  const p=r.plan.unknown[0]
  if(r.plan.unknown.length===1){
   const limit=Math.floor((Math.min(run(base,[]).total,s.budget)-r.plan.total)/r.plan.cart[p.id])
   if(limit>0)quote={p,limit}
  }
  rows.push({label:r.status==='price'?'두 주 후보':r.status==='over'?'예산 초과':'두 주 조합',cart:r.plan.cart})
 }
 return {r,models,rows:rows.map(row=>({...row,scores:stats(row.cart)})),overlap,quote,run}
}

// Only offer a one-answer puzzle when the saved responses prove both outcomes.
export function basketPuzzle(d,s,x=lab(d,s)){
 if(!x?.overlap||x.rows.length!==3||x.r.status==='over')return null
 const {rows,run,overlap:o}=x
 const start=run(rows[0].cart,[])
 const [after,extra,fixed]=rows.map(row=>run(row.cart,[o.provider]))
 const target=after.assigned.findIndex(id=>!id)
 const delta=extra.total-start.total
 if(start.count!==s.people.length||after.count!==start.count-1||target<0||
    start.assigned[target]!==o.a.id||d.topics[s.people[target][1]]!==o.t||
    extra.count!==after.count||extra.assigned[target]||fixed.count!==start.count||delta<=0)return null
 return {start,after,extra,fixed,target,delta}
}

// Each distinct preference has one seat. Stock and budget are unlimited here.
export function coverage(d){
 if(!d.previous||Date.parse(d.week)-Date.parse(d.previous.week)!==604800000)return null
 const past=comparableTopics(d,d.previous)
 const ids=new Set(d.items.map(p=>p.id))
 const six=t=>t?.models?.length===6&&new Set(t.models).size===6
 const questions=[]
 for(const [i,t] of d.topics.entries()){
  const old=past[i]
  if(!six(old)||!six(t)||!t.models.every(m=>old.models.includes(m)))continue
  const suppliers=q=>new Set(Object.entries(q.hits).filter(([id])=>ids.has(id)).flatMap(([,hits])=>hits.map(k=>q.models[k])).filter(Boolean))
  questions.push({t,old,now:suppliers(t),before:suppliers(old)})
 }
 if(questions.length<4)return null
 const choose=n=>n<4?0:n*(n-1)*(n-2)*(n-3)/24
 const count=fn=>choose(questions.filter(fn).length)
 const exclusions=[...new Set(questions.flatMap(q=>q.t.models))].map(id=>({
  id,n:count(q=>[q.before,q.now].every(set=>set.size>Number(set.has(id))))
 })).sort((a,b)=>a.n-b.n)
 return {questions,exclusions,total:choose(questions.length),current:count(q=>q.now.size),
  both:count(q=>q.now.size&&q.before.size),safe:count(q=>q.now.size>1&&q.before.size>1)}
}

// One bit per person (at most eight). Keep a shortest path for each reachable set.
export function candidates(d,index){
 const t=d.topics[index]
 if(!t||t.pending||t.archive||!t.models.length)return []
 return d.items.filter(p=>match(t,p.id)).sort((a,b)=>match(t,b.id)-match(t,a.id))
}
export function questionCover(d,choices,team=false){
 const topics=d.topics.filter(t=>(team||t.group==='products-food-snacks')&&!t.pending&&!t.archive&&t.models.length)
 const score=t=>choices.filter(id=>id&&match(t,id)).length
 const base=team?[...topics].sort((a,b)=>score(b)-score(a))[0]:topics.find(t=>t.slug==='food-snacks-best-office-snack')||topics[0]
 const options=d.items.filter(p=>topics.some(t=>match(t,p.id)))
 const mask=t=>choices.reduce((bits,id,i)=>bits|(id&&t&&match(t,id)?1<<i:0),0)
 const paths=new Map([[0,[]]])
 let all=0
 for(const t of topics){
  const bits=mask(t)
  all|=bits
  for(const [seen,path] of [...paths]){
   const next=seen|bits
   if(!paths.has(next)||paths.get(next).length>path.length+1)paths.set(next,[...path,t])
  }
 }
 const count=m=>choices.filter((_,i)=>m&(1<<i)).length
 return {base,options,topics,first:mask(base),all,path:paths.get(all),before:count(mask(base)),after:count(all)}
}

// Track only the packs supplied by the table. Manual purchases survive a change of mind.
export function snackDemand(d,s){
 return products(d,s).map(p=>{
  const people=(s.picksBySeat||[]).filter(id=>id===p.id).length
  const need=Math.ceil(people/p.qty)
  const packs=s.cart[p.id]||s.pending?.[p.id]||0
  return {...p,need,packs,people}
 }).filter(p=>p.need||p.packs)
}
export function fillSnacks(d,s){
 const prev=s.autoPacks||{},auto={}
 s.pending??={}
 for(const p of snackDemand(d,s)){
  const manual=Math.max(0,p.packs-(prev[p.id]||0))
  const packs=Math.max(manual,p.need)
  delete s.cart[p.id];delete s.pending[p.id]
  if(packs)(p.price?s.cart:s.pending)[p.id]=packs
  if(packs> manual)auto[p.id]=packs-manual
 }
 s.autoPacks=auto
 return s
}

// Change a single question for its respondents only. Compare identical AI panels.
export function questionShift(d,s){
 let best=null
 const live=t=>t&&!t.pending&&!t.archive&&t.models.length
 for(const a of new Set(s.people.map(p=>d.topics[p[1]]))){
  if(!live(a))continue
  for(const b of d.topics){
   if(!live(b)||a===b||a.group!==b.group)continue
   const panel=a.models.filter(m=>b.models.includes(m))
   if(!panel.length)continue
   const count=(t,id)=>panel.filter(m=>t.hits[id]?.includes(t.models.indexOf(m))).length
   const rows=s.people.flatMap(([name,j],i)=>{
    const id=s.picksBySeat?.[i]
    if(d.topics[j]!==a||!id)return []
    return [{name,id,i,from:count(a,id),to:count(b,id)}]
   })
   if(!rows.length||rows.some(x=>!x.from))continue
   const lost=rows.filter(x=>!x.to)
   const score=lost.length*100+rows.reduce((v,x)=>v+Math.abs(x.from-x.to),0)
   if(score&&(!best||score>best.score))best={a,b,rows,lost,n:panel.length,score}
  }
 }
 return best
}

// Hold each person's question and product fixed; remove one service by ID, not array position.
export function plateTest(d,s){
 const live=t=>t&&!t.pending&&!t.archive&&t.models.length
 const previous=d.previous?.week<d.week?d.previous:null
 const rows=s.people.map(([name,j],i)=>{
  const t=d.topics[j],id=s.picksBySeat?.[i]
  if(!id||!live(t))return null
  const old=previous?.topics.find(u=>live(u)&&u.slug===t.slug&&u.q===t.q)
  const sources=(q,key)=>q.models.filter((_,k)=>q.hits[key]?.includes(k))
  const score=key=>{
   const now=sources(t,key),then=old?sources(old,key):null
   const floor=Math.min(now.length,then?.length??now.length)
   return {id:key,now,then,floor}
  }
  const pick=score(id)
  const alt=candidates(d,j).map(p=>score(p.id)).filter(p=>p.floor>pick.floor&&p.floor>=2)
    .sort((a,b)=>b.floor-a.floor||b.now.length-a.now.length)[0]
  return {i,name,t,old,...pick,alt}
 }).filter(Boolean)
 const cases=[...new Set(rows.flatMap(x=>x.t.models))].map(model=>{
  const lost=rows.filter(x=>x.now.length===1&&x.now[0]===model)
  return {model,lost}
 }).sort((a,b)=>b.lost.length-a.lost.length)
 const focus=cases[0]?.lost[0]||[...rows].sort((a,b)=>a.floor-b.floor)[0]
 const robust=rows.filter(x=>x.old&&x.floor>=2).length
 // Test the same omission in BOTH weeks. Missing questions are not negative evidence.
 const common=rows.length===s.people.length&&rows.every(r=>r.old)
  ?cases.map(c=>c.model).filter(m=>rows.every(r=>r.old.models.includes(m)&&r.t.models.includes(m))):[]
 const survivors=alt=>common.filter(m=>rows.every(r=>{
  const p=alt&&r===focus?focus.alt:r
  return p.now.some(k=>k!==m)&&p.then.some(k=>k!==m)
 }))
 return {cases,rows,focus,robust,known:rows.filter(x=>x.old).length,week:previous?.week,
  common,both:survivors(false),changed:focus?.alt?survivors(true):[]}
}

// A round only removes evidence. It never mutates the saved team or quantities.
export function survival(d,s,removed=[],flip=false){
 const {rows}=plateTest(d,s)
 const shift=questionShift(d,s)
 const models=[...new Set(rows.flatMap(r=>r.t.models))]
 const order=[...new Set(removed)].filter(m=>models.includes(m))
 const left=models.filter(m=>!order.includes(m))
 const seats=rows.map(r=>{
  const t=flip&&shift?.a===r.t?shift.b:r.t
  const sources=t.models.filter((m,k)=>r.t.models.includes(m)&&t.hits[r.id]?.includes(k))
  const live=sources.filter(m=>left.includes(m))
  const out=sources.length?(live.length?null:Math.max(...sources.map(m=>order.indexOf(m)))+1):0
  return {...r,t,sources,live,out}
 })
 const first=Math.min(...seats.filter(r=>r.out>0).map(r=>r.out))
 const last=Math.max(0,...seats.filter(r=>r.live.length).map(r=>r.live.length))
 const ranking=models.map(m=>({m,n:seats.filter(r=>r.sources.includes(m)).length})).sort((a,b)=>b.n-a.n)
 return {models,order,left,seats,shift,first:seats.filter(r=>r.out===first),alive:seats.filter(r=>r.live.length),
  minimum:new Set(seats.flatMap(r=>r.sources)).size,best:ranking.filter(r=>r.n===ranking[0].n&&r.n),last}
}

export function firstCounts({models,seats}){
 const rows=seats.filter(x=>x.sources.length).map(x=>({...x,solo:0}))
 let total=0,ties=0,none=0
 function visit(left,order,first){
  if(left.length<=1){
   total++
   if(!first)none++
   else if(first.length>1)ties++
   else {first[0].solo++;first[0].example??=order}
   return
  }
  for(const m of left){
   const next=left.filter(v=>v!==m)
   const lost=first||rows.filter(x=>!x.sources.some(v=>next.includes(v)))
   visit(next,[...order,m],lost.length?lost:null)
  }
 }
 visit(models,[],null)
 const pair=rows.flatMap((x,i)=>rows.slice(i+1).filter(y=>x.sources.length===y.sources.length&&x.solo!==y.solo).map(y=>[x,y]))
 .sort(([a,b],[c,d])=>Math.abs(d.solo-c.solo)-Math.abs(b.solo-a.solo))[0]
 return {rows,total,ties,none,pair}
}
