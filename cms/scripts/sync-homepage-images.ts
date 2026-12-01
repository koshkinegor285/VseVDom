import 'dotenv/config'
import {createLocalReq,getPayload} from 'payload'
import config from '../src/payload.config'
import {ensureHomepageImages} from '../src/homepage-images'
import {exportGlobal} from '../src/export-content'

const payload=await getPayload({config})
try {
  const req=await createLocalReq({},payload)
  const published=await payload.findGlobal({slug:'homepage',draft:false,depth:0})
  const draft=await payload.findGlobal({slug:'homepage',draft:true,depth:0})
  const hasDraft=draft._status==='draft'
  await ensureHomepageImages(published,req)
  await payload.updateGlobal({slug:'homepage',data:published,req})
  if(hasDraft){
    await ensureHomepageImages(draft,req)
    await payload.updateGlobal({slug:'homepage',data:draft,draft:true,req})
  }
  await exportGlobal('homepage',published,req)
  console.log('Изображения главной страницы привязаны к медиатеке; текущие изображения сохранены.')
} finally {await payload.destroy()}
