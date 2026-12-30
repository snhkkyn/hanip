export const initial=()=>({
 version:3,title:"우리 팀 간식 바구니",budget:100000,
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
 [s.custom,s.cart,s.pending??{}].every(x=>x&&Object.getPrototypeOf(x)===Object.prototype)&&
 Object.entries(s.pending??{}).every(([k,n])=>has(k)&&int(n,1,20)&&!s.cart[k]&&!s.custom[k]&&!d.items.find(x=>x.id===k).price)&&
 Object.entries(s.custom).every(([k,v])=>has(k)&&Array.isArray(v)&&int(v[0],1,999999)&&int(v[1],1,2000))&&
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
  const interested=list.map((_,i)=>i).filter(i=>a.weights[i][j]>0)
  if(!interested.length){extra.push(p); continue}
  const order=[...a.owners[j],...interested.filter(i=>!a.owners[j].includes(i))]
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
 const oldTopics=d.topics.map(t=>t.archive?null:previous.topics.find(q=>q.slug===t.slug))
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
