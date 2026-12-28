// Turns the rendered frames into the app's pictures: node --import tsx scripts/pictures/pack.mjs <renders>
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { DISHES, MOVES } from '../../packages/core/src/index.ts';
import { frames, loops, SHEET } from './sheet.mjs';

const from = process.argv[2];
const app = new URL('../../apps/mobile/', import.meta.url);
const to = (path) => new URL(`assets/${path}.webp`, app).pathname;
const { width, height, columns, rows } = SHEET;
for (const folder of ['exercises', 'dishes'])
  await mkdir(new URL(`assets/${folder}/`, app), { recursive: true });

/** Shadows and floors end softly instead of at the edge of the picture. */
async function soften(input, { edge, shadow }) {
  const { data, info } = await sharp(input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const near = Math.min(x, y, w - 1 - x, h - 1 - y);
      const at = (y * w + x) * 4 + 3;
      const solid = data[at] > 235;
      const ramp = Math.min(1, near / (solid ? edge : 60));
      data[at] *= ramp * ramp * (3 - 2 * ramp) * (solid ? 1 : shadow);
    }
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .png()
    .toBuffer();
}

const frame = (id, i) => join(from, 'exercises', `${id}-${String(i).padStart(2, '0')}.png`);
for (const id of Object.keys(MOVES)) {
  if (!existsSync(frame(id, frames(id) - 1))) {
    console.warn(`${id}: not rendered, kept as it was`);
    continue;
  }
  const pictures = await Promise.all(
    Array.from({ length: frames(id) }, (_, i) => soften(frame(id, i), { edge: 24, shadow: 1 })),
  );
  const composite = pictures.map((input, i) => ({
    input,
    left: (i % columns) * width,
    top: Math.floor(i / columns) * height,
  }));
  await sharp(pictures.at(loops(id) ? 0 : -1))
    .webp({ quality: 84, alphaQuality: 90, effort: 6 })
    .toFile(to(`exercises/${id}`));
  await sharp({
    create: { width: width * columns, height: height * rows, channels: 4, background: '#0000' },
  })
    .composite(composite)
    .webp({ quality: 68, alphaQuality: 80, effort: 5 })
    .toFile(to(`exercises/${id}-moves`));
}
for (const { id } of DISHES) {
  const input = join(from, 'dishes', `${id}.png`);
  if (!existsSync(input)) console.warn(`${id}: not rendered, kept as it was`);
  else
    await sharp(await soften(input, { edge: 1, shadow: 0.32 }))
      .webp({ quality: 84, alphaQuality: 90, effort: 6 })
      .toFile(to(`dishes/${id}`));
}

const exercise = (id) => `  ${id}: {
    still: require('../../assets/exercises/${id}.webp'),
    sheet: require('../../assets/exercises/${id}-moves.webp'),
    frames: ${frames(id)},
    loop: ${loops(id)},
  },`;
await writeFile(
  new URL('src/parts/pictures.generated.ts', app),
  `// Written by scripts/pictures/pack.mjs.
import type { DISHES, ExerciseId } from '@besa7a/core';

export const SHEET = { ratio: ${width} / ${height}, columns: ${columns}, rows: ${rows} };

interface Movement {
  still: number;
  /** All positions in one picture, row by row. */
  sheet: number;
  frames: number;
  /** Goes round instead of there and back. */
  loop: boolean;
}

export const MOVE_PICTURES: Record<ExerciseId, Movement> = {
${Object.keys(MOVES).map(exercise).join('\n')}
};

export const DISH_PICTURES: Record<(typeof DISHES)[number]['id'], number> = {
${DISHES.map(({ id }) => `  ${id}: require('../../assets/dishes/${id}.webp'),`).join('\n')}
};
`,
);
