// Draws every logo and app icon from one definition: `pnpm brand`.
// Words are turned into outlines, so the files look the same without the font installed.
import * as fontkit from 'fontkit';
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const AUBERGINE = '#3d1152';
const LIME = '#d3f34b';
const INK = '#210a2e';
const PAPER = '#fbf9f4';
/** The app's background in the dark. */
const NIGHT = '#150819';

const root = new URL('../', import.meta.url);
const font = fontkit.openSync(
  new URL('node_modules/@expo-google-fonts/readex-pro/700Bold/ReadexPro_700Bold.ttf', root)
    .pathname,
);

/** The 7 of besa7a. Its top bar is a dumbbell. Drawn in a 100 × 100 box. */
const seven = (color) => `<g fill="${color}">
  <rect x="25" y="28" width="50" height="12" rx="2"/>
  <rect x="18" y="20" width="9" height="28" rx="4.5"/>
  <rect x="73" y="20" width="9" height="28" rx="4.5"/>
  <rect x="10.500" y="26" width="6" height="16" rx="3"/>
  <rect x="83.500" y="26" width="6" height="16" rx="3"/>
  <path d="M58 36 L73 36 L52.500 82 A6.500 6.500 0 0 1 40.500 77 Z"/>
</g>`;

/** On its plate: a lime disc, the shape of a dish and of a watch face. */
const plate = (disc, figure) => `<circle cx="50" cy="50" r="50" fill="${disc}"/>
<g transform="translate(5 5.500) scale(.9)">${seven(figure)}</g>`;
const mark = plate(LIME, AUBERGINE);

const svg = (width, height, body, label = 'Besa7a') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">
${body}
</svg>
`;

/** A word as outlines, starting at x with its baseline at y. */
function word(text, size, x, y, color) {
  const scale = size / font.unitsPerEm;
  const run = font.layout(text);
  let pen = 0;
  const paths = run.glyphs.map((glyph, i) => {
    const at = run.positions[i];
    const d = glyph.path.translate(pen + at.xOffset, at.yOffset).toSVG();
    pen += at.xAdvance;
    return d;
  });
  return {
    width: pen * scale,
    svg: `<path fill="${color}" transform="translate(${x} ${y}) scale(${scale.toFixed(5)} ${(-scale).toFixed(5)})" d="${paths.join('')}"/>`,
  };
}

function logo(color, arabic) {
  if (arabic) {
    const text = word('بصحّة', 78, 0, 70, color);
    const width = Math.ceil(text.width + 122);
    return svg(
      width,
      100,
      `${text.svg}<g transform="translate(${width - 100} 0)">${mark}</g>`,
      'بصحّة',
    );
  }
  const text = word('besa7a', 72, 120, 75, color);
  return svg(Math.ceil(120 + text.width), 100, `${mark}${text.svg}`);
}

const tile = (radius, scale = 0.64, color = AUBERGINE, on = mark) =>
  svg(
    100,
    100,
    `<rect width="100" height="100" rx="${radius}" fill="${color}"/>
<g transform="translate(${50 - 50 * scale} ${50 - 50 * scale}) scale(${scale})">${on}</g>`,
  );

function social() {
  const name = word('besa7a', 150, 470, 300, PAPER);
  const line = word('One workout. A few meals. That’s it.', 38, 474, 385, LIME);
  return svg(
    1280,
    640,
    `<rect width="1280" height="640" fill="${AUBERGINE}"/>
<g transform="translate(110 170) scale(3)">${mark}</g>${name.svg}${line.svg}`,
  );
}

const brand = {
  'mark.svg': svg(100, 100, mark),
  'icon.svg': tile(23),
  'logo.svg': logo(INK),
  'logo-dark.svg': logo(PAPER),
  'logo-ar.svg': logo(INK, true),
  'logo-ar-dark.svg': logo(PAPER, true),
  'social.svg': social(),
};
await mkdir(new URL('brand/', root), { recursive: true });
for (const [name, body] of Object.entries(brand)) {
  await writeFile(new URL(`brand/${name}`, root), body);
}

const png = async (body, size, path) =>
  writeFile(
    new URL(path, root),
    await sharp(Buffer.from(body), { density: 1200 }).resize(size).png().toBuffer(),
  );
const assets = 'apps/mobile/assets/';
// iOS rounds the corners itself; Android crops the adaptive icon to its middle two thirds.
await png(tile(0), 1024, `${assets}icon.png`);
await png(tile(0, 0.64, NIGHT), 1024, `${assets}icon-dark.png`);
// iOS puts the colour that someone chose over this one, so it only has light and dark.
await png(tile(0, 0.64, '#000', plate('#fff', '#000')), 1024, `${assets}icon-tinted.png`);
await png(
  svg(150, 150, `<g transform="translate(38 38) scale(.74)">${mark}</g>`),
  1024,
  `${assets}adaptive-icon.png`,
);
await png(
  svg(150, 150, `<g transform="translate(38 38) scale(.74)">${seven('#fff')}</g>`),
  1024,
  `${assets}monochrome-icon.png`,
);
await png(brand['mark.svg'], 512, `${assets}mark.png`);
for (const name of ['logo', 'logo-dark', 'logo-ar', 'logo-ar-dark']) {
  await png(brand[`${name}.svg`], { height: 160 }, `${assets}${name}.png`);
}
await png(tile(23, 0.74), 64, `${assets}favicon.png`);
await png(brand['social.svg'], 1280, 'brand/social.png');
