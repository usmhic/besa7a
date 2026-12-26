// How the pictures of a movement are laid out in one file.
export const SHEET = { width: 480, height: 381, columns: 5, rows: 4 };
const FRAMES = { plank: 8, calmBreathing: 12, briskWalk: 16, easyWalk: 16 };
export const frames = (id) => FRAMES[id] ?? 20;
export const loops = (id) => id.endsWith('Walk');
