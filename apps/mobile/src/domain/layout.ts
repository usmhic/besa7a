/** The widest a column of text and buttons gets; longer lines are tiring to read. */
const COLUMN = 560;
/** The narrowest a column may be when two stand side by side. */
const NARROW = 330;
const GAP = 20;
const SIDE = 20;

export interface Layout {
  /** Two columns side by side: tablets, foldables, browsers and phones on their side. */
  wide: boolean;
  /** Not much height: a phone on its side. */
  short: boolean;
  /** Less height than most phones have: pictures step back for the words. */
  small: boolean;
  /** One column in the middle, and the room of two. Both widths include the space at the sides. */
  one: { maxWidth: number; paddingHorizontal: number };
  two: { maxWidth: number; paddingHorizontal: number };
}

/** How pages use a window. `inset` is what the camera takes from the sides of a phone on its side. */
export function layoutFor(width: number, height: number, inset = 0): Layout {
  const fit = (content: number) => {
    const maxWidth = content + 2 * SIDE;
    // What is already free beside a centred page counts towards the camera.
    const beside = Math.max(0, (width - maxWidth) / 2);
    return { maxWidth, paddingHorizontal: Math.max(SIDE, inset - beside) };
  };
  const two = fit(2 * COLUMN + GAP);
  const room = Math.min(width, two.maxWidth) - 2 * two.paddingHorizontal;
  return {
    wide: room >= 2 * NARROW + GAP,
    short: height < 500,
    small: height < 620,
    one: fit(COLUMN),
    two,
  };
}
