const RESET_LINK_PREFIX = 'tappy://password-reset#';
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{1,256}$/;

export const tokenFromResetLink = (link: string | null): string | null => {
  if (link === null || !link.startsWith(RESET_LINK_PREFIX)) {
    return null;
  }
  const token = new URLSearchParams(link.slice(RESET_LINK_PREFIX.length)).get('token');
  return token !== null && TOKEN_PATTERN.test(token) ? token : null;
};
