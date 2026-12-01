import json, time
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
api='http://127.0.0.1:4196/api'
site='http://127.0.0.1:4195'
catalog=lambda:json.loads((root/'site/data/catalog.json').read_text(encoding='utf-8'))
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe')
 context=browser.new_context(viewport={'width':1440,'height':1000},extra_http_headers={'Origin':'http://127.0.0.1:4196'})
 request=context.request
 static=p.request.new_context()
 ids={}
 def send(method,url,data=None,ok=True):
  response=getattr(request,method)(api+url,**({'data':data} if data is not None else {}))
  if ok: assert response.ok, f'{method} {url}: {response.status} {response.text()[:400]}'
  return response
 def create(collection,data,query=''):
  result=send('post','/'+collection+query,data).json()['doc'];ids[collection]=result['id'];return result
 try:
  assert request.get(api+'/products').status in (401,403)
  credentials=json.loads((root/'cms/local-state.json').read_text(encoding='utf-8'))
  send('post','/users/login',credentials)
  baseline=catalog(); assert len(baseline['products'])>=50
  assert send('get','/products?limit=1').json()['totalDocs']>=50
  category=create('categories',{'name':'Проверка каталога','slug':'catalog-check','sortOrder':999})
  media=send('get','/media?limit=1').json()['docs'][0]
  original={'name':'Тест <script>bad()</script>','slug':'catalog-check-item','category':category['id'],'image':media['id'],'description':'Проверка описания & символов','price':123.45,'priceKind':'store','minimumQuantity':1,'availability':'in_stock','characteristics':[{'label':'Размер','value':'10 см'}],'seoTitle':'Тест SEO','_status':'draft'}
  product=create('products',original,'?draft=true');pid=product['id']
  assert not any(x['cms_id']==pid for x in catalog()['products'])
  assert static.get(site+'/products/catalog-check-item.html').status==404
  response=send('delete',f"/categories/{category['id']}",ok=False);assert response.status==400
  send('patch',f'/products/{pid}',{**original,'_status':'published'})
  html=static.get(site+'/products/catalog-check-item.html').text()
  assert '<title>Тест SEO</title>' in html and '&lt;script&gt;' in html
  assert 'В наличии' in html and 'Справочная цена внешнего продавца' not in html
  published=next(x for x in catalog()['products'] if x['cms_id']==pid)
  assert published['price_rub']==123.45
  send('patch',f'/products/{pid}?draft=true',{'name':'Только черновик','price':999,'_status':'draft'})
  assert next(x for x in catalog()['products'] if x['cms_id']==pid)['price_rub']==123.45
  assert 'Только черновик' not in static.get(site+'/products/catalog-check-item.html').text()
  send('patch',f'/products/{pid}',{'slug':'catalog-check-renamed','name':'Новая публикация','_status':'published','priceKind':'external_reference','priceCheckedOn':'2026-12-01','gallery':[{'image':media['id']}]})
  assert static.get(site+'/products/catalog-check-item.html').status==404
  html=static.get(site+'/products/catalog-check-renamed.html').text()
  assert 'Справочная цена внешнего продавца' not in html and html.count('class="product-thumbnail"')==2
  bad=send('patch',f'/products/{pid}',{'slug':'../invalid'},ok=False);assert bad.status==400
  browser_context=browser.new_context(viewport={'width':1440,'height':1000});page=browser_context.new_page(); errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
  page.goto(site+'/catalog.html?category=semena',wait_until='networkidle')
  assert page.locator('.catalog-product').count()==10, str({'count':page.locator('.catalog-product').count(),'errors':errors,'category':page.locator('#category-filter').input_value()})
  page.locator('.catalog-product').first.locator('.product-price').click();page.wait_for_load_state('networkidle')
  assert page.locator('.product-info h1').count()==1
  assert page.locator('.product-gallery img').evaluate_all('(imgs)=>imgs.every(x=>x.complete && x.naturalWidth>0)')
  page.screenshot(path=str(root/'screenshots/product-desktop.png'),full_page=True)
  page.locator('#header-q').fill('Томат');page.locator('#catalog-header-search').evaluate('(form)=>form.requestSubmit()');page.wait_for_load_state('networkidle')
  assert page.locator('#product-search').input_value()=='Томат'
  assert page.locator('.catalog-product').count()>0
  first=baseline['products'][0]
  page.set_viewport_size({'width':390,'height':844});page.goto(site+'/'+first['url'],wait_until='networkidle')
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
  page.screenshot(path=str(root/'screenshots/product-mobile.png'),full_page=True)
  page=context.new_page();page.goto('http://127.0.0.1:4196/admin/collections/products',wait_until='networkidle')
  assert page.locator('h1').inner_text()=='Товары'
  page.screenshot(path=str(root/'screenshots/cms-products.png'),full_page=True)
  assert not errors,errors
  send('patch',f'/products/{pid}',{'_status':'draft'})
  assert static.get(site+'/products/catalog-check-renamed.html').status==404
  print('PASS: CMS authentication, import, create, drafts, publish, rename, gallery, SEO, escaping, validation, unpublish; browser links, search, images, mobile overflow, admin list.')
 finally:
  if ids.get('products'):send('delete',f"/products/{ids['products']}")
  if ids.get('categories'):send('delete',f"/categories/{ids['categories']}")
  context.close();browser.close()
