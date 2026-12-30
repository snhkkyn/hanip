// Manual server-side refresh. Browsing never uses API quota.
import {fromEntities} from './evidence.mjs'
import {readFileSync,writeFileSync,renameSync,existsSync,openSync,closeSync,unlinkSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
const local=name=>new URL(name,import.meta.url)
const ensure=(ok,msg)=>{if(!ok)throw new Error(msg)}
export function project(d,week,results){
 ensure(Array.isArray(results)&&results.length===d.topics.filter(t=>t.slug&&!t.archive).length,'질문 수 불일치')
 const topics=d.topics.map(t=>{
  if(!t.slug||t.archive)return t
  const r=results.find(x=>x.question?.slug===t.slug)
  ensure(r?.week_start===week&&r.question.text===t.q,'질문 또는 주차 불일치')
  const replies=r.responses
  ensure(replies.length===t.models.length&&replies.every(x=>x.status==='ok'&&Array.isArray(x.entities)),'응답 누락')
  const ordered=t.models.map(model=>replies.find(x=>x.model_id===model))
  ensure(ordered.every(Boolean),'측정 대상 변경')
  const entities=ordered.map(x=>x.entities.map(e=>e.name).filter(name=>d.items.some(item=>item.aliases.includes(name))))
  return fromEntities(d.items,{...t,entities})
 })
 ensure(topics.some(t=>!t.archive&&Object.keys(t.hits).length),'상품 연결 실패')
 const fresh={...d,week,topics}
 if(week>d.week)fresh.previous={week:d.week,topics:d.topics.filter(t=>t.slug&&!t.archive)}
 delete fresh.refreshError
 return fresh
}
export function enough(limits,remaining,cost){
 return [0,1,2].every(i=>Number.isInteger(limits[i])&&limits[i]>0&&Number.isInteger(remaining[i])&&
 remaining[i]<=limits[i]&&remaining[i]-(i===0?1:cost)>=Math.ceil(limits[i]*.2))
}
function guard(url,...more){
 const path=join(homedir(),'.codex','skills','summarize-and-record','scripts','request_guard.py')
 ensure(existsSync(path),'공통 요청 도구 없음')
 const data=execFileSync('python',['-B',path,'genrank.com','hanip-'+process.pid,url,...more],
 {stdio:['ignore','pipe','pipe'],encoding:'utf8',env:{...process.env,GENRANK_API_KEY:'',KCA_API_KEY:''}})
 return JSON.parse(data)
}
function save(d){
 writeFileSync(local('data.tmp'),JSON.stringify(d,null,2)+'\n')
 renameSync(local('data.tmp'),local('data.json'))
}
export async function updateWeek(d,sunday,get,pause=sleep){
 if(sunday<=d.week)return d
 const {obj,limits,remaining}=await get('/runs?language=ko&scope=national')
 const complete=obj.runs.some(r=>r.status==='completed'&&r.week_start===sunday&&(!r.scope||r.scope==='national'))
 if(!complete)return d
 const slugs=d.topics.flatMap(t=>t.slug&&!t.archive?[t.slug]:[])
 ensure(enough(limits,remaining,slugs.length),'운영 한도 부족')
 await pause(3200)
 const answer=await get('/questions/results?language=ko&slugs='+slugs.join(','))
 ensure(answer.obj?.results?.length,'빈 결과')
 return project(d,sunday,answer.obj.results)
}
function show(state){
 writeFileSync(local('.refresh-state.tmp'),JSON.stringify({state,at:Date.now()}))
 renameSync(local('.refresh-state.tmp'),local('.refresh-state.json'))
}
async function refresh(){
 const d=JSON.parse(readFileSync(local('data.json'),'utf8'))
 const now=new Date(Date.now()+9*3600*1000)
 now.setUTCDate(now.getUTCDate()-now.getUTCDay())
 const sunday=now.toISOString().slice(0,10)
 if(sunday<=d.week){console.log('저장된 이번 주 자료를 사용합니다.');return}
 if(!process.env.GENRANK_API_KEY&&existsSync(local('../.env.local')))process.loadEnvFile(local('../.env.local'))
 const key=process.env.GENRANK_API_KEY
 ensure(key,'키 없음')
 // Must include all pending reservations. Unverified or missing usage blocks network access.
 const quota=JSON.parse(process.env.GENRANK_QUOTA||'{}')
 const cost=d.topics.filter(t=>t.slug&&!t.archive).length
 ensure(Math.abs(Date.now()-Date.parse(quota.checked))<=60000&&
 enough(quota.limits,quota.remaining,1+cost)&&quota.remaining[0]-2>=Math.ceil(quota.limits[0]*.2),'잔여 한도 미확인')
 const lock=openSync(local('.refresh.lock'),'wx')
 async function get(path){
  const url='https://www.genrank.com/api/v2'+path
  const {action,ticket}=guard(url)
  ensure(action==='allow'&&ticket,'중복 또는 중지')
  let result='error',retry=null
  try{
   const res=await fetch(url,{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(15000),redirect:'error'})
   retry=res.headers.get('retry-after')
   if(res.status===401)result='auth'
   if([403,429].includes(res.status))result=String(res.status)
   if(retry!==null&&result==='error')result='blocked'
   ensure(res.ok&&retry===null,'요청 중단')
   ensure(!res.headers.has('X-GenRank-Stale'),'과거 응답')
   const obj=await res.json()
   const values=type=>['RateLimit','Quota','Quota-Month'].map(n=>Number(res.headers.get('X-'+n+'-'+type)))
   result='ok'
   return {obj,limits:values('Limit'),remaining:values('Remaining')}
  }finally{
   guard(url,'--ticket',ticket,'--result',result,...(retry===null?[]:['--retry',/^\d+$/.test(retry)?retry:'86400']))
  }
 }
 try{
  show('loading')
  const fresh=await updateWeek(d,sunday,get)
  if(fresh===d){show('pending');return}
  save(fresh)
  show('ok')
  console.log('주간 자료 검증 및 교체 완료',sunday)
 }catch(err){
  show(err.message==='빈 결과'||err.message==='상품 연결 실패'?'empty':err.name==='TimeoutError'?'timeout':'error')
  throw new Error('갱신 중지')
 }finally{closeSync(lock);unlinkSync(local('.refresh.lock'))}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 refresh().catch(()=>{console.error('갱신 중지. 기존 자료를 유지합니다. 키, 한도, 공통 요청 상태와 응답 규격을 확인하세요.');process.exitCode=1})
}
