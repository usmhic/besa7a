// The app's own pictures: the dishes, and a few exercises that move.
import { cp, mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { MOVES } from '../../packages/core/src/index.ts';
import { frames, SHEET } from '../../scripts/pictures/sheet.mjs';

const assets = new URL('../../apps/mobile/assets/', import.meta.url);

export async function copyPictures(dist, exercises) {
  await cp(new URL('dishes/', assets), new URL('img/dishes/', dist), { recursive: true });
  await mkdir(new URL('img/exercises/', dist), { recursive: true });
  await Promise.all(exercises.map((id) => exercise(dist, id)));
}

/** A still, and the sheet of the app as one picture that moves there and back. */
async function exercise(dist, id) {
  const from = (name) => new URL(`exercises/${name}.webp`, assets).pathname;
  const to = (name) => new URL(`img/exercises/${name}.webp`, dist).pathname;
  await cp(from(id), to(`${id}-still`));
  const { width, height, columns } = SHEET;
  const sheet = await sharp(from(`${id}-moves`)).toBuffer();
  const pictures = await Promise.all(
    Array.from({ length: frames(id) }, (_, i) =>
      sharp(sheet)
        .extract({
          left: (i % columns) * width,
          top: Math.floor(i / columns) * height,
          width,
          height,
        })
        .resize(420)
        .png()
        .toBuffer(),
    ),
  );
  // Slower at both ends: the time between two pictures follows a cosine.
  const last = pictures.length - 1;
  const at = (i) => (Math.acos(1 - (2 * i) / last) / Math.PI) * (MOVES[id].seconds * 500);
  const there = pictures.slice(0, last).map((_, i) => Math.round(at(i + 1) - at(i)));
  const order = [...pictures, ...pictures.slice(1, last).reverse()];
  const delay = [...there, ...there.toReversed()];
  await sharp(order, { join: { animated: true } })
    .webp({ quality: 58, delay, loop: 0, effort: 4 })
    .toFile(to(id));
}
