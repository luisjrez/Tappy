import { DarkTheme, DefaultTheme } from 'expo-router';

import { navigationTheme } from './navigation-theme';

describe('navigationTheme', () => {
  it.each(['light', 'dark'] as const)(
    'should put the brand green behind %s screens while they slide',
    (scheme) => {
      expect(navigationTheme(scheme).colors.background).toBe('#185C46');
    },
  );

  it('should keep the rest of the platform theme for each scheme', () => {
    expect(navigationTheme('light').dark).toBe(false);
    expect(navigationTheme('dark').dark).toBe(true);
    expect(navigationTheme('light').colors.card).toBe(DefaultTheme.colors.card);
    expect(navigationTheme('dark').colors.card).toBe(DarkTheme.colors.card);
  });
});
