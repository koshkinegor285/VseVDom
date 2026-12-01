const {chromium}=require('C:/Users/Egor/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  await page.goto('http://127.0.0.1:4196/admin/login',{waitUntil:'networkidle',timeout:120000});
  const credentials=JSON.parse(fs.readFileSync('cms/local-state.json','utf8'));
  await page.locator('input[name=email]').fill(credentials.email);
  await page.locator('input[name=password]').fill(credentials.password);
  await page.locator('button[type=submit]').click();
  await page.waitForURL('http://127.0.0.1:4196/admin');
  await page.waitForLoadState('networkidle');
  assert(await page.locator('a[href="/admin/globals/homepage"]').count()>0);
  await page.screenshot({path:'screenshots/cms-dashboard.png'});
  await page.goto('http://127.0.0.1:4196/admin/globals/site-settings',{waitUntil:'networkidle'});
  await page.screenshot({path:'screenshots/cms-settings.png',fullPage:true});
  assert.equal(await page.locator('img').evaluateAll(nodes=>nodes.filter(node=>!node.complete||!node.naturalWidth).length),0);
  await page.goto('http://127.0.0.1:4195/',{waitUntil:'networkidle'});
  assert.match(await page.locator('h1').innerText(),/семечка/);
  console.log('Combined launch passed: site, CMS login, dashboard and settings. No broken admin images.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error.message);process.exit(1)});
