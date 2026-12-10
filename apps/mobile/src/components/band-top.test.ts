import { bandTop } from './band-top';

describe('bandTop', () => {
  it.each([
    [62, 50],
    [59, 50],
    [47, 50],
    [0, 50],
    [72, 60],
  ])(
    'should start the band content like the Pen 50 pt status bar under a %d pt inset',
    (inset, top) => {
      expect(bandTop(inset)).toBe(top);
    },
  );
});
