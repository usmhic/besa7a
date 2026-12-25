// Builds the project page in four languages into docs/site/dist: `pnpm site`. No dependencies.
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const here = new URL('./', import.meta.url);
const root = new URL('../../', import.meta.url);
const texts = JSON.parse(await readFile(new URL('texts.json', here), 'utf8'));
const css = await readFile(new URL('style.css', here), 'utf8');
const font = 'node_modules/@expo-google-fonts/readex-pro/';
const repo = 'https://github.com/usmhic/besa7a';
const dist = new URL('dist/', here);

const escape = (text) =>
  text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pathOf = (locale) => (locale === 'en' ? '' : `${locale}/`);

function page(locale) {
  const t = Object.fromEntries(
    Object.entries(texts[locale]).map(([key, text]) => [key, escape(text)]),
  );
  const missing = Object.keys(texts.en).filter((key) => !t[key]);
  if (missing.length > 0) throw new Error(`${locale} is missing ${missing}`);
  const up = locale === 'en' ? '' : '../';
  const ar = locale === 'ar';
  const languages = Object.entries(texts)
    .map(([code, { language }]) => {
      const current = code === locale ? ' aria-current="page"' : '';
      return `<a href="${up}${pathOf(code) || './'}" lang="${code}" hreflang="${code}"${current}>${language}</a>`;
    })
    .join('');
  const shot = (name, alt) =>
    `<img src="${up}img/${name}.png" alt="${alt}" width="390" height="844" loading="lazy">`;
  const point = (n) => `<li><h3>${t[`point${n}`]}</h3><p>${t[`point${n}Text`]}</p></li>`;
  return `<!doctype html>
<html lang="${locale}" dir="${ar ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Besa7a · ${t.title}</title>
<meta name="description" content="${t.lead}">
<meta property="og:title" content="Besa7a · ${t.title}">
<meta property="og:description" content="${t.lead}">
<link rel="icon" href="${up}img/icon.svg">
<link rel="stylesheet" href="${up}style.css">
</head>
<body>
<header>
<img src="${up}img/${ar ? 'logo-ar-dark' : 'logo-dark'}.svg" alt="${ar ? 'بصحّة' : 'Besa7a'}" height="44">
<nav aria-label="${t.languages}">${languages}</nav>
</header>
<main>
<section class="hero">
<div><h1>${t.title}</h1><p>${t.lead}</p>
<a class="button" href="${repo}">${t.code}</a></div>
${shot(ar ? 'today-ar' : 'today', t.todayAlt)}
</section>
<section><h2>${t.how}</h2><ol>${[1, 2, 3].map(point).join('')}</ol></section>
<section class="name"><h2>${t.name}</h2><p>${t.nameText}</p></section>
<section><h2>${t.promise}</h2><ul>${[4, 5, 6].map(point).join('')}</ul></section>
</main>
<footer><p>${t.medical}</p><p>© 2026 Oussama Hichou. ${t.licence} <a href="${repo}/blob/main/LICENSE">${t.licenceLink}</a> · <a href="${repo}/blob/main/LICENSING.md">${t.commercial}</a></p></footer>
</body>
</html>
`;
}

await mkdir(new URL('img/', dist), { recursive: true });
await writeFile(new URL('style.css', dist), css);
for (const weight of ['400Regular', '700Bold']) {
  const file = `ReadexPro_${weight}.ttf`;
  await copyFile(new URL(`${font}${weight}/${file}`, root), new URL(file, dist));
}
for (const name of ['icon', 'logo-dark', 'logo-ar-dark']) {
  await copyFile(new URL(`brand/${name}.svg`, root), new URL(`img/${name}.svg`, dist));
}
for (const name of ['today', 'today-ar']) {
  await copyFile(new URL(`docs/images/${name}.png`, root), new URL(`img/${name}.png`, dist));
}
for (const locale of Object.keys(texts)) {
  await mkdir(new URL(pathOf(locale) || './', dist), { recursive: true });
  await writeFile(new URL(`${pathOf(locale)}index.html`, dist), page(locale));
}
console.log('Built docs/site/dist');
