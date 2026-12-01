import 'dotenv/config'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {APIError,buildConfig,type Access,type CollectionConfig} from 'payload'
import {sqliteAdapter} from '@payloadcms/db-sqlite'
import {ru} from '@payloadcms/translations/languages/ru'
import {en} from '@payloadcms/translations/languages/en'
import sharp from 'sharp'
import {Home,Settings} from './content'
import {Categories,Products} from './catalog'
import {exportCatalog} from './export-catalog'
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const serverURL=new URL(process.env.CMS_PUBLIC_URL||'http://127.0.0.1:4196').origin
const authenticated:Access=({req})=>Boolean(req.user)
const admin:Access=({req})=>req.user?.role==='admin'
const Users:CollectionConfig={
  slug:'users',labels:{singular:'Пользователь',plural:'Пользователи'},auth:{cookies:{secure:serverURL.startsWith('https://')}},
  admin:{useAsTitle:'email',group:'Администрирование'},
  access:{create:admin,delete:admin,read:({req})=>req.user?.role==='admin'||(req.user?{id:{equals:req.user.id}}:false),update:({req})=>req.user?.role==='admin'||(req.user?{id:{equals:req.user.id}}:false)},
  fields:[{name:'role',label:'Роль',type:'select',required:true,defaultValue:'editor',options:[{label:'Администратор',value:'admin'},{label:'Редактор сайта',value:'editor'}],access:{create:({req})=>req.user?.role==='admin',update:({req})=>req.user?.role==='admin'}}],
}
const Media:CollectionConfig={
  slug:'media',labels:{singular:'Изображение',plural:'Медиатека'},admin:{group:'Сайт',useAsTitle:'alt'},
  access:{read:authenticated,create:authenticated,update:authenticated,delete:admin},
  upload:{staticDir:path.resolve(base,'../site/uploads'),mimeTypes:['image/jpeg','image/png','image/webp','image/avif'],disableLocalStorage:false},
  hooks:{afterChange:[async({doc,req})=>{if(!req.context.skipCatalogExport)await exportCatalog(req);return doc}],beforeDelete:[async({id,req})=>{
    for(const draft of [false,true]){
      const used=await req.payload.find({collection:'products',where:{or:[{image:{equals:id}},{'gallery.image':{equals:id}}]},draft,limit:1,depth:0,req})
      if(used.totalDocs)throw new APIError('Изображение используется товаром. Сначала замените его в товаре и сохраните изменения.',400)
    }
  }]},
  fields:[{name:'alt',label:'Описание изображения',type:'text',required:true}],
}
if(!process.env.PAYLOAD_SECRET) throw new Error('Выполните npm run cms:setup для создания локальной конфигурации')
export default buildConfig({
  telemetry:false,secret:process.env.PAYLOAD_SECRET,serverURL,
  cors:[serverURL],csrf:[serverURL],
  admin:{user:'users',avatar:'default',importMap:{baseDir:base},meta:{titleSuffix:'— Все в дом'}},
  i18n:{fallbackLanguage:'ru',supportedLanguages:{ru,en}},
  collections:[Users,Media,Categories,Products],globals:[Home,Settings],sharp,
  db:sqliteAdapter({client:{url:process.env.DATABASE_URI||`file:${path.join(base,'data/content.db')}`},push:true}),
  typescript:{outputFile:path.join(base,'src/payload-types.ts')},
})
