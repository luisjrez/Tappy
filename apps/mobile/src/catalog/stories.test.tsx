import { render, screen } from '@testing-library/react-native';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { catalogEntries } from './registry';

const requiredStates = ['loading', 'empty', 'error', 'uncertain', 'review', 'longest-amount'];

const coreScreens = ['home-today', 'home-recent', 'history', 'summary', 'profile'];
const screenStates = ['loading', 'empty', 'error', 'ready'];

const parameter = (parameters: unknown, key: string): unknown =>
  typeof parameters === 'object' && parameters !== null && key in parameters
    ? Object.getOwnPropertyDescriptor(parameters, key)?.value
    : undefined;

describe('component catalog', () => {
  it.each(catalogEntries)(
    '$id renders the real component and names ticket, design and state',
    async ({ testID, Story }) => {
      await render(<Story />);

      expect(screen.getByTestId(testID)).toBeOnTheScreen();
      expect(Story.parameters.ticket).toMatch(/^M\d{2}[a-z]?$/);
      expect(Story.parameters.design).toMatch(/^Pen [A-Za-z0-9]+ · /);
      expect(typeof Story.parameters.state).toBe('string');
    },
  );

  it('covers the loading, empty, error, uncertain, review and longest amount states', () => {
    const states = new Set(catalogEntries.map(({ Story }) => Story.parameters.state));

    expect(requiredStates.filter((state) => !states.has(state))).toEqual([]);
  });

  it.each(coreScreens)('gives the %s screen loading, empty, error and ready stories', (name) => {
    const states = new Set(
      catalogEntries
        .filter(({ Story }) => parameter(Story.parameters, 'screen') === name)
        .map(({ Story }) => Story.parameters.state),
    );

    expect(screenStates.filter((state) => !states.has(state))).toEqual([]);
  });

  it.each(['stories.txt', 'stories-large.txt'])('lists only existing stories in %s', (file) => {
    const listed = readFileSync(join(__dirname, '../../visual', file), 'utf8')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    const known = new Set(catalogEntries.map((entry) => entry.id));

    expect(listed.filter((id) => !known.has(id))).toEqual([]);
    expect(listed.length).toBeGreaterThan(0);
  });
});
