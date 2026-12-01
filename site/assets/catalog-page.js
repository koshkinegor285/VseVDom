const data = window.vseVDomCatalog;
const grid = document.querySelector('#product-grid');
const search = document.querySelector('#product-search');
const sort = document.querySelector('#product-sort');
const category = document.querySelector('#category-filter');
const brand = document.querySelector('#brand-filter');
const priceFrom = document.querySelector('#price-from');
const priceTo = document.querySelector('#price-to');
const normalise = value => String(value ?? '').toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();
for (const item of data.categories) category.add(new Option(item.name,item.id));
for (const name of [...new Set(data.products.map(p => p.brand))].sort((a,b) => a.localeCompare(b,'ru'))) brand.add(new Option(name,name));
const params = new URLSearchParams(location.search);
if (data.categories.some(c => c.id === params.get('category'))) category.value = params.get('category');
search.value = params.get('q') || '';
document.querySelector('.catalog-reference').textContent = data.notice;
document.querySelector('.catalog-page-footer .wrap').textContent = `«Все в дом» · Каталог · Товаров: ${data.products.length} · Категорий: ${data.categories.length}`;
function renderCatalog() {
  if (priceFrom.value && priceTo.value && Number(priceFrom.value)>Number(priceTo.value)) {priceTo.setCustomValidity('Цена до должна быть не меньше цены от.');priceTo.reportValidity();return;}
  priceTo.setCustomValidity('');
  const term = normalise(search.value);
  const products = data.products.filter(p => (category.value === 'all' || category.value === p.category_id) && (brand.value === 'all' || brand.value === p.brand) && (!priceFrom.value || p.price_rub >= Number(priceFrom.value)) && (!priceTo.value || p.price_rub <= Number(priceTo.value)) && normalise([p.name,p.brand,p.description,p.manufacturer_article,...Object.values(p.characteristics)].join(' ')).includes(term));
  if (sort.value === 'price-asc') products.sort((a,b) => a.price_rub-b.price_rub);
  if (sort.value === 'price-desc') products.sort((a,b) => b.price_rub-a.price_rub);
  if (sort.value === 'name') products.sort((a,b) => a.name.localeCompare(b.name,'ru'));
  grid.replaceChildren(...products.map(p => window.createCatalogCard(p,data,true)));
  document.querySelector('#product-count').textContent = `Найдено товаров: ${products.length}`;
  document.querySelector('#product-empty').hidden = products.length !== 0;
}
function resetFilters() {category.value='all';brand.value='all';search.value='';sort.value='default';priceFrom.value='';priceTo.value='';priceTo.setCustomValidity('');renderCatalog();}
document.querySelector('#catalog-filters').addEventListener('submit',event => {event.preventDefault();renderCatalog();});
for (const input of [priceFrom,priceTo]) input.addEventListener('input',()=>priceTo.setCustomValidity(''));
search.addEventListener('input',renderCatalog);
sort.addEventListener('change',renderCatalog);
document.querySelector('#clear-filters').addEventListener('click',() => {resetFilters();search.focus();});
document.querySelector('#reset-filters').addEventListener('click',resetFilters);
document.querySelector('#catalog-header-search').addEventListener('submit',event => {event.preventDefault();search.value=document.querySelector('#header-q').value;renderCatalog();document.querySelector('#products').scrollIntoView();});
renderCatalog();
