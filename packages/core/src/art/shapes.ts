/** One filled or stroked path. The app and the website both draw lists of these, bottom one first. */
export interface Shape {
  d: string;
  fill?: string;
  stroke?: string;
  width?: number;
}
export type Point = readonly [x: number, y: number];

const n = (value: number) => Math.round(value * 10) / 10;
export const add = (a: Point, b: Point, scale = 1): Point => [
  a[0] + b[0] * scale,
  a[1] + b[1] * scale,
];
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const between = (a: Point, b: Point, t: number): Point => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
];
export const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** From a to b, one unit long. */
export function direction(a: Point, b: Point): Point {
  const length = distance(a, b) || 1;
  return [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
}
/** 0 points right, 90 down. */
export const heading = (degrees: number): Point => [
  Math.cos((degrees * Math.PI) / 180),
  Math.sin((degrees * Math.PI) / 180),
];

/** A smooth closed line through the points. */
export function blob(points: Point[]): string {
  const at = (i: number) => points[(i + points.length) % points.length]!;
  let d = `M${n(at(0)[0])} ${n(at(0)[1])}`;
  for (let i = 0; i < points.length; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(p1[0] + (p2[0] - p0[0]) / 6)} ${n(p1[1] + (p2[1] - p0[1]) / 6)} ${n(p2[0] - (p3[0] - p1[0]) / 6)} ${n(p2[1] - (p3[1] - p1[1]) / 6)} ${n(p2[0])} ${n(p2[1])}`;
  }
  return `${d}Z`;
}

/** An ellipse, turned by some degrees. */
export function oval([x, y]: Point, rx: number, ry = rx, turn = 0): string {
  const [c, s] = heading(turn);
  const [dx, dy] = [rx * c, rx * s];
  return `M${n(x - dx)} ${n(y - dy)}A${n(rx)} ${n(ry)} ${n(turn)} 1 1 ${n(x + dx)} ${n(y + dy)}A${n(rx)} ${n(ry)} ${n(turn)} 1 1 ${n(x - dx)} ${n(y - dy)}Z`;
}

export const line = (...points: Point[]) =>
  points.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('');

/** A box with round corners around a centre, turned by some degrees. */
export function box([x, y]: Point, w: number, h: number, r = 3, turn = 0): string {
  const [c, s] = heading(turn);
  const at = (px: number, py: number) => `${n(x + px * c - py * s)} ${n(y + px * s + py * c)}`;
  const [a, b] = [w / 2, h / 2];
  const arc = `A${r} ${r} 0 0 1 `;
  return `M${at(r - a, -b)}L${at(a - r, -b)}${arc}${at(a, r - b)}L${at(a, b - r)}${arc}${at(a - r, b)}L${at(r - a, b)}${arc}${at(-a, b - r)}L${at(-a, r - b)}${arc}${at(r - a, -b)}Z`;
}
