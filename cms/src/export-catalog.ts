import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import type {PayloadRequest} from 'payload'
import {atomicWrite} from '../../scripts/render-homepage.mjs'
import {renderProductPages} from '../../scripts/render-products.mjs'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')
let queue:Promise<unknown>=Promise.resolve()
export async function exportCatalog(req:PayloadRequest){
  const run=queue.catch(()=>{}).then(async()=>{
    const categories=await req.payload.find({collection:'categories',pagination:false,sort:'sortOrder',depth:0,req})
    const products=await req.payload.find({collection:'products',pagination:false,sort:'sortOrder',depth:2,draft:false,where:{_status:{equals:'published'}},req})
    const imagePath=(image:any)=>image?.filename?'uploads/'+encodeURIComponent(path.basename(image.filename)):null
    const exported=products.docs.map((doc:any)=>{
      const minimum=doc.minimumQuantity||1
      const priceNote=doc.priceKind==='external_reference'?'Справочная цена за 1 шт.' :'Цена магазина за 1 шт.'
      const characteristics=Object.fromEntries((doc.characteristics||[]).map((x:any)=>[x.label,x.value]))
      if(doc.packaging&&!characteristics['Фасовка'])characteristics['Фасовка']=doc.packaging
      return {id:doc.catalogId||`product-${doc.id}`,cms_id:doc.id,slug:doc.slug,url:`products/${doc.slug}.html`,category_id:doc.category.slug,name:doc.name,brand:doc.brand||'',manufacturer_article:doc.article||null,description:doc.description,packaging:doc.packaging||'',specification:Object.values(characteristics).join('; '),characteristics,image:imagePath(doc.image),image_alt:doc.image?.alt||doc.name,image_caption:doc.imageCaption||'',gallery:(doc.gallery||[]).map((x:any)=>({image:imagePath(x.image),alt:x.image?.alt||doc.name})).filter((x:any)=>x.image),price_rub:doc.price,price_kind:doc.priceKind,price_checked_on:doc.priceCheckedOn?.slice(0,10)||null,reference_minimum_quantity:minimum,price_note:priceNote+(minimum>1?` ${doc.priceKind==='external_reference'?'У внешнего продавца':'Заказ'} от ${minimum} шт.`:''),availability:doc.availability||'not_confirmed',publish:false,seo_title:doc.seoTitle||'',seo_description:doc.seoDescription||''}
    })
    if(exported.some((p:any)=>!p.image))throw new Error('У опубликованного товара отсутствует изображение')
    const catalog={schema_version:3,prepared_on:new Date().toISOString().slice(0,10),status:'cms_managed_local_catalog',notice:'В каталоге могут быть справочные цены внешних продавцов. Цены и наличие магазина указаны в карточке товара.',categories:categories.docs.map((c:any)=>({id:c.slug,name:c.name})),products:exported}
    await renderProductPages(catalog)
    const json=JSON.stringify(catalog,null,2)+'\n'
    await atomicWrite(path.join(root,'data/catalog.json'),json)
    await atomicWrite(path.join(root,'site/data/catalog.json'),json)
    await atomicWrite(path.join(root,'site/assets/catalog-data.js'),'window.vseVDomCatalog = '+JSON.stringify(catalog).replaceAll('<','\\u003c')+';\n')
    await atomicWrite(path.join(root,'cms/data/catalog.published.json'),json)
    const markdown=['# Каталог «Все в дом»','',catalog.notice,'']
    const plain=(value:any)=>String(value??'').replaceAll('<','&lt;').replaceAll('>','&gt;')
    for(const category of catalog.categories){
      markdown.push('## '+plain(category.name),'')
      for(const product of exported.filter((p:any)=>p.category_id===category.id)){
        markdown.push('### '+plain(product.name),'',`![${plain(product.image_alt)}](site/${product.image})`,'',product.image_caption,'',`**${product.price_rub} ₽** · ${plain(product.brand)}`,'',product.price_note,'',plain(product.description),'')
        for(const [key,value] of Object.entries(product.characteristics))markdown.push(`- ${plain(key)}: ${plain(value)}`)
        markdown.push('')
      }
    }
    await atomicWrite(path.join(root,'CATALOG.md'),markdown.join('\n'))
  })
  queue=run
  await run
}
