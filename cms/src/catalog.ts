import type {CollectionConfig} from 'payload'
import {APIError} from 'payload'
import {exportCatalog} from './export-catalog'
import {catalogSlugField} from './catalog-slug'

const authenticated=({req}:any)=>Boolean(req.user)
const changed=async({doc,req}:any)=>{if(!req.context.skipCatalogExport)await exportCatalog(req);return doc}
const deleted=async({req}:any)=>{if(!req.context.skipCatalogExport)await exportCatalog(req)}

export const Categories:CollectionConfig={
  slug:'categories',labels:{singular:'Категория',plural:'Категории'},
  admin:{group:'Каталог',useAsTitle:'name',defaultColumns:['name','sortOrder']},
  access:{read:authenticated,create:authenticated,update:authenticated,delete:authenticated},
  hooks:{afterChange:[changed],afterDelete:[deleted],beforeDelete:[async({id,req})=>{
    for(const draft of [false,true]){
      const products=await req.payload.find({collection:'products',where:{category:{equals:id}},draft,limit:1,depth:0,req})
      if(products.totalDocs)throw new APIError('Сначала перенесите или удалите товары этой категории, включая черновики.',400)
    }
  }]},
  fields:[{name:'name',label:'Название',type:'text',required:true},catalogSlugField('categories'),{name:'sortOrder',label:'Порядок в каталоге',type:'number',defaultValue:0}],
}

export const Products:CollectionConfig={
  slug:'products',labels:{singular:'Товар',plural:'Товары'},
  admin:{group:'Каталог',useAsTitle:'name',defaultColumns:['name','category','price','priceKind','_status'],description:'Публикация обновляет каталог и страницу товара. Черновики видны только в панели. После изменения обновите страницу сайта.'},
  access:{read:authenticated,create:authenticated,update:authenticated,delete:authenticated,readVersions:authenticated},
  versions:{drafts:true,maxPerDoc:30},
  hooks:{afterChange:[changed],afterDelete:[deleted]},
  fields:[{type:'tabs',tabs:[
    {label:'Товар',fields:[
      {name:'name',label:'Название',type:'text',required:true},catalogSlugField('products'),
      {name:'category',label:'Категория',type:'relationship',relationTo:'categories',required:true},
      {name:'brand',label:'Бренд',type:'text'},
      {name:'article',label:'Артикул производителя',type:'text'},
      {name:'image',label:'Фотография',type:'upload',relationTo:'media',required:true},
      {name:'imageCaption',label:'Подпись к главной фотографии',type:'text',admin:{description:'Например: Иллюстрация культуры; внешний вид конкретного сорта может отличаться.'}},
      {name:'gallery',label:'Дополнительные фотографии',type:'array',fields:[{name:'image',label:'Изображение',type:'upload',relationTo:'media',required:true}]},
      {name:'description',label:'Описание',type:'textarea',required:true},
      {name:'packaging',label:'Фасовка / единица продажи',type:'text',admin:{description:'Например: 10 л, 100 г, 1 шт.'}},
      {name:'characteristics',label:'Характеристики',type:'array',fields:[{name:'label',label:'Характеристика',type:'text',required:true},{name:'value',label:'Значение',type:'text',required:true}]},
    ]},
    {label:'Цена и наличие',fields:[
      {name:'price',label:'Цена, ₽',type:'number',min:0,required:true,validate:(v:any)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&Math.abs(v*100-Math.round(v*100))<0.00001||'Введите цену от 0 с точностью до копейки.'},
      {name:'priceKind',label:'Тип цены',type:'select',required:true,defaultValue:'store',options:[{label:'Цена магазина',value:'store'},{label:'Справочная цена внешнего продавца',value:'external_reference'}]},
      {name:'priceCheckedOn',label:'Дата проверки справочной цены',type:'date'},
      {name:'minimumQuantity',label:'Минимальное количество для указанной цены',type:'number',min:1,defaultValue:1,required:true,validate:(v:any)=>Number.isInteger(v)&&v>=1||'Введите целое число от 1.'},
      {name:'availability',label:'Наличие в магазине',type:'select',required:true,defaultValue:'not_confirmed',options:[{label:'Не подтверждено',value:'not_confirmed'},{label:'В наличии',value:'in_stock'},{label:'Нет в наличии',value:'out_of_stock'},{label:'Под заказ',value:'on_order'}]},
    ]},
    {label:'Настройки',fields:[
      {name:'sortOrder',label:'Порядок в каталоге',type:'number',defaultValue:0},
      {name:'seoTitle',label:'Заголовок страницы (title)',type:'text'},
      {name:'seoDescription',label:'Описание для поиска',type:'textarea'},
      {name:'catalogId',label:'Код импорта',type:'text',unique:true,admin:{readOnly:true,description:'Служебный код для повторного импорта без дубликатов.'}},
    ]},
  ]}],
}
