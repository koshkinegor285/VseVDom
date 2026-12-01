import json
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
base = 'http://127.0.0.1:4196'
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe')
    context = browser.new_context(viewport={'width': 1440, 'height': 1100}, extra_http_headers={'Origin': base})
    page = context.new_page()
    credentials = json.loads((root / 'cms/local-state.json').read_text(encoding='utf-8'))
    response = context.request.post(base + '/api/users/login', data=credentials)
    assert response.ok, f'Login failed: {response.status}'
    page.goto(base + '/admin/globals/homepage', wait_until='networkidle')
    page.get_by_text('Показать все', exact=True).first.click()
    page.wait_for_load_state('networkidle')
    page.screenshot(path=str(root / 'screenshots/homepage-panel-updated.png'), full_page=True)
    for label in ['Подпись на фотографии', 'Дополнительная подпись', 'Пусто — использовать исходную иллюстрацию.']:
        assert page.get_by_text(label, exact=True).count() == 0, label
    for field in page.locator('[name="blocks.0.caption"], [name="blocks.0.captionNote"], [name="blocks.1.description"]').all():
        assert not field.is_visible()
    response = context.request.get(base + '/api/globals/homepage?depth=1&draft=true')
    assert response.ok, f'Homepage API failed: {response.status} {response.text()}'
    home = response.json()
    count = 0
    for block in home['blocks']:
        targets = [block] if block['blockType'] == 'hero' else block.get('cards', []) if block['blockType'] == 'categories' else []
        for target in targets:
            image = target['image']
            assert isinstance(image, dict) and image['url']
            assert context.request.get(image['url']).ok, image['filename']
            preview = page.locator(f'img[src*="{image["filename"]}"]')
            # Category rows may be collapsed; each preview that is rendered must load.
            for img in preview.all():
                assert img.evaluate('(img) => img.complete && img.naturalWidth > 0'), image['filename']
            count += 1
    assert page.locator('img[src*="homepage-garden-hero"]').count() > 0, 'Hero preview missing'
    html = (root / 'site/index.html').read_text(encoding='utf-8')
    assert '<h2 id="catalog-title">' in html
    assert 'Начните с того,' not in html
    print(f'PASS: removed fields hidden; {count} images assigned and accessible; hero preview loaded; category heading cleaned.')
    browser.close()
