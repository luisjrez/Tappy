import type { Preview } from '@storybook/react-native';

import { StoryFrame } from '../src/catalog/story-frame';

const preview: Preview = {
  decorators: [StoryFrame],
};

export default preview;
