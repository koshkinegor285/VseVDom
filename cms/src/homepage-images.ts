import path from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import type {PayloadRequest} from 'payload'

const assets=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../site/assets')
const categoryImages=new Set(['semena','grunty','udobreniya','instrumenty','prochee'])

// Store the site's initial illustrations as real media relationships so the
// editor and public page display the same selected image.
export async function ensureHomepageImages(data:any,req:PayloadRequest){
  async function assign(target:any,source:string,alt:string){
    if(target.image)return
    const name=`homepage-${path.parse(source).name}.webp`
    const existing=await req.payload.find({collection:'media',where:{filename:{equals:name}},limit:1,depth:0,req})
    if(existing.docs[0]){target.image=existing.docs[0].id;return}
    const buffer=await sharp(path.join(assets,source)).webp({quality:95}).toBuffer()
    const media=await req.payload.create({collection:'media',req,context:{skipCatalogExport:true},data:{alt},file:{data:buffer,name,mimetype:'image/webp',size:buffer.length}})
    target.image=media.id
  }
  for(const block of data?.blocks||[]){
    if(block.blockType==='hero')await assign(block,'garden-hero.webp',block.imageAlt||'Первый экран магазина')
    if(block.blockType==='categories')for(const card of block.cards||[]){
      if(categoryImages.has(card.category))await assign(card,`${card.category}.svg`,card.title||card.category)
    }
  }
}
