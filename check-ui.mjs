// Isolated local browser regression surface. It never writes production data.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {build,handler} from './server.mjs'
const raw=readFileSync(new URL('./data.json',import.meta.url),'utf8')
const scenarios={slow:{state:'loading',at:Date.now()-5000},empty:{state:'empty'},error:{state:'error'}}
const frames=Object.keys(scenarios).map(k=>'<iframe title="'+k+'" src="/case/'+k+'" width="380" height="130"></iframe>').join('')
const board='<!doctype html><meta charset="utf-8"><title>오류 안내 검증</title>'+frames
createServer((req,res)=>{
 const state=scenarios[req.url.split('/case/')[1]]
 if(state?.state==='loading')state.at=Date.now()-5000
 if(req.url==='/check'||state){
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.end(state?build(raw,state).get('/'):board)
 }else handler(req,res)
}).listen(4181,'127.0.0.1')
