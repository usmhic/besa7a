// The menu and the "What now?" demo. Without JavaScript the page still reads fine.
for (const menu of document.querySelectorAll('header details')) {
  addEventListener('click', (event) => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  addEventListener('keydown', (event) => {
    if (event.key === 'Escape') menu.open = false;
  });
}

const demo = document.querySelector('#demo');
const answers = JSON.parse(document.querySelector('#answers').textContent);
const card = demo.querySelector('output');
function show() {
  const { hour, sleep, fasting } = Object.fromEntries(new FormData(demo));
  const answer = answers[`${sleep}-${fasting}`][hour - demo.elements.hour.min];
  const time = `${hour.padStart(2, '0')}:00`;
  demo.querySelector('.time').textContent = time;
  demo.elements.hour.setAttribute('aria-valuetext', time);
  demo.style.setProperty('--hour', hour);
  for (const part of ['label', 'title', 'text', 'ready']) {
    card.querySelector(`.${part}`).textContent = answer[part];
  }
}
demo.addEventListener('input', show);
demo.addEventListener('submit', (event) => event.preventDefault());
show();
