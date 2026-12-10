const penStatusBar = 50;
const islandInset = 62;

export const bandTop = (insetTop: number): number =>
  Math.max(insetTop, islandInset) - islandInset + penStatusBar;
