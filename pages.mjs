import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {assets,build,logo,origin} from './server.mjs'
import {pageHref} from './public/view.js'

export const site=new URL('https://snhkkyn.github.io/hanip/')
const read=file=>readFileSync(new URL(file,import.meta.url))

// Produce only public files, independently of local refresh state and credentials.
export function staticSite(){
 const pages=build(read('data.json').toString(),{})
 const files=new Map([['.nojekyll',''],['logo.svg',logo]])
 for(const name of [...assets,'share.png'])files.set(name,read('public/'+name))
 const code=assets.filter(n=>/\.(js|css)$/.test(n))
 const hash=createHash('sha256')
 for(const n of code)hash.update(n).update(files.get(n))
 const version='?v='+hash.digest('hex').slice(0,12)
 for(const n of code.filter(n=>n.endsWith('.js'))){
  files.set(n,files.get(n).toString().replace(/(from\s*['"]\.\/[\w-]+\.js)(?=['"])/g,'$1'+version))
 }
 const urls=[]
 for(const [path,body] of pages){
  if(!/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+)?)?$/.test(path))throw Error('Invalid page path')
  const route=pageHref(path.slice(1),site.pathname)
  const url=site.origin+route
  urls.push(url)
  const html=body
   .replaceAll('href="'+origin+path+'"','href="'+url+'"')
   .replaceAll('content="'+origin+path+'"','content="'+url+'"')
   .replace('content="'+origin+'/share.svg"','content="'+site.href+'share.png"')
   .replace('</head>','<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="한입만 · 우리 팀 간식 바구니"><meta name="twitter:card" content="summary_large_image"><meta name="referrer" content="no-referrer"></head>')
   .replace(/(href|src)="(\/[^"]*)"/g,(_,attr,local)=>{
    const name=local.slice(1)
    if(pages.has(local))return attr+'="'+pageHref(name,site.pathname)+'"'
    if(files.has(name))return attr+'="'+site.pathname+name+(code.includes(name)?version:'')+'"'
    throw Error('Missing local target: '+local)
   })
  if(!html.includes('출처: GenRank.com')||/localhost|127\.0\.0\.1|noindex|GENRANK_API_KEY|KCA_API_KEY|Bearer /i.test(html))throw Error('Invalid output: '+path)
  files.set(route.slice(site.pathname.length)+'index.html',html)
 }
 files.set('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
  urls.map(url=>'  <url><loc>'+url+'</loc></url>').join('\n')+'\n</urlset>\n')
 return files
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const out=fileURLToPath(new URL('./dist/',import.meta.url))
 const files=staticSite()
 for(const [name,content] of files){
  const target=join(out,name)
  mkdirSync(dirname(target),{recursive:true})
  writeFileSync(target,content)
 }
 console.log('Built '+files.size+' files for '+site.href)
}
