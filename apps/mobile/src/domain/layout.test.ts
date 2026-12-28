import { describe, expect, it } from 'vitest';
import { layoutFor } from './layout';

describe('layoutFor', () => {
  it('gives phones one column, as wide as the phone', () => {
    for (const width of [320, 390, 440]) {
      const { wide, short, one } = layoutFor(width, 844);
      expect({ wide, short, side: one.paddingHorizontal }).toEqual({
        wide: false,
        short: false,
        side: 20,
      });
    }
  });

  it('puts two columns side by side on tablets', () => {
    expect(layoutFor(800, 1280).wide).toBe(true);
    expect(layoutFor(1366, 1024).wide).toBe(true);
  });

  it('keeps a phone on its side clear of the camera', () => {
    const { wide, short, two } = layoutFor(874, 402, 62);
    expect(wide).toBe(true);
    expect(short).toBe(true);
    expect(two.paddingHorizontal).toBe(62);
  });

  it('knows a small phone from a usual one', () => {
    expect(layoutFor(320, 568).small).toBe(true);
    expect(layoutFor(390, 844).small).toBe(false);
  });

  it('stays one column when half a tablet is too narrow for two', () => {
    expect(layoutFor(507, 1024).wide).toBe(false);
  });

  it('does not add the camera twice when the page is centred', () => {
    expect(layoutFor(874, 402, 62).one.paddingHorizontal).toBe(20);
  });
});
