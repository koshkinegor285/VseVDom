import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {createLocalReq,type Payload} from 'payload'
import {exportCatalog} from '../src/export-catalog'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')
export async function seedCatalog(payload:Payload){
  const marker=path.join(root,'cms/data/catalog.seeded.json')
  try {await fs.access(marker);console.log('Каталог уже импортирован; изменения редактора сохранены.');return} catch(error:any){if(error.code!=='ENOENT')throw error}
  const snapshot=path.join(root,'cms/data/catalog.seed.json')
  try {await fs.copyFile(path.join(root,'data/catalog.json'),snapshot,1)}catch(error:any){if(error.code!=='EEXIST')throw error}
  const source=JSON.parse(await fs.readFile(snapshot,'utf8'))
  const context={skipCatalogExport:true}
  const categoryIds=new Map<string,number>()
  for(const [index,category] of source.categories.entries()){
    const existing=await payload.find({collection:'categories',where:{slug:{equals:category.id}},limit:1,depth:0})
    const doc=existing.docs[0]||await payload.create({collection:'categories',context,data:{name:category.name,slug:category.id,sortOrder:index}})
    categoryIds.set(category.id,doc.id)
  }
  for(const [index,product] of source.products.entries()){
    const existing=await payload.find({collection:'products',where:{catalogId:{equals:product.id}},limit:1,draft:true})
    if(existing.totalDocs)continue
    const media=await payload.find({collection:'media',where:{filename:{equals:path.basename(product.image)}},limit:1})
    const image=media.docs[0]||await payload.create({collection:'media',context,data:{alt:product.name},filePath:path.join(root,'site',product.image)})
    const gallery=[]
    for(const photo of product.gallery||[]){
      const found=await payload.find({collection:'media',where:{filename:{equals:path.basename(photo.image)}},limit:1})
      const upload=found.docs[0]||await payload.create({collection:'media',context,data:{alt:photo.alt||product.name},filePath:path.join(root,'site',decodeURIComponent(photo.image))})
      gallery.push({image:upload.id})
    }
    await payload.create({collection:'products',context,data:{name:product.name,slug:product.slug||product.id,catalogId:product.id,category:categoryIds.get(product.category_id)!,brand:product.brand,article:product.manufacturer_article,image:image.id,imageCaption:product.image_caption||'',gallery,description:product.description,packaging:product.packaging,characteristics:Object.entries(product.characteristics||{}).map(([label,value])=>({label,value:String(value)})),price:product.price_rub,priceKind:product.price_kind||'external_reference',priceCheckedOn:product.price_checked_on,minimumQuantity:product.reference_minimum_quantity||1,availability:product.availability||'not_confirmed',sortOrder:index,_status:'published'}})
  }
  await exportCatalog(await createLocalReq({},payload))
  await fs.writeFile(marker,JSON.stringify({importedAt:new Date().toISOString(),products:source.products.length})+'\n')
  console.log(`Каталог импортирован: ${source.products.length} товаров.`)
}
