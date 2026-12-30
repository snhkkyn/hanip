// Keep only linked entity names per model. Never expose keys or full answer text.
export function fromEntities(items,topic){
 if(topic.pending)return topic
 const {entities,models}=topic
 if(!Array.isArray(entities)||!models?.length||models.length!==entities.length||new Set(models).size!==models.length)throw Error('응답 누락')
 const hits={}
 for(const p of items){
  const rows=entities.flatMap((names,i)=>names.some(name=>p.aliases.includes(name))?[i]:[])
  if(rows.length)hits[p.id]=rows
 }
 return {...topic,hits}
}
export function verified(d){
 if(!Array.isArray(d.items)||!d.items.length||d.topics.filter(t=>t.slug).length!==13)throw Error('자료 누락')
 const topics=d.topics.map(t=>fromEntities(d.items,t))
 for(const t of topics){
  if(!t.pending&&(!t.slug||!t.q||!t.models.length))throw Error('질문 누락')
 }
 if(!topics.some(t=>Object.keys(t.hits).length))throw Error('연결 결과 없음')
 const previous=d.previous?{...d.previous,topics:d.previous.topics.map(t=>fromEntities(d.items,t))}:undefined
 return previous?{...d,topics,previous}:{...d,topics}
}
