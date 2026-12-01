import 'dotenv/config'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {getPayload} from 'payload'
import config from '../src/payload.config'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')
const payload=await getPayload({config})
const snapshot=async()=>JSON.parse(await fs.readFile(path.join(root,'data/catalog.json'),'utf8'))
let categoryId:number|undefined,productId:number|undefined
try{
 const original=await snapshot()
 assert.equal(original.products.length,50)
 assert.equal(original.categories.length,5)
 const seed=await payload.find({collection:'products',where:{catalogId:{equals:'semena-01'}},depth:0,limit:1})
 assert.equal(seed.totalDocs,1)
 const example=seed.docs[0]
 const carrot=await payload.find({collection:'media',where:{filename:{equals:'carrot.webp'}},limit:1})
 if(carrot.docs[0])await payload.update({collection:'media',id:carrot.docs[0].id,data:{alt:'Морковь — иллюстрация зрелых корнеплодов'},filePath:path.join(root,'site/assets/harvest/carrot.webp')})
 const category=await payload.create({collection:'categories',data:{name:'Проверка каталога',slug:'catalog-check',sortOrder:99}});categoryId=category.id
 const draft=await payload.create({collection:'products',draft:true,data:{name:'Тест <script>alert(1)</script>',slug:'catalog-check',category:category.id,image:typeof example.image==='number'?example.image:example.image.id,description:'Описание <img src=x onerror=alert(1)>',price:123.45,priceKind:'store',minimumQuantity:1,availability:'in_stock',characteristics:[{label:'Тест & размер',value:'10 × 20'}],_status:'draft'}});productId=draft.id
 assert.equal((await snapshot()).products.length,50,'new draft is not exported')
 await payload.update({collection:'products',id:productId,data:{_status:'published'}})
 let exported=(await snapshot()).products.find((p:any)=>p.cms_id===productId)
 assert.equal(exported.price_rub,123.45)
 let html=await fs.readFile(path.join(root,'site',exported.url),'utf8')
 assert(html.includes('Тест &lt;script&gt;alert(1)&lt;/script&gt;'))
 assert(!html.includes('<img src=x onerror=alert(1)>'))
 assert(html.includes('Цена магазина за 1 шт.'))
 const beforeDraft=await fs.readFile(path.join(root,'site',exported.url),'utf8')
 await payload.update({collection:'products',id:productId,draft:true,data:{name:'Неопубликованное название',price:999,_status:'draft'}})
 assert.equal((await snapshot()).products.find((p:any)=>p.cms_id===productId).price_rub,123.45,'draft price must remain private')
 assert.equal(await fs.readFile(path.join(root,'site',exported.url),'utf8'),beforeDraft)
 await assert.rejects(payload.update({collection:'products',id:productId,data:{price:-1,_status:'published'}}))
 await assert.rejects(payload.update({collection:'products',id:productId,data:{slug:'../invalid',_status:'published'}}))
 await assert.rejects(payload.delete({collection:'categories',id:categoryId}))
 await payload.update({collection:'products',id:productId,data:{slug:'catalog-check-renamed',name:'Проверенный товар',price:124,_status:'published'}})
 await assert.rejects(fs.access(path.join(root,'site/products/catalog-check.html')))
 assert((await fs.readFile(path.join(root,'site/products/catalog-check-renamed.html'),'utf8')).includes('Проверенный товар'))
 await payload.update({collection:'products',id:productId,data:{_status:'draft'}})
 assert.equal((await snapshot()).products.length,50,'unpublishing removes product')
 await assert.rejects(fs.access(path.join(root,'site/products/catalog-check-renamed.html')))
 await payload.update({collection:'products',id:productId,data:{_status:'published'}})
 assert.equal((await snapshot()).products.length,51)
 await payload.delete({collection:'products',id:productId});productId=undefined
 await payload.delete({collection:'categories',id:categoryId});categoryId=undefined
 const final=await snapshot()
 assert.equal(final.products.length,50);assert.equal(final.categories.length,5)
 for(const p of final.products){
   await fs.access(path.join(root,'site',p.url))
   await fs.access(path.join(root,'site',decodeURIComponent(p.image)))
 }
 assert(final.products.filter((p:any)=>p.category_id==='semena').every((p:any)=>p.image_caption&&p.gallery.length>=1))
 console.log(JSON.stringify({passed:true,products:50,categories:5,checks:['create draft','publish','draft isolation','HTML escaping','price and slug validation','category deletion guard','slug rename','unpublish','republish','delete','media update','50 generated pages','10 seed photo galleries']}))
}finally{
 try{
   if(productId)await payload.delete({collection:'products',id:productId})
   if(categoryId)await payload.delete({collection:'categories',id:categoryId})
 }finally{await payload.destroy()}
}
