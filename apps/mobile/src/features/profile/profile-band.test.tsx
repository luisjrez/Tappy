import { render, screen } from '@testing-library/react-native';

import { ProfileBand } from './profile-view';

const mockFontScale = jest.fn(() => 1);

jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 393, height: 852, scale: 3, fontScale: mockFontScale() }),
}));

const renderBand = async (fontScale: number) => {
  mockFontScale.mockReturnValue(fontScale);
  await render(
    <ProfileBand
      title="Panadería Aurora"
      email="operadora@tappy.example"
      role="Operador"
      onBack={jest.fn()}
    />,
  );
};

describe('ProfileBand', () => {
  it('puts the avatar beside the merchant name at the default text size', async () => {
    await renderBand(1);

    expect(screen.getByTestId('profile-header')).toHaveStyle({ flexDirection: 'row' });
  });

  it('puts the avatar above the merchant name when the text is large', async () => {
    await renderBand(2);

    expect(screen.getByTestId('profile-header')).not.toHaveStyle({ flexDirection: 'row' });
  });
});
