import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const lines = value => escape(value).replaceAll('\n', '<br>');
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
const url = value => {try {const parsed = new URL(value);return ['https:','http:'].includes(parsed.protocol) ? escape(parsed.href) : '#contacts';} catch {return '#contacts';}};
const image = (media, fallback) => media && typeof media === 'object' && media.filename ? `uploads/${encodeURIComponent(media.filename)}` : fallback;
const catalogAction = (label, className = 'button button-light') => `<button class="${className}" type="button" data-category="all">${escape(label)}</button>`;
const mapEmbed = settings => {
  if(new URL(settings.mapUrl).hostname === '2gis.ru') return 'assets/store-map.html';
  const organization = String(settings.mapUrl || '').match(/\/org\/(?:[^/]+\/)?(\d+)/)?.[1];
  const query = organization ? `ol=biz&oid=${organization}` : `mode=search&text=${encodeURIComponent(`${settings.city}, ${settings.street}`)}`;
  return `https://yandex.ru/map-widget/v1/?${query}&z=16`;
};

export async function renderHomepage(home, settings) {
  let html = await fs.readFile(path.join(root,'site/template.html'),'utf8');
  const enabled = home._status === 'draft' ? [] : (home.blocks || []).filter(block => block.enabled !== false);
  const anchors = new Set(enabled.map(block => ({hero:'hero',categories:'catalog',about:'about',contacts:'contacts',faq:'faq'})[block.blockType]).filter(Boolean));
  const visitHref = anchors.has('contacts') ? '#contacts' : url(settings.mapUrl);
  const navigation = (settings.navigation || []).filter(link => anchors.has(link.target));
  const nav = navigation.map(link => `<a ${link.target === 'catalog' ? 'class="nav-catalog"' : ''} href="${link.target === 'catalog' ? 'catalog.html' : '#' + escape(link.target)}">${link.target === 'catalog' ? icon('grid') : ''}${escape(link.label)}</a>`).join('');
  const catalogVisit = label => `<a class="button button-light" href="${visitHref}">${escape(label)}</a>`;
  const sharedAddress = `<span class="store-city">${icon('pin')}${escape(settings.city)}</span><h3>${escape(settings.street)}</h3><p>${icon('clock')}${escape(settings.days)}<br><strong>${escape(settings.hours)}</strong></p>${settings.phone ? `<a class="store-phone" href="tel:${escape(settings.phone.replace(/[^+\d]/g,''))}">${escape(settings.phone)}</a>` : ''}`;
  const blocks = enabled.map(block => {
    const b = block;
    if(b.blockType === 'hero') return `<section class="wrap hero" aria-labelledby="hero-title"><div class="hero-copy"><p class="hero-location">${escape(b.eyebrow)}</p><h1 id="hero-title">${lines(b.heading)}</h1><p class="hero-description">${lines(b.description)}</p><div class="hero-actions">${catalogAction(b.catalogButton,'button')}${catalogVisit(b.visitButton)}</div><div class="hero-caption">${icon('pin')}<span>${escape(settings.street)}<br><strong>${escape(settings.shortDays)} ${escape(settings.hours)}</strong></span></div></div><figure class="hero-photo"><img src="${image(b.image,'assets/garden-hero.webp')}" width="1400" height="933" alt="${escape(b.imageAlt || b.image?.alt)}" fetchpriority="high"></figure></section>`;
    if(b.blockType === 'categories') {
      const card = (c,compact) => compact ? `<a href="#catalog-${escape(c.category)}" data-category="${escape(c.category)}"><img src="${image(c.image,`assets/${escape(c.category)}.svg`)}" width="180" height="120" alt="" loading="lazy"><div><h3>${escape(c.title)}</h3><p>${escape(c.description)}</p></div><span>${escape(c.button)}</span></a>` : `<a class="category-tile" href="#catalog-${escape(c.category)}" data-category="${escape(c.category)}"><div><h3>${escape(c.title)}</h3><p>${escape(c.description)}</p></div><img src="${image(c.image,`assets/${escape(c.category)}.svg`)}" width="520" height="300" alt="${escape(c.image?.alt || c.title)}" loading="lazy"><span>${escape(c.button)}</span></a>`;
      return `<section class="wrap section" id="catalog" aria-labelledby="catalog-title"><div class="section-head"><h2 id="catalog-title">${lines(b.heading)}</h2></div><div class="category-grid">${(b.cards||[]).filter(c=>!c.compact).map(c=>card(c,false)).join('')}</div><div class="secondary-categories">${(b.cards||[]).filter(c=>c.compact).map(c=>card(c,true)).join('')}</div><p class="small-note">${escape(b.notice)}</p></section>`;
    }
    if(b.blockType === 'about') return `<section class="featured section" id="about" aria-labelledby="about-title"><div class="wrap about-layout"><div><h2 id="about-title">${lines(b.heading)}</h2>${(b.paragraphs||[]).map(p=>`<p>${lines(p.text)}</p>`).join('')}<a class="text-link" href="${visitHref}">${escape(b.visitLink)}</a></div><div class="visit-note">${icon('leaf')}<h3>${lines(b.sideHeading).replaceAll('<br>',' <br>')}</h3><p>${lines(b.sideText)}</p>${catalogAction(b.catalogButton)}</div></div></section>`;
    if(b.blockType === 'contacts') return `<section class="wrap section contacts-layout" id="contacts" aria-labelledby="contacts-title"><div class="contacts-heading"><h2 id="contacts-title">${lines(b.heading)}</h2></div><article class="store">${sharedAddress}<a class="button" data-map-link href="${url(settings.mapUrl)}" target="_blank" rel="noopener noreferrer">${escape(b.mapButton)}</a></article><div class="store-map"><iframe src="${escape(mapEmbed(settings))}" title="${escape(settings.name)} — ${escape(settings.street)} на карте" width="720" height="400" loading="lazy" allowfullscreen></iframe></div></section>`;
    if(b.blockType === 'faq') return `<section class="wrap section faq" id="faq" aria-labelledby="faq-title"><div><h2 id="faq-title">${lines(b.heading)}</h2><p class="section-description">${lines(b.description)}</p></div><div>${(b.items||[]).map(item=>`<details><summary>${escape(item.question)}</summary><p>${lines(item.answer)}</p></details>`).join('')}</div></section>`;
    if(b.blockType === 'text') return `<section class="wrap ${b.appearance === 'compact' ? 'seo-copy' : 'section content-section'}"><h2>${lines(b.heading)}</h2>${(b.paragraphs||[]).map(p=>`<p>${lines(p.text)}</p>`).join('')}</section>`;
    return '';
  }).join('');
  const header = `<div class="topline"><div class="wrap"><span>${icon('pin')}${escape(settings.city)}</span><span class="topline-tag">${escape(settings.tagline)}</span><span>${icon('clock')}${escape(settings.shortDays)} ${escape(settings.hours)}</span></div></div><header><div class="wrap header-main"><a class="logo" href="./" aria-label="${escape(settings.name)} — главная"><svg class="brand-mark" viewBox="0 0 48 48" aria-hidden="true"><path d="M6 22 24 7l18 15M11 20v21h26V20"/><path d="M24 37V22m0 8c-8 0-11-4-10-10 7-1 10 3 10 10Zm0 4c0-8 4-11 11-10-1 7-4 10-11 10Z"/></svg><span>${escape(settings.name)}<small>${escape(settings.brandDescription)}</small></span></a><form class="search" role="search"><label class="sr" for="header-search">Поиск по каталогу</label><input id="header-search" type="search" placeholder="${escape(settings.searchPlaceholder)}" maxlength="100"><button type="submit" aria-label="Найти товары">${icon('search')}</button></form><a class="header-address" href="${visitHref}">${icon('pin')}<span>${escape(settings.street)}<small>${escape(settings.headerVisitLabel)}</small></span></a><button class="menu-toggle" type="button" aria-label="Открыть меню" aria-controls="main-nav" aria-expanded="false">${icon('menu')}</button></div><nav class="wrap nav" id="main-nav" aria-label="Основная навигация">${nav}</nav></header>`;
  const categories = JSON.parse(await fs.readFile(path.join(root,'data/catalog.json'),'utf8')).categories;
  const footer = `<footer><div class="wrap footer-grid"><div><a class="footer-brand" href="./">${escape(settings.name)}</a><p>${lines(settings.footerTagline)}</p></div><div><h2>${escape(settings.footerCatalogTitle)}</h2>${categories.map(c=>`<a href="#catalog-${escape(c.id)}" data-category="${escape(c.id)}">${escape(c.name)}</a>`).join('')}</div><div><h2>${escape(settings.footerStoreTitle)}</h2>${navigation.map(link=>`<a href="${link.target === 'catalog' ? 'catalog.html' : '#' + escape(link.target)}">${escape(link.label)}</a>`).join('')}</div><div><h2>${escape(settings.footerContactsTitle)}</h2><p>г. ${escape(settings.city)}<br>ул. ${escape(settings.street)}</p><p>${escape(settings.shortDays)} ${escape(settings.hours)}</p><a class="footer-map" href="${visitHref}">${escape(settings.headerVisitLabel)}</a></div></div><div class="wrap footer-bottom"><span>© <span id="year">${new Date().getFullYear()}</span> «${escape(settings.name)}»</span><span>${escape(settings.footerNotice)}</span></div></footer>`;
  html = html.replace(/<title>[\s\S]*?<\/title>/,()=>`<title>${escape(home.seoTitle)}</title>`)
    .replace(/<meta name="description"[^>]*>/,()=>`<meta name="description" content="${escape(home.seoDescription)}">`)
    .replace(/<meta property="og:title"[^>]*>/,()=>`<meta property="og:title" content="${escape(home.seoTitle)}">`)
    .replace(/<meta property="og:description"[^>]*>/,()=>`<meta property="og:description" content="${escape(home.seoDescription)}">`)
    .replace(/<div class="topline">[\s\S]*?<\/header>/,()=>header)
    .replace(/<main id="main">[\s\S]*?<\/main>/,()=>`<main id="main">${home._status==='draft' ? `<section class="wrap section"><h1>Страница обновляется</h1><p>${escape(settings.name)}: ${escape(settings.city)}, ${escape(settings.street)}. ${escape(settings.shortDays)} ${escape(settings.hours)}.</p></section>` : `${anchors.has('hero') ? '' : `<h1 class="sr">${escape(settings.name)}</h1>`}${blocks}`}</main>`)
    .replace(/<footer>[\s\S]*?<\/footer>/,()=>footer);
  const mobile = [['catalog','grid','Каталог'],['contacts','pin',settings.headerVisitLabel],['faq','leaf','Вопросы']].filter(([id])=>anchors.has(id));
  html = html.replace(/<nav class="mobile-bar"[\s\S]*?<\/nav>/,()=>`<nav class="mobile-bar" aria-label="Быстрая навигация" style="grid-template-columns:repeat(${mobile.length || 1},1fr)">${mobile.map(([id,ico,label])=>`<a href="#${id}">${icon(ico)}${escape(label)}</a>`).join('')}</nav>`);
  html = html.replace('<p>Каталог «Все в дом»</p>',()=>`<p>${escape(settings.catalogTitle)}</p>`)
    .replace(/<p class="catalog-notice">[\s\S]*?<\/p>/,()=>`<p class="catalog-notice">${escape(settings.catalogNotice)}</p>`)
    .replace('placeholder="Название, бренд или назначение"',()=>`placeholder="${escape(settings.catalogSearchPlaceholder)}"`)
    .replace(/<div class="dialog-footer">[\s\S]*?<\/div><\/dialog>/,()=>`<div class="dialog-footer"><a href="catalog.html">Открыть полный каталог</a><span>За покупками — ${escape(settings.street)}</span><button class="button" id="dialog-visit" type="button" data-destination="${visitHref}">${escape(settings.catalogVisitButton)}</button></div></dialog>`)
    .replace(/<noscript>[\s\S]*?<\/noscript>/,()=>`<noscript><div class="noscript-note">Поиск и просмотр подборки требуют JavaScript. Адрес магазина: ${escape(settings.city)}, ${escape(settings.street)}. ${escape(settings.shortDays)} ${escape(settings.hours)}.</div></noscript>`);
  const schema = {'@context':'https://schema.org','@type':'Store',name:settings.name,description:settings.brandDescription,address:{'@type':'PostalAddress',addressLocality:settings.city,streetAddress:settings.street,addressCountry:'RU'},openingHours:[settings.openingHoursSchema],...(settings.phone ? {telephone:settings.phone} : {})};
  html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,()=>`<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>`);
  return html;
}

export async function atomicWrite(file, content) {
  await fs.mkdir(path.dirname(file),{recursive:true});
  const temporary = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  await fs.writeFile(temporary,content,'utf8');
  await fs.rename(temporary,file);
}
