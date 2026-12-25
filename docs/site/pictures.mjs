// The app's own drawings as SVG files: exercises that move, and dishes.
import {
  drawDish,
  drawExercise,
  PLATE_SIZE,
  secondsOf,
  STILL,
  viewOf,
} from '../../packages/core/src/index.ts';

const FRAMES = 16;

function path({ fill = 'none', stroke, width }, d, animation = '') {
  const line = stroke ? ` stroke="${stroke}" stroke-width="${width}"` : '';
  return `<path d="${d}" fill="${fill}"${line}>${animation}</path>`;
}
const svg = (view, content) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(' ')}" width="${view[2]}" height="${view[3]}" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`;

export const dishSvg = (id) =>
  svg(
    [0, 0, PLATE_SIZE, PLATE_SIZE],
    drawDish(id)
      .map((shape) => path(shape, shape.d))
      .join(''),
  );

/** Only what moves is animated. The first frame is the still position. */
export function exerciseSvg(id, moves) {
  const at = (i) => drawExercise(id, (STILL + i / FRAMES) % 1);
  const frames = Array.from({ length: moves ? FRAMES + 1 : 1 }, (_, i) => at(i));
  const shapes = frames[0].map((shape, i) => {
    const values = frames.map((frame) => frame[i].d);
    const animation = values.every((d) => d === shape.d)
      ? ''
      : `<animate attributeName="d" dur="${secondsOf(id)}s" repeatCount="indefinite" values="${values.join(';')}"/>`;
    return path(shape, shape.d, animation);
  });
  return svg(viewOf(id), shapes.join(''));
}
