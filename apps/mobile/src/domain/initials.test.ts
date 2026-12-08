import { initialsOf } from './initials';

describe('initialsOf', () => {
  it('takes the first letters of the first two words', () => {
    expect(initialsOf('Panadería Aurora Demo')).toBe('PA');
  });

  it('falls back to the email parts when there is no merchant name', () => {
    expect(initialsOf('operadora.demo@tappy.example')).toBe('OD');
  });
});
