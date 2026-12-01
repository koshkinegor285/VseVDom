import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import type {PayloadRequest} from 'payload'
import {renderHomepage,atomicWrite} from '../../scripts/render-homepage.mjs'

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')
// Every exported snapshot contains published content only. Drafts never call this hook.
async function populateImages(value:any, req:PayloadRequest):Promise<any> {
  if(Array.isArray(value)) return Promise.all(value.map(item=>populateImages(item,req)))
  if(!value || typeof value!=='object') return value
  const result:any={...value}
  for(const [key,item] of Object.entries(value)) {
    if(key==='image' && (typeof item==='number' || typeof item==='string')) result[key]=await req.payload.findByID({collection:'media',id:item,depth:0,req})
    else if(item && typeof item==='object') result[key]=await populateImages(item,req)
  }
  return result
}
async function readSnapshot(slug:string) {
  try {return JSON.parse(await fs.readFile(path.join(root,'cms/data',`${slug}.published.json`),'utf8'))}
  catch(error:any) {if(error.code!=='ENOENT') throw error;return JSON.parse(await fs.readFile(path.join(root,'data',slug==='homepage'?'homepage.seed.json':'settings.seed.json'),'utf8'))}
}
let exportQueue:Promise<unknown>=Promise.resolve()
export async function exportGlobal(slug:'homepage'|'site-settings', doc:any, req:PayloadRequest) {
  const populated=await populateImages(doc,req)
  const run=exportQueue.catch(()=>{}).then(async()=>{
    const home=slug==='homepage'?populated:await readSnapshot('homepage')
    const settings=slug==='site-settings'?populated:await readSnapshot('site-settings')
    const html=await renderHomepage(home,settings)
    await atomicWrite(path.join(root,'cms/data',`${slug}.published.json`),JSON.stringify(populated,null,2)+'\n')
    await atomicWrite(path.join(root,'site/index.html'),html)
  })
  exportQueue=run
  await run
}
