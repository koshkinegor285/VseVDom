const { chromium } = require('C:/Users/Egor/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  const page = await browser.newPage({viewport: {width: 1440, height: 1000}, deviceScaleFactor: 1});
  const errors = [];
  const failures = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {if(response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);});
  fs.mkdirSync(path.join(__dirname, '../screenshots'), {recursive:true});
  try {
    const response = await page.goto('http://127.0.0.1:4195/', {waitUntil:'networkidle'});
    assert.equal(response.status(), 200);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(await page.locator('meta[name=robots]').getAttribute('content'), 'noindex, nofollow');
    assert(await page.locator('.store').innerText().then(text => text.includes('09:00–19:00')));
    assert(await page.locator('[data-map-link]').getAttribute('href').then(url => url === 'https://yandex.ru/maps/org/vsyo_v_dom/90899774860/'));
    const sizes = [1440, 1024, 768, 390, 320];
    for (const width of sizes) {
      await page.setViewportSize({width,height:1000});
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      assert.equal(overflow, false, `Horizontal overflow at ${width}px`);
    }
    await page.setViewportSize({width:1440,height:1000});
    await page.screenshot({path:'screenshots/home-desktop.png',fullPage:true});
    await page.locator('.hero-actions a[href="catalog.html"]').click();
    await page.waitForURL('**/catalog.html');
    await page.waitForFunction(() => document.querySelectorAll('#product-grid .catalog-product').length === 50);
    await page.goBack();
    for (const id of ['semena','grunty','udobreniya','instrumenty','prochee']) {
      await page.locator(`#catalog a[href="catalog.html?category=${id}"]`).click();
      await page.waitForURL(`**/catalog.html?category=${id}`);
      assert.equal(await page.locator('#category-filter').inputValue(),id);
      await page.waitForFunction(() => document.querySelectorAll('#product-grid .catalog-product').length === 10);
      assert.equal(await page.locator('#product-grid .catalog-product').count(),10);
      await page.goBack();
    }
    await page.locator('#header-search').fill('Нантская');
    await page.locator('.search button').click();
    await page.waitForFunction(() => document.querySelectorAll('.catalog-product').length === 1);
    assert.match(await page.locator('.catalog-product h3').innerText(),/Нантская/);
    await page.locator('#catalog-search').fill('ничегонесуществующего');
    assert(await page.locator('.catalog-empty').isVisible());
    await page.locator('#reset-search').click();
    assert.equal(await page.locator('.catalog-product').count(),50);
    await page.locator('#catalog-search').fill('67742');
    assert.equal(await page.locator('.catalog-product').count(),1);
    await page.locator('#catalog-search').fill('пленки');
    assert.equal(await page.locator('.catalog-product').count(),1);
    await page.locator('#dialog-visit').click();
    assert.equal(await page.locator('#catalog-dialog').evaluate(node => node.open),false);
    assert.equal(await page.evaluate(() => document.activeElement.hasAttribute('data-map-link')),true);
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(() => scrollTo({top:0,behavior:'instant'}));
    await page.locator('#header-search').fill('');
    await page.locator('.menu-toggle').click();
    assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'true');
    await page.locator('#main-nav a[href="#faq"]').click();
    assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'false');
    await page.locator('#faq summary').first().click();
    assert.equal(await page.locator('#faq details').first().getAttribute('open'),'');
    await page.locator('#faq summary').first().click();
    await page.evaluate(() => scrollTo({top:0,behavior:'instant'}));
    await page.screenshot({path:'screenshots/home-mobile.png',fullPage:true});
    await page.locator('footer [data-category=semena]').click();
    await page.waitForFunction(() => document.querySelectorAll('.catalog-product').length === 10);
    assert.equal(await page.locator('#catalog-dialog').evaluate(node => node.scrollWidth > node.clientWidth),false);
    await page.screenshot({path:'screenshots/catalog-mobile.png'});
    await page.keyboard.press('Escape');
    const broken = await page.locator('img').evaluateAll(nodes => nodes.filter(image => !image.complete || image.naturalWidth === 0).map(image => image.src));
    assert.deepEqual(broken,[]);
    assert.deepEqual(errors,[]);
    assert.deepEqual(failures,[]);
    await page.goto(pathToFileURL(path.resolve(__dirname, '../site/index.html')).href, {waitUntil:'networkidle'});
    await page.locator('footer [data-category=semena]').click();
    await page.waitForFunction(() => document.querySelectorAll('.catalog-product').length === 10);
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({status:'passed',viewports:sizes,categories:5,products:50,checks:['category browsing','search and e/yo','empty state','reset','Escape and focus','mobile menu','FAQ','map link','images','file opening without server','no console errors','no HTTP failures'],screenshots:3}));
  } finally {await browser.close();}
})().catch(error => {console.error(error);process.exit(1);});
