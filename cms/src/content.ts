import type {Block, Field, GlobalConfig} from 'payload'
import {exportGlobal} from './export-content'
import {ensureHomepageImages} from './homepage-images'

const text = (name:string,label:string,required=true):Field => ({name,label,type:'text',required})
const area = (name:string,label:string,required=true):Field => ({name,label,type:'textarea',required,admin:{description:'Переносы строк сохраняются. HTML вводить не нужно.'}})
const image = ():Field => ({name:'image',label:'Изображение',type:'upload',relationTo:'media'})
const enabled = ():Field => ({name:'enabled',label:'Показывать блок',type:'checkbox',defaultValue:true})
const paragraphs = ():Field => ({name:'paragraphs',label:'Абзацы',labels:{singular:'Абзац',plural:'Абзацы'},type:'array',minRows:1,fields:[area('text','Текст абзаца')]})
const authenticated = ({req}:any) => Boolean(req.user)
const categories = [{label:'Семена',value:'semena'},{label:'Грунты и субстраты',value:'grunty'},{label:'Удобрения',value:'udobreniya'},{label:'Садовые инструменты',value:'instrumenty'},{label:'Сопутствующие товары',value:'prochee'}]
const Hero:Block = {slug:'hero',labels:{singular:'Первый экран',plural:'Первый экран'},fields:[enabled(),text('eyebrow','Подпись над заголовком',false),area('heading','Заголовок'),area('description','Описание'),text('catalogButton','Кнопка каталога'),text('visitButton','Кнопка магазина'),image(),text('imageAlt','Описание фотографии для доступности'),...['caption','captionNote'].map(name=>({name,type:'text' as const,admin:{hidden:true}}))]}
const Categories:Block = {slug:'categories',labels:{singular:'Категории товаров',plural:'Категории товаров'},fields:[enabled(),area('heading','Заголовок'),{name:'description',type:'textarea',admin:{hidden:true}},area('notice','Примечание к ассортименту'),{name:'cards',label:'Плитки категорий',type:'array',minRows:1,maxRows:10,fields:[{name:'category',label:'Категория каталога',type:'select',required:true,options:categories},text('title','Название плитки'),text('description','Описание',false),text('button','Текст ссылки'),{name:'compact',label:'Компактная плитка (нижний ряд)',type:'checkbox',defaultValue:false},image()]}]}
const About:Block = {slug:'about',labels:{singular:'О магазине',plural:'О магазине'},fields:[enabled(),area('heading','Заголовок'),paragraphs(),text('visitLink','Ссылка к адресу'),area('sideHeading','Заголовок справа'),area('sideText','Текст справа'),text('catalogButton','Кнопка каталога')]}
// Retain earlier contact fields in the database and version history.
const Contacts:Block = {slug:'contacts',labels:{singular:'Адрес и график',plural:'Адрес и график'},fields:[enabled(),area('heading','Заголовок'),text('mapButton','Кнопка карты'),...['description','note','mapNote'].map(name=>({name,type:'textarea' as const,admin:{hidden:true}}))]}
const Faq:Block = {slug:'faq',labels:{singular:'Вопросы и ответы',plural:'Вопросы и ответы'},fields:[enabled(),area('heading','Заголовок'),area('description','Описание',false),{name:'items',label:'Вопросы',type:'array',minRows:1,fields:[text('question','Вопрос'),area('answer','Ответ')]}]}
const TextBlock:Block = {slug:'text',labels:{singular:'Текстовый блок',plural:'Текстовые блоки'},fields:[enabled(),area('heading','Заголовок'),paragraphs(),{name:'appearance',label:'Оформление',type:'select',defaultValue:'regular',options:[{label:'Обычный раздел',value:'regular'},{label:'Компактный текст',value:'compact'}]}]}

export const Home:GlobalConfig = {
  slug:'homepage',label:'Главная страница',
  access:{read:authenticated,update:authenticated,readVersions:authenticated},
  admin:{group:'Сайт',preview:()=> process.env.SITE_PUBLIC_URL||'http://127.0.0.1:4195/'},
  versions:{drafts:true,max:30},
  hooks:{beforeValidate:[async ({data,req})=>{await ensureHomepageImages(data,req);return data}],afterChange:[async ({doc,req}) => {
    if(doc._status === 'published') await exportGlobal('homepage',doc,req)
    else {
      // Saving a draft leaves the main document published; unpublishing changes it.
      const current=await req.payload.findGlobal({slug:'homepage',draft:false,depth:0,req})
      if(current._status==='draft') await exportGlobal('homepage',current,req)
    }
    return doc
  }]},
  fields:[{type:'tabs',tabs:[
    {label:'Блоки страницы',description:'Добавляйте блоки, меняйте их порядок перетаскиванием и скрывайте флажком «Показывать блок». Черновики не меняют сайт. Кнопка публикации обновляет страницу без пересборки.',fields:[{name:'blocks',label:'Блоки',type:'blocks',minRows:1,maxRows:24,blocks:[Hero,Categories,About,Contacts,Faq,TextBlock],validate:(value:any)=> {
      const singleton = ['hero','categories','about','contacts','faq']
      for(const type of singleton) if((value||[]).filter((block:any)=>block.blockType===type).length>1) return 'Первый экран, категории, описание, адрес и FAQ можно добавить только по одному. Текстовых блоков может быть несколько.'
      return true
    }}]},
    {label:'SEO',fields:[text('seoTitle','Заголовок страницы (title)'),area('seoDescription','Описание для поиска')]},
  ]}],
}
export const Settings:GlobalConfig = {
  slug:'site-settings',label:'Настройки сайта',
  access:{read:authenticated,update:authenticated,readVersions:authenticated},
  admin:{group:'Сайт'},versions:{max:30},
  hooks:{afterChange:[async ({doc,req})=>{await exportGlobal('site-settings',doc,req);return doc}]},
  fields:[{type:'tabs',tabs:[
    {label:'Магазин',fields:[text('name','Название магазина'),text('brandDescription','Подпись под названием'),text('tagline','Верхняя строка'),text('city','Город'),text('street','Улица и дом'),text('days','Дни работы'),text('shortDays','Дни работы кратко'),text('hours','Часы работы'),text('openingHoursSchema','График для поисковых систем'),{name:'mapUrl',label:'Ссылка на карту',type:'text',required:true,validate:(v:any)=>{try {const u=new URL(v);return u.protocol==='https:' && ['2gis.ru','yandex.ru','yandex.com','ya.ru'].includes(u.hostname) || 'Введите HTTPS-ссылку на 2ГИС или Яндекс Карты'}catch{return 'Введите корректную HTTPS-ссылку на 2ГИС или Яндекс Карты'}}},text('phone','Телефон',false)]},
    {label:'Шапка и меню',fields:[text('headerVisitLabel','Подпись ссылки на магазин'),text('searchPlaceholder','Подсказка поиска'),text('navNote','Примечание в навигации',false),{name:'navigation',label:'Пункты меню',type:'array',maxRows:4,fields:[{name:'target',label:'Раздел',type:'select',required:true,options:[{label:'Каталог',value:'catalog'},{label:'О магазине',value:'about'},{label:'Адрес',value:'contacts'},{label:'Вопросы',value:'faq'}]},text('label','Название пункта')]}]},
    {label:'Подвал',fields:[area('footerTagline','Подпись магазина'),text('footerCatalogTitle','Заголовок списка категорий'),text('footerStoreTitle','Заголовок навигации'),text('footerContactsTitle','Заголовок контактов'),text('footerNotice','Примечание внизу страницы')]},
    {label:'Окно каталога',fields:[text('catalogTitle','Подпись над каталогом'),area('catalogNotice','Примечание к ассортименту'),text('catalogSearchPlaceholder','Подсказка поиска'),text('catalogVisitButton','Кнопка перехода к магазину')]},
  ]}],
}
