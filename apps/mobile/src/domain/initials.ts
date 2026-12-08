export const initialsOf = (name: string): string =>
  name
    .split(/[\s@.]+/)
    .filter((word) => word.length > 0)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
