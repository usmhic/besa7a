// Builds the website in four languages into docs/site/dist: `pnpm site`.
// Texts are in texts.json, pictures in shots/ (`pnpm screenshots`), the demo's answers in demo.mjs.
import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { DISHES, MESSAGES, MOVES } from '../../packages/core/src/index.ts';
import { answers, HOURS, SLEEPS } from './demo.mjs';
import { copyPictures } from './pictures.mjs';

const here = new URL('./', import.meta.url);
const root = new URL('../../', import.meta.url);
const dist = new URL('dist/', here);
const site = 'https://usmhic.github.io/besa7a/';
const repo = 'https://github.com/usmhic/besa7a';
const file = (path) => `${repo}/blob/main/${path}`;
const contact = 'https://oussama.hichou.me/#contact';
const who =
  'https://www.who.int/news/item/26-06-2024-nearly-1.8-billion-adults-at-risk-of-disease-from-not-doing-enough-physical-activity';
const START = 10;
/** Shown on the page. The app has all of them. */
const SHOWN = [
  'gobletSquat',
  'dumbbellBench',
  'latPulldown',
  'romanianDeadlift',
  'shoulderPress',
  'reverseLunge',
  'pushup',
  'plank',
];

const texts = JSON.parse(await readFile(new URL('texts.json', here), 'utf8'));
const mark = (await readFile(new URL('brand/mark.svg', root), 'utf8')).replace(
  /role="img" aria-label="[^"]*"/,
  'aria-hidden="true"',
);

const escape = (text) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Escapes every text, and stops when a language misses one that English has. */
function prepare(value, model, path) {
  if (typeof model === 'string') {
    if (typeof value !== 'string' || !value) throw new Error(`Missing text: ${path}`);
    return escape(value);
  }
  if (Array.isArray(model) && value?.length !== model.length) throw new Error(`Uneven: ${path}`);
  const entries = Object.entries(model).map(([key, part]) => [
    key,
    prepare(value?.[key], part, `${path}.${key}`),
  ]);
  return Array.isArray(model) ? entries.map(([, part]) => part) : Object.fromEntries(entries);
}

const pathOf = (locale) => (locale === 'en' ? '' : `${locale}/`);
const each = (items, render) => items.map(render).join('');
const list = (items) => `<ul>${each(items, (item) => `<li>${item}</li>`)}</ul>`;

function page(locale) {
  const t = prepare(texts[locale], texts.en, locale);
  const app = MESSAGES[locale];
  const up = locale === 'en' ? '' : '../';
  const ar = locale === 'ar';
  const logo = `<img src="${up}img/${ar ? 'logo-ar-dark' : 'logo-dark'}.svg" alt="${ar ? 'بصحّة' : 'Besa7a'}" height="44">`;
  const phone = (name, alt, eager) =>
    `<span class="phone"><img src="${up}shots/${locale}/${name}.webp" alt="${alt}" width="780" height="1688"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"></span>`;
  const nav = each(Object.entries(t.nav), ([id, label]) => `<a href="#${id}">${label}</a>`);
  const languages = each(Object.keys(texts), (code) => {
    const current = code === locale ? ' aria-current="page"' : '';
    return `<a href="${up}${pathOf(code) || './'}" lang="${code}" hreflang="${code}"${current}>${texts[code].language}</a>`;
  });
  const alternates = each(
    Object.keys(texts),
    (code) => `<link rel="alternate" hreflang="${code}" href="${site}${pathOf(code)}">\n`,
  );
  const demo = answers(locale);
  const first = demo['good-off'][START - HOURS[0]];
  const choice = (name, value, label, on) =>
    `<label><input type="radio" name="${name}" value="${value}"${on ? ' checked' : ''}><span>${label}</span></label>`;
  const times = ['08:30', '10:30', '13:30', '21:30'];
  const steps = ['now', 'workout', 'eat', 'shape'];
  const [sports, ramadan, ...others] = t.more.items;

  return `<!doctype html>
<html lang="${locale}" dir="${ar ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Besa7a · ${t.hero.title}</title>
<meta name="description" content="${t.meta}">
<meta name="theme-color" content="#3d1152">
<link rel="canonical" href="${site}${pathOf(locale)}">
${alternates}<meta property="og:type" content="website">
<meta property="og:url" content="${site}${pathOf(locale)}">
<meta property="og:title" content="Besa7a · ${t.hero.title}">
<meta property="og:description" content="${t.meta}">
<meta property="og:image" content="${site}img/social.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${up}img/icon.svg">
<link rel="stylesheet" href="${up}style.css">
<script src="${up}site.js" type="module"></script>
</head>
<body>
<header><div class="wrap">
<a class="logo" href="#top">${logo}</a>
<nav class="links">${nav}</nav>
<details class="languages"><summary>${t.language}</summary><nav>${languages}</nav></details>
<a class="button small" href="${contact}">${t.contact}</a>
<details class="menu"><summary aria-label="${t.menu}"><i></i></summary><nav>${nav}<a href="${contact}">${t.contact}</a></nav></details>
</div></header>
<main id="top">

<section class="hero"><div class="wrap">
<div class="hero-text"><h1>${t.hero.title}</h1><p>${t.hero.text}</p>
<p class="actions"><a class="button" href="#how">${t.see}</a><a class="button ghost" href="${contact}">${t.contact}</a></p></div>
<div class="lift"><i class="bar"></i><i class="disc big"></i><i class="disc"></i>${phone('now', t.how.items[0].title, true)}<i class="disc"></i><i class="disc big"></i></div>
</div></section>

<section class="problem wrap"><h2>${t.problem.title}</h2><p>${t.problem.text}</p></section>

<section class="who" id="who"><div class="wrap"><h2>${t.who.title}</h2>
<ol>${each(t.who.items, ({ who: name, line, points }) => `<li><div class="plate"><h3>${name}</h3><p>${line}</p></div>${list(points)}</li>`)}</ol></div></section>

<section class="how" id="how"><div class="wrap"><h2>${t.how.title}</h2><p class="lead">${t.how.text}</p></div>
<ol tabindex="0" aria-label="${t.how.title}">${each(t.how.items, ({ title, text }, i) => `<li><time>${times[i]}</time>${phone(steps[i], title)}<h3>${title}</h3><p>${text}</p></li>`)}</ol></section>

<section class="play" id="play"><div class="wrap">
<div><h2>${t.play.title}</h2><p class="lead">${t.play.text}</p>
<form id="demo" style="--hour:${START}">
<div class="clock"><i></i><b class="time" dir="ltr">${START}:00</b></div>
<label class="range"><span>${t.play.clock}</span><input type="range" name="hour" min="${HOURS[0]}" max="${HOURS.at(-1)}" value="${START}"></label>
<fieldset><legend>${t.play.sleep}</legend>${each(Object.keys(SLEEPS), (key, i) => choice('sleep', key, app.sleeps[key], i === 0))}</fieldset>
<fieldset><legend>${t.play.fasting}</legend>${choice('fasting', 'off', t.play.off, true)}${choice('fasting', 'on', t.play.on)}</fieldset>
<output aria-live="polite"><span class="label">${escape(first.label)}</span><strong class="title">${escape(first.title)}</strong><span class="text">${escape(first.text)}</span><span class="ready">${escape(first.ready)}</span></output>
<p class="person">${t.play.person}</p>
</form></div></div></section>

<section class="moves" id="moves"><div class="wrap"><h2>${t.moves.title}</h2><p class="lead">${t.moves.text}</p>
<ul>${each(
    SHOWN,
    (id) =>
      `<li><picture><source media="(prefers-reduced-motion: reduce)" srcset="${up}img/exercises/${id}-still.webp"><img src="${up}img/exercises/${id}.webp" alt="" width="480" height="381" loading="lazy"></picture><h3>${escape(app.exercises[id][0])}</h3><p>${escape(
        MOVES[id].muscles.map((muscle) => app.muscles[muscle]).join(' · '),
      )}</p></li>`,
  )}</ul></div></section>

<section class="meals"><div class="wrap"><h2>${t.meals.title}</h2><p class="lead">${t.meals.text}</p></div>
<ul tabindex="0" aria-label="${t.meals.title}">${each(DISHES, ({ id }) => `<li><img src="${up}img/dishes/${id}.webp" alt="" width="360" height="360" loading="lazy"><p>${escape(app.dishes[id])}</p></li>`)}</ul></section>

<section class="screens"><div class="wrap"><div><h2>${t.screens.title}</h2><p class="lead">${t.screens.text}</p>${list(t.screens.points)}</div>
<div class="devices"><span class="tablet"><img src="${up}shots/${locale}/tablet.webp" alt="" width="1600" height="1000" loading="lazy" decoding="async"></span>${phone('now', '')}</div></div></section>

<section class="panel"><div class="wrap"><div><h2>${t.panel.title}</h2><p class="lead">${t.panel.text}</p>${list(t.panel.points)}</div>
<span class="window"><i></i><img src="${up}shots/${locale}/admin.webp" alt="" width="1600" height="1000" loading="lazy" decoding="async"></span></div></section>

<section class="more"><div class="wrap"><h2>${t.more.title}</h2>
<div class="bento">
<article class="tall lime"><div><h3>${sports.title}</h3><p>${sports.text}</p></div>${phone('sports', sports.title)}</article>
<article class="tall night"><div><h3>${ramadan.title}</h3><p>${ramadan.text}</p></div>${phone('ramadan', ramadan.title)}</article>
${each(others, ({ title, text }) => `<article><h3>${title}</h3><p>${text}</p></article>`)}
</div></div></section>

<section class="why wrap"><h2>${t.why.title}</h2>
<ul>${each(t.why.items, ({ title, text }) => `<li><strong>${title}</strong><p>${text}</p></li>`)}</ul>
<p class="source"><a href="${who}">${t.why.source}</a></p></section>

<section class="model" id="model"><div class="wrap"><div><h2>${t.model.title}</h2><p class="lead">${t.model.text}</p></div>
<ol>${each(t.model.items, ({ title, text }) => `<li><h3>${title}</h3><p>${text}</p></li>`)}</ol></div></section>

<section class="today"><div class="wrap"><h2>${t.today.title}</h2>
<div class="halves">${each([t.today.done, t.today.next], ({ title, text }) => `<div><h3>${title}</h3>${list(text)}</div>`)}</div></div></section>

<section class="built" id="built"><div class="wrap"><h2>${t.built.title}</h2><p class="lead">${t.built.text}</p>
<ol>${each(t.built.items, ({ title, text }) => `<li><h3>${title}</h3><p>${text}</p></li>`)}</ol>
<p class="dev"><a href="${file('docs/architecture.md')}">${t.dev.architecture}</a><a href="${repo}">${t.dev.code}</a></p></div></section>

<section class="faq wrap"><h2>${t.faq.title}</h2>
<div>${each(t.faq.items, ({ title, text }) => `<details><summary>${title}</summary><p>${text}</p></details>`)}</div></section>

<section class="ask"><div class="wrap">${mark}<h2>${t.ask.title}</h2><p>${t.ask.text}</p><a class="button dark" href="${contact}">${t.contact}</a></div></section>

</main>
<footer><div class="wrap">
<div><h2>${t.dev.title}</h2><p>${t.dev.text}</p>
<p class="dev"><a href="${repo}">${t.dev.code}</a><a href="${file('docs/architecture.md')}">${t.dev.architecture}</a><a href="${file('docs/how-it-decides.md')}">${t.dev.rules}</a><a href="${file('docs/guide.md')}">${t.dev.guide}</a></p></div>
<div class="legal">${logo}<p>${t.footer.medical}</p>
<p>© 2026 Oussama Hichou. ${t.footer.rights}</p>
<p><a href="${file('LICENSE')}">${t.footer.licence}</a> · <a href="${file('LICENSING.md')}">${t.footer.commercial}</a> · <a href="${file('SECURITY.md')}">${t.footer.privacy}</a></p></div>
</div></footer>
<script type="application/json" id="answers">${JSON.stringify(demo).replaceAll('<', '\\u003c')}</script>
</body>
</html>
`;
}

await rm(dist, { recursive: true, force: true });
await mkdir(new URL('img/', dist), { recursive: true });
for (const name of ['style.css', 'site.js'])
  await copyFile(new URL(name, here), new URL(name, dist));
for (const weight of ['400Regular', '600SemiBold', '700Bold']) {
  const name = `ReadexPro_${weight}.ttf`;
  const from = `node_modules/@expo-google-fonts/readex-pro/${weight}/${name}`;
  await copyFile(new URL(from, root), new URL(name, dist));
}
for (const name of ['icon.svg', 'logo-dark.svg', 'logo-ar-dark.svg', 'social.png']) {
  await copyFile(new URL(`brand/${name}`, root), new URL(`img/${name}`, dist));
}
await copyPictures(dist, SHOWN);
await cp(new URL('shots/', here), new URL('shots/', dist), { recursive: true });
for (const locale of Object.keys(texts)) {
  await mkdir(new URL(pathOf(locale) || './', dist), { recursive: true });
  await writeFile(new URL(`${pathOf(locale)}index.html`, dist), page(locale));
}
console.log('Built docs/site/dist');
