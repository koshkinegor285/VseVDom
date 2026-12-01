const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#main-nav');
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  navigation.classList.toggle('is-open', open);
});
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  navigation.classList.remove('is-open');
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Открыть меню');
}));
document.querySelector('#year').textContent = new Date().getFullYear();
const dialog = document.querySelector('#catalog-dialog');
const results = document.querySelector('#catalog-results');
const query = document.querySelector('#catalog-search');
const category = document.querySelector('#category-select');
const count = document.querySelector('.result-count');
const empty = document.querySelector('.catalog-empty');
let lastTrigger;
let catalogPromise;
let catalog;
const normalise = value => String(value ?? '').toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();
function element(tag, className, value) {
  const node = document.createElement(tag);
  node.className = className;
  if (value) node.textContent = value;
  return node;
}
async function loadCatalog() {
  if (window.vseVDomCatalog) { catalog = window.vseVDomCatalog; return catalog; }
  if (!catalogPromise) catalogPromise = fetch('data/catalog.json').then(response => {
    if (!response.ok) throw new Error('catalog unavailable');
    return response.json();
  }).then(data => { catalog = data; return data; }).catch(error => { catalogPromise = null; throw error; });
  return catalogPromise;
}
function render() {
  if (!catalog) return;
  const term = normalise(query.value);
  const filtered = catalog.products.filter(item => (category.value === 'all' || item.category_id === category.value) && normalise([item.name, item.brand, item.specification, item.description, ...Object.values(item.characteristics || {}), item.manufacturer_article].join(' ')).includes(term));
  const categoryName = catalog.categories.find(item => item.id === category.value)?.name;
  document.querySelector('#dialog-title').textContent = categoryName || 'Все товары';
  count.textContent = `Найдено позиций: ${filtered.length}`;
  results.replaceChildren();
  empty.hidden = filtered.length !== 0;
  document.querySelector('.catalog-notice').textContent = catalog.notice;
  for (const product of filtered) results.append(window.createCatalogCard(product,catalog));
}
async function openCatalog(selected = 'all', term = '', trigger) {
  lastTrigger = trigger;
  category.value = selected;
  query.value = term;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  count.textContent = 'Загружаем подборку…';
  try {
    await loadCatalog();
    category.replaceChildren(new Option('Все товары','all'),...catalog.categories.map(item=>new Option(item.name,item.id)));
    category.value = catalog.categories.some(item=>item.id===selected) ? selected : 'all';
    render();
  }
  catch { results.replaceChildren(); empty.hidden = true; count.textContent = 'Не удалось загрузить каталог. Проверьте соединение и попробуйте открыть его снова.'; }
  query.focus({preventScroll: true});
}
document.querySelectorAll('[data-category]').forEach(trigger => trigger.addEventListener('click', event => {
  event.preventDefault();
  openCatalog(trigger.dataset.category, '', trigger);
}));
document.querySelector('.search').addEventListener('submit', event => {
  event.preventDefault();
  openCatalog('all', document.querySelector('#header-search').value, document.querySelector('#header-search'));
});
query.addEventListener('input', render);
category.addEventListener('change', render);
document.querySelector('#reset-search').addEventListener('click', () => { query.value = ''; category.value = 'all'; render(); query.focus(); });
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => lastTrigger?.focus({preventScroll:true}));
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const bounds = dialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
});
document.querySelector('#dialog-visit').addEventListener('click', () => {
  const contactLink = document.querySelector('[data-map-link]');
  const destination = document.querySelector('#dialog-visit').dataset.destination;
  lastTrigger = contactLink || lastTrigger;
  dialog.close();
  if (contactLink) {
    document.querySelector('#contacts').scrollIntoView();
    contactLink.focus({preventScroll: true});
  } else if (destination?.startsWith('https://')) {
    location.href = destination;
  }
});
