import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {atomicWrite} from './render-homepage.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const money=value=>new Intl.NumberFormat('ru-RU',{style:'currency',currency:'RUB',minimumFractionDigits:0,maximumFractionDigits:2}).format(value);
export async function renderProductPages(catalog){
  const folder=path.join(root,'site/products');await fs.mkdir(folder,{recursive:true});
  const template=await fs.readFile(path.join(root,'site/catalog.html'),'utf8');
  const expected=new Set();
  for(const product of catalog.products){
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug))throw new Error('Invalid product slug');
    expected.add(`${product.slug}.html`);
    const category=catalog.categories.find(c=>c.id===product.category_id);
    const photos=[{image:product.image,alt:product.image_alt||product.name},...(product.gallery||[])];
    const gallery=`<div class="product-gallery"><div class="product-main-photo"><img id="product-main-photo" src="../${escape(photos[0].image)}" alt="${escape(photos[0].alt)}" width="800" height="800"></div>${photos.length>1?`<div class="product-thumbnails" role="group" aria-label="Фотографии товара">${photos.map((photo,i)=>`<button class="product-thumbnail" type="button" aria-label="Фотография ${i+1}" aria-pressed="${i===0}" data-photo-src="../${escape(photo.image)}" data-photo-alt="${escape(photo.alt||product.name)}"><img src="../${escape(photo.image)}" alt="" width="80" height="80"></button>`).join('')}</div>`:''}</div>`;
    const availability={in_stock:'В наличии',out_of_stock:'Нет в наличии',on_order:'Под заказ'}[product.availability];
    const related=catalog.products.filter(p=>p.category_id===product.category_id&&p.id!==product.id).slice(0,4);
    const main=`<main class="wrap product-page-main">
      <nav class="product-breadcrumbs" aria-label="Хлебные крошки"><a href="../index.html">Главная</a><span>/</span><a href="../catalog.html">Каталог</a><span>/</span><a href="../catalog.html?category=${encodeURIComponent(product.category_id)}">${escape(category?.name)}</a><span>/</span><span aria-current="page">${escape(product.name)}</span></nav>
      <div class="product-layout">${gallery}<div class="product-info"><h1>${escape(product.name)}</h1>${product.manufacturer_article?`<p class="product-article">Артикул: ${escape(product.manufacturer_article)}</p>`:''}<p class="detail-price">${money(product.price_rub)}</p>${availability?`<p class="product-availability">${availability}</p>`:''}<section class="product-characteristics"><h2>Характеристики</h2><dl>${Object.entries(product.characteristics||{}).map(([k,v])=>`<div><dt>${escape(k)}</dt><dd>${escape(v)}</dd></div>`).join('')}${product.brand?`<div><dt>Производитель / бренд</dt><dd>${escape(product.brand)}</dd></div>`:''}</dl></section></div></div>
      <section class="product-description-section"><h2>О товаре</h2><p class="detail-description">${escape(product.description)}</p></section>
      ${related.length?`<section class="related-products"><div class="related-heading"><h2>Ещё в этой категории</h2><a href="../catalog.html?category=${encodeURIComponent(product.category_id)}">Смотреть всё</a></div><div class="related-grid">${related.map(p=>`<a href="${escape(p.slug)}.html"><img src="../${escape(p.image)}" alt="${escape(p.image_alt||p.name)}" loading="lazy" width="350" height="300"><h3>${escape(p.name)}</h3><div class="related-price"><span>${money(p.price_rub)}</span><span>Подробнее</span></div></a>`).join('')}</div></section>`:''}
    </main>`;
    let html=template.replace(/<main class="wrap">[\s\S]*?<\/main>/,()=>main)
      .replace(/<title>[\s\S]*?<\/title>/,()=>`<title>${escape(product.seo_title||product.name+' — Все в дом')}</title>`)
      .replace('</head>',()=>`<meta name="description" content="${escape(product.seo_description||product.description)}"><link rel="stylesheet" href="../assets/product.css"></head>`)
      .replace(/<script[^>]*src="assets\/catalog-(?:data|ui|page)\.js"[^>]*><\/script>/g,'')
      .replace(/(href|src)="(assets\/|index\.html|catalog\.html)/g,'$1="../$2')
      .replace('href="#products"','href="#product-title"')
      .replace('<h1>','<h1 id="product-title">')
      .replace(/«Все в дом» · Локальный каталог · 50 товаров в 5 категориях/,()=>`«Все в дом» · Каталог · Товаров: ${catalog.products.length} · Категорий: ${catalog.categories.length}`)
      .replace('</body>','<script src="../assets/product-page.js" defer></script></body>');
    await atomicWrite(path.join(folder,`${product.slug}.html`),html);
  }
  for(const file of await fs.readdir(folder))if(file.endsWith('.html')&&!expected.has(file))await fs.unlink(path.join(folder,file));
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const catalog=JSON.parse(await fs.readFile(path.join(root,'data/catalog.json'),'utf8'));
  for(const p of catalog.products)p.slug||=p.id;
  await renderProductPages(catalog);
  console.log(`Страницы товаров: ${catalog.products.length}`);
}
