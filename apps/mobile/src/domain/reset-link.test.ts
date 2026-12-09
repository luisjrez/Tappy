import { tokenFromResetLink } from './reset-link';

describe('tokenFromResetLink', () => {
  it('reads the token from the fragment of the app reset link', () => {
    expect(tokenFromResetLink('tappy://password-reset#token=Ab3_x-9QzK')).toBe('Ab3_x-9QzK');
  });

  it('ignores any other fragment parameter such as a destination', () => {
    expect(
      tokenFromResetLink('tappy://password-reset#token=Ab3_x-9QzK&next=https://evil.example'),
    ).toBe('Ab3_x-9QzK');
  });

  it.each([
    ['a token in the query string', 'tappy://password-reset?token=Ab3_x-9QzK'],
    ['another app path', 'tappy://login#token=Ab3_x-9QzK'],
    ['an external web destination', 'https://evil.example/password-reset#token=Ab3_x-9QzK'],
    ['another scheme', 'evil://password-reset#token=Ab3_x-9QzK'],
    ['a tampered token', 'tappy://password-reset#token=Ab3%20x<script>'],
    ['an empty token', 'tappy://password-reset#token='],
    ['an oversized token', `tappy://password-reset#token=${'a'.repeat(257)}`],
    ['no link at all', null],
  ])('refuses %s', (_case, link) => {
    expect(tokenFromResetLink(link)).toBeNull();
  });
});
