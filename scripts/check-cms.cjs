const {chromium,request}=require('C:/Users/Egor/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const base='http://127.0.0.1:4196';
const clean=doc=>{const copy=structuredClone(doc);for(const field of ['id','createdAt','updatedAt','globalType'])delete copy[field];return copy};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const context=await browser.newContext({viewport:{width:1440,height:1000},extraHTTPHeaders:{Origin:base}});
 const page=await context.newPage();
 let home,settings,mediaId;
 async function save(slug,data,draft=false){const response=await context.request.post(`${base}/api/globals/${slug}?draft=${draft}`,{data});assert(response.ok(),`Save ${slug}: HTTP ${response.status()} ${await response.text()}`);return response.json()}
 try{
  const anonymous=await request.newContext({extraHTTPHeaders:{Origin:base}});
  for(const path of ['/api/globals/homepage','/api/globals/site-settings']){const response=await anonymous.get(base+path);assert([401,403].includes(response.status()),'Content API requires authentication')}
  const denied=await anonymous.post(`${base}/api/globals/site-settings`,{data:{name:'Unauthorized'}});assert([401,403].includes(denied.status()));await anonymous.dispose();
  await page.goto(`${base}/admin/login`,{waitUntil:'networkidle'});
  const credentials=JSON.parse(fs.readFileSync('cms/local-state.json','utf8'));
  await page.locator('input[name=email]').fill(credentials.email);await page.locator('input[name=password]').fill(credentials.password);await page.locator('button[type=submit]').click();await page.waitForURL(`${base}/admin`);await page.waitForLoadState('networkidle');
  home=clean(await (await context.request.get(`${base}/api/globals/homepage?draft=false&depth=0`)).json());
  settings=clean(await (await context.request.get(`${base}/api/globals/site-settings?depth=0`)).json());
  assert.equal(home.blocks.length,6);
  await page.goto(`${base}/admin/globals/homepage`,{waitUntil:'networkidle'});
  await page.locator('textarea[name="blocks.0.heading"]').fill('Проверка редактора Payload');
  const before=fs.readFileSync('site/index.html','utf8');
  await Promise.all([page.waitForResponse(response=>response.url().includes('/api/globals/homepage') && response.request().method()==='POST'),page.getByRole('button',{name:'Сохранить черновик',exact:true}).click()]);
  await page.waitForTimeout(500);
  assert.equal(fs.readFileSync('site/index.html','utf8'),before,'UI draft must not affect published site');
  await Promise.all([page.waitForResponse(response=>response.url().includes('/api/globals/homepage') && response.request().method()==='POST'),page.getByRole('button',{name:'Опубликовать изменения',exact:true}).click()]);
  await page.waitForTimeout(500);
  assert(fs.readFileSync('site/index.html','utf8').includes('Проверка редактора Payload'),'Publishing edited heading must change page');
  await save('homepage',{...home,_status:'draft'});
  assert(fs.readFileSync('site/index.html','utf8').includes('Страница обновляется'),'Unpublishing must remove published content');
  await save('homepage',home);
  const changed=structuredClone(home);changed._status='published';changed.blocks.find(b=>b.blockType==='faq').enabled=false;
  const about=changed.blocks.find(b=>b.blockType==='about');changed.blocks=changed.blocks.filter(b=>b.blockType!=='about');changed.blocks.unshift(about);
  changed.blocks.push({blockType:'text',enabled:true,heading:'Новый блок из CMS',paragraphs:[{text:'Текст с <script>window.injected=true</script> и символом &'}],appearance:'regular'});
  await save('homepage',changed);
  let html=fs.readFileSync('site/index.html','utf8');assert(html.indexOf('id="about"')<html.indexOf('class="wrap hero"'));assert(!html.includes('id="faq"'));assert(!html.includes('href="#faq"'));assert(html.includes('Новый блок из CMS'));assert(html.includes('&lt;script&gt;window.injected=true&lt;/script&gt;'));
  await save('site-settings',{...settings,hours:'10:00–18:00',openingHoursSchema:'Mo-Su 10:00-18:00',footerNotice:'Проверка настроек сайта'});
  html=fs.readFileSync('site/index.html','utf8');assert(html.includes('10:00–18:00'));assert(html.includes('Проверка настроек сайта'));
  const upload=await context.request.post(`${base}/api/media`,{multipart:{_payload:JSON.stringify({alt:'Изображение для проверки CMS'}),file:{name:'cms-check.webp',mimeType:'image/webp',buffer:fs.readFileSync('site/assets/garden-hero.webp')}}});
  assert(upload.ok(),`Media upload HTTP ${upload.status()}`);const media=(await upload.json()).doc;mediaId=media.id;
  const withImage=structuredClone(home);withImage._status='published';withImage.blocks.find(b=>b.blockType==='hero').image=mediaId;await save('homepage',withImage);
  html=fs.readFileSync('site/index.html','utf8');assert(html.includes(`uploads/${encodeURIComponent(media.filename)}`));const photo=await context.request.get(`http://127.0.0.1:4195/uploads/${encodeURIComponent(media.filename)}`);assert.equal(photo.status(),200);
  const noContacts=structuredClone(home);noContacts._status='published';noContacts.blocks.find(b=>b.blockType==='contacts').enabled=false;await save('homepage',noContacts);
  await page.goto('http://127.0.0.1:4195/',{waitUntil:'networkidle'});assert.equal(await page.locator('#contacts').count(),0);assert.equal(await page.locator('a[href="#contacts"]').count(),0);
  await save('homepage',home);await save('site-settings',settings);
  await page.goto(`${base}/admin/globals/homepage`,{waitUntil:'networkidle'});await page.screenshot({path:'screenshots/cms-homepage.png',fullPage:true});
  await page.goto(`${base}/admin/globals/site-settings`,{waitUntil:'networkidle'});await page.screenshot({path:'screenshots/cms-settings.png',fullPage:true});
  console.log(JSON.stringify({status:'passed',checks:['anonymous access denied','admin login','UI editing','UI save draft isolation','UI publication','block visibility','block order','new text block','HTML escaping','settings propagation','image upload and display','hidden contact fallback'],restored:true}));
 }finally{
  try{if(home)await save('homepage',home);if(settings)await save('site-settings',settings);if(mediaId){const deleted=await context.request.delete(`${base}/api/media/${mediaId}`);assert(deleted.ok(),'Delete temporary test image')}}finally{await context.close();await browser.close()}
 }
})().catch(error=>{console.error(error.message);process.exit(1)});
