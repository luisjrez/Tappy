import { render, screen } from '@testing-library/react-native';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { catalogEntries } from './registry';

const entries = catalogEntries;

const requiredStates = ['loading', 'empty', 'error', 'uncertain', 'review', 'longest-amount'];

describe('component catalog', () => {
  it.each(entries)(
    '$id renders the real component and names ticket, design and state',
    async ({ testID, Story }) => {
      await render(<Story />);

      expect(screen.getByTestId(testID)).toBeOnTheScreen();
      expect(Story.parameters.ticket).toMatch(/^M\d{2}$/);
      expect(Story.parameters.design).toMatch(/^Pen [A-Za-z0-9]+ · /);
      expect(typeof Story.parameters.state).toBe('string');
    },
  );

  it('covers the loading, empty, error, uncertain, review and longest amount states', () => {
    const states = new Set(entries.map(({ Story }) => Story.parameters.state));

    expect(requiredStates.filter((state) => !states.has(state))).toEqual([]);
  });

  it.each(['stories.txt', 'stories-large.txt'])('lists only existing stories in %s', (file) => {
    const listed = readFileSync(join(__dirname, '../../visual', file), 'utf8')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    const known = new Set(entries.map((entry) => entry.id));

    expect(listed.filter((id) => !known.has(id))).toEqual([]);
    expect(listed.length).toBeGreaterThan(0);
  });
});
