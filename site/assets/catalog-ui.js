window.createCatalogCard = function(product, catalog, compact = false) {
  const el = (tag, cls, value) => {
    const node = document.createElement(tag);
    node.className = cls;
    if (value) node.textContent = value;
    return node;
  };
  const card = el('a', 'catalog-product');
  card.href = product.url || `products/${product.slug || product.id}.html`;
  card.dataset.productId = product.id;
  card.dataset.category = product.category_id;
  const image = el('img', 'product-photo');
  image.src = product.image;
  image.alt = product.image_alt || product.name;
  image.loading = 'lazy';
  image.width = 400;
  image.height = 280;
  const category = catalog.categories.find(x => x.id === product.category_id);
  card.append(image, el('span', 'category-label', category?.name || ''), el('h3', '', product.name), el('p', 'brand', product.brand));
  card.append(el('p', 'product-price', new Intl.NumberFormat('ru-RU', {style:'currency', currency:'RUB', minimumFractionDigits:0, maximumFractionDigits:2}).format(product.price_rub)));
  if (product.packaging) card.append(el('p', 'price-note compact-price-note', product.packaging));
  card.append(el('span', 'product-page-link', 'Подробнее'));
  return card;
};
