import 'dotenv/config'
import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {getPayload} from 'payload'
import config from '../src/payload.config'
import {seedCatalog} from './import-catalog'
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const payload=await getPayload({config})
try {
  const credentials=JSON.parse(await fs.readFile(path.join(base,'local-state.json'),'utf8'))
  const users=await payload.find({collection:'users',limit:1})
  if(!users.totalDocs) await payload.create({collection:'users',data:{...credentials,role:'admin'}})
  const home=await payload.findGlobal({slug:'homepage',draft:true})
  if(!home.blocks?.length) await payload.updateGlobal({slug:'homepage',data:JSON.parse(await fs.readFile(path.resolve(base,'../data/homepage.seed.json'),'utf8'))})
  const settings=await payload.findGlobal({slug:'site-settings'})
  if(!settings.name) await payload.updateGlobal({slug:'site-settings',data:JSON.parse(await fs.readFile(path.resolve(base,'../data/settings.seed.json'),'utf8'))})
  await seedCatalog(payload)
  console.log('CMS готова: пользователь и исходное содержание созданы. Повторный запуск сохраняет правки.')
} finally {await payload.destroy()}
