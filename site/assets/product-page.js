document.querySelector('#catalog-header-search')?.addEventListener('submit', event => {
  event.preventDefault();
  location.href = '../catalog.html?q=' + encodeURIComponent(document.querySelector('#header-q').value);
});

const mainPhoto = document.querySelector('#product-main-photo');
const thumbnails = [...document.querySelectorAll('.product-thumbnail')];
for (const button of thumbnails) {
  button.addEventListener('click', () => {
    mainPhoto.src = button.dataset.photoSrc;
    mainPhoto.alt = button.dataset.photoAlt;
    for (const thumb of thumbnails) thumb.setAttribute('aria-pressed', String(thumb === button));
  });
}
