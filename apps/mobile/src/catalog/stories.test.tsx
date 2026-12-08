import { composeStories } from '@storybook/react';
import { render, screen } from '@testing-library/react-native';

import * as amountStories from '@/components/amount-text.stories';
import * as buttonStories from '@/components/app-button.stories';
import * as statusStories from '@/components/status-badge.stories';
import * as summaryStories from '@/features/summary/summary-totals.stories';

const catalog = [
  { name: 'button', testID: 'story-button', stories: composeStories(buttonStories) },
  { name: 'amount', testID: 'story-amount', stories: composeStories(amountStories) },
  { name: 'status', testID: 'story-status', stories: composeStories(statusStories) },
  { name: 'summary', testID: 'summary-received', stories: composeStories(summaryStories) },
];

const entries = catalog.flatMap(({ name, testID, stories }) =>
  Object.entries(stories).map(([story, Story]) => ({ id: `${name}/${story}`, testID, Story })),
);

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
});
