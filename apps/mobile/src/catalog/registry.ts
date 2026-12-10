import { composeStories } from '@storybook/react';

import * as amountStories from '@/components/amount-text.stories';
import * as buttonStories from '@/components/app-button.stories';
import * as listStories from '@/components/list-group.stories';
import * as saleRowStories from '@/components/sale-row.stories';
import * as statusStories from '@/components/status-badge.stories';
import * as recoveryStories from '@/features/auth/recovery-notice.stories';
import * as captureStories from '@/features/charge/charge-capture.stories';
import * as reviewStories from '@/features/charge/charge-form.stories';
import * as ledgerStories from '@/features/charge/charge-ledger.stories';
import * as chargeStateStories from '@/features/charge/charge-states.stories';
import * as shareReceiptStories from '@/features/charge/share-receipt.stories';
import * as demoStories from '@/features/demo/demo-controls.stories';
import * as historyStories from '@/features/history/history-list.stories';
import * as recentStories from '@/features/home/recent-sales.stories';
import * as todayStories from '@/features/home/today-received.stories';
import * as profileStories from '@/features/profile/profile-view.stories';
import * as summaryStories from '@/features/summary/summary-totals.stories';
import * as summaryScreenStories from '@/features/summary/summary-view.stories';
import { isRecord } from '@/lib/guards';

import { isFullScreen } from './story-frame';

const modules = [
  { name: 'button', testID: 'story-button', stories: composeStories(buttonStories) },
  { name: 'amount', testID: 'story-amount', stories: composeStories(amountStories) },
  { name: 'status', testID: 'story-status', stories: composeStories(statusStories) },
  { name: 'summary', testID: 'summary-received', stories: composeStories(summaryStories) },
  { name: 'charge-state', testID: '', stories: composeStories(chargeStateStories) },
  { name: 'share-receipt', testID: '', stories: composeStories(shareReceiptStories) },
  { name: 'ledger', testID: '', stories: composeStories(ledgerStories) },
  { name: 'capture', testID: '', stories: composeStories(captureStories) },
  { name: 'review', testID: '', stories: composeStories(reviewStories) },
  { name: 'sale-row', testID: '', stories: composeStories(saleRowStories) },
  { name: 'list', testID: '', stories: composeStories(listStories) },
  { name: 'demo', testID: '', stories: composeStories(demoStories) },
  { name: 'home-today', testID: '', stories: composeStories(todayStories) },
  { name: 'home-recent', testID: '', stories: composeStories(recentStories) },
  { name: 'history', testID: '', stories: composeStories(historyStories) },
  { name: 'summary-screen', testID: '', stories: composeStories(summaryScreenStories) },
  { name: 'profile', testID: '', stories: composeStories(profileStories) },
  { name: 'recovery', testID: '', stories: composeStories(recoveryStories) },
];

const storyTestID = (parameters: unknown, fallback: string): string => {
  const value = isRecord(parameters) ? parameters.testID : undefined;
  return typeof value === 'string' ? value : fallback;
};

const kebab = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

export const catalogEntries = modules.flatMap(({ name, testID, stories }) =>
  Object.entries(stories).map(([story, Story]) => ({
    id: `${name}--${kebab(story)}`,
    testID: storyTestID(Story.parameters, testID),
    fullScreen: isFullScreen(Story.parameters),
    Story,
  })),
);

export const findCatalogEntry = (id: string) => catalogEntries.find((entry) => entry.id === id);
