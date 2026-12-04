
const header = document.querySelector('.site-header');
header.querySelector('.menu-btn').addEventListener('click', e => {
  e.currentTarget.setAttribute('aria-expanded', header.classList.toggle('open'));
});
