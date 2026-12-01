import type {Field, FieldHook} from 'payload'

const letters:Record<string,string>={а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya'}

export function catalogSlugField(collection:'products'|'categories'):Field {
  const generate:FieldHook=async({value,originalDoc,siblingData,req,operation})=>{
    // Keep published links stable, including when a name changes.
    if(operation==='update'&&originalDoc?.slug)return originalDoc.slug
    // Preserve addresses supplied by the initial catalog import.
    if(value)return value
    const base=String(siblingData.name||'').toLowerCase()
      .replace(/[а-яё]/g,letter=>letters[letter])
      .normalize('NFKD').replace(/[\u0300-\u036f]/g,'')
      .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||collection
    let slug=base
    let suffix=1
    while((await req.payload.find({collection,where:{slug:{equals:slug}},draft:collection==='products',limit:1,depth:0,req})).totalDocs){
      slug=`${base}-${++suffix}`
    }
    return slug
  }
  return {name:'slug',label:'Адрес страницы',type:'text',required:true,unique:true,
    validate:(v:any)=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v||'')||'Используйте латинские буквы, цифры и дефисы.',
    admin:{hidden:true,readOnly:true},hooks:{beforeValidate:[generate]}}
}
