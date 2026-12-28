import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/** Each layer may use itself and the ones after it. The screens in `app/` may use all of them. */
const LAYERS = [['parts'], ['ui', 'native'], ['state'], ['api'], ['device', 'health'], ['domain']];

describe('the layers of docs/architecture.md', () => {
  const src = fileURLToPath(import.meta.resolve('./'));
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' })
    .map((file) => file.replaceAll('\\', '/'))
    .filter((file) => /\/.*\.tsx?$/.test(file));

  it.each(LAYERS)('%s only uses what is below it', (...folders) => {
    const above = LAYERS.slice(
      0,
      LAYERS.findIndex((layer) => layer[0] === folders[0]),
    ).flat();
    const wrong = files
      .filter((file) => folders.some((folder) => file.startsWith(`${folder}/`)))
      .flatMap((file) =>
        [...readFileSync(src + file, 'utf8').matchAll(/from '(@\/(\w+)[^']*|\.\.\/[^']*)'/g)]
          .filter(([, path, folder]) => path?.startsWith('..') || above.includes(folder ?? ''))
          .map(([, path]) => `${file} uses ${path}`),
      );
    expect(wrong).toEqual([]);
  });

  it('knows every folder', () => {
    const folders = new Set(files.map((file) => file.split('/')[0]));
    expect([...folders].sort()).toEqual(LAYERS.flat().sort());
  });
});
