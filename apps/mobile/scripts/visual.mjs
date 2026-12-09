import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'visual');

export const MAX_CHANGED_RATIO = 0.001;
const STATUS_BAR_PX = { ios: 180, android: 150 };

export const TARGETS = {
  ios: { statusBar: STATUS_BAR_PX.ios, stories: 'stories.txt' },
  android: { statusBar: STATUS_BAR_PX.android, stories: 'stories.txt' },
  'ios-dark': { statusBar: STATUS_BAR_PX.ios, stories: 'stories.txt' },
  'android-dark': { statusBar: STATUS_BAR_PX.android, stories: 'stories.txt' },
  'ios-large': { statusBar: STATUS_BAR_PX.ios, stories: 'stories-large.txt' },
  'android-large': { statusBar: STATUS_BAR_PX.android, stories: 'stories-large.txt' },
};

export const readStoryIds = (stories = 'stories.txt') =>
  readFileSync(join(root, stories), 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

export const maestroFlow = (ids, platform) =>
  [
    'appId: ${APP_ID}',
    `name: M17 visual capture (${platform})`,
    '---',
    '- launchApp',
    ...ids.flatMap((id) => [
      '- retry:',
      '    maxRetries: 3',
      '    commands:',
      `      - openLink: tappy://catalog/${id}`,
      '      - extendedWaitUntil:',
      '          visible:',
      `            id: visual-story-${id}`,
      '          timeout: 20000',
      '- waitForAnimationToEnd',
      `- takeScreenshot: visual/output/actual/${platform}/${id}`,
    ]),
    '',
  ].join('\n');

const maskTop = (png, rows) => {
  const limit = Math.min(rows, png.height) * png.width * 4;
  png.data.fill(0, 0, limit);
  return png;
};

export const compareImages = (baseline, actual, ignoreTopRows) => {
  if (baseline.width !== actual.width || baseline.height !== actual.height) {
    return { ok: false, reason: 'size', changedRatio: 1, diff: null };
  }
  const expected = maskTop(baseline, ignoreTopRows);
  const received = maskTop(actual, ignoreTopRows);
  const diff = new PNG({ width: baseline.width, height: baseline.height });
  const changed = pixelmatch(
    expected.data,
    received.data,
    diff.data,
    baseline.width,
    baseline.height,
    {
      threshold: 0.1,
    },
  );
  const changedRatio = changed / (baseline.width * baseline.height);
  return { ok: changedRatio <= MAX_CHANGED_RATIO, reason: 'pixels', changedRatio, diff };
};

const readPng = (file) => PNG.sync.read(readFileSync(file));

export const compareAll = (platform, ids) => {
  const baselineDir = join(root, 'baselines', platform);
  const actualDir = join(root, 'output', 'actual', platform);
  const diffDir = join(root, 'output', 'diff', platform);
  mkdirSync(diffDir, { recursive: true });
  return ids.map((id) => {
    const baselineFile = join(baselineDir, `${id}.png`);
    const actualFile = join(actualDir, `${id}.png`);
    if (!existsSync(actualFile)) {
      return { id, ok: false, reason: 'missing-capture' };
    }
    if (!existsSync(baselineFile)) {
      return { id, ok: false, reason: 'missing-baseline' };
    }
    const result = compareImages(
      readPng(baselineFile),
      readPng(actualFile),
      TARGETS[platform].statusBar,
    );
    if (result.diff) {
      writeFileSync(join(diffDir, `${id}.png`), PNG.sync.write(result.diff));
    }
    return { id, ok: result.ok, reason: result.reason, changedRatio: result.changedRatio };
  });
};

const findFiles = (directory, suffix) =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      return findFiles(path, suffix);
    }
    return path.endsWith(suffix) ? [path] : [];
  });

export const collect = (platform, ids, maestroOutput) => {
  const actualDir = join(root, 'output', 'actual', platform);
  mkdirSync(actualDir, { recursive: true });
  return ids.filter((id) => {
    const [found] = findFiles(maestroOutput, join('actual', platform, `${id}.png`));
    if (found) {
      copyFileSync(found, join(actualDir, `${id}.png`));
    }
    return found !== undefined;
  });
};

const approve = (platform, ids) => {
  const baselineDir = join(root, 'baselines', platform);
  mkdirSync(baselineDir, { recursive: true });
  for (const id of ids) {
    copyFileSync(
      join(root, 'output', 'actual', platform, `${id}.png`),
      join(baselineDir, `${id}.png`),
    );
    console.log(`approved ${platform}/${id}`);
  }
};

const main = (args) => {
  const [command, platform, ...rest] = args;
  if (!Object.hasOwn(TARGETS, platform)) {
    console.error(
      'usage: visual.mjs <flow|collect|compare|approve> <ios|android|ios-dark|android-dark|ios-large|android-large> [story ids for approve]',
    );
    return 2;
  }
  const ids = readStoryIds(TARGETS[platform].stories);
  if (command === 'flow') {
    const file = join(root, 'output', `flow-${platform}.yaml`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, maestroFlow(ids, platform));
    console.log(file);
    return 0;
  }
  if (command === 'collect') {
    const collected = collect(platform, ids, rest[0] ?? join(root, 'output', 'maestro'));
    console.log(`collected ${collected.length}/${ids.length}`);
    return collected.length === ids.length ? 0 : 1;
  }
  if (command === 'compare') {
    const results = compareAll(platform, ids);
    writeFileSync(
      join(root, 'output', `report-${platform}.json`),
      JSON.stringify(results, null, 2),
    );
    for (const result of results) {
      const ratio =
        result.changedRatio === undefined ? '' : ` ${(result.changedRatio * 100).toFixed(3)}%`;
      console.log(`${result.ok ? 'PASS' : 'FAIL'} ${result.id} ${result.reason}${ratio}`);
    }
    return results.every((result) => result.ok) ? 0 : 1;
  }
  if (command === 'approve') {
    if (rest.length === 0) {
      console.error('approve needs the story ids that a person reviewed');
      return 2;
    }
    const unknown = rest.filter((id) => !ids.includes(id));
    if (unknown.length > 0) {
      console.error(`not in the ${platform} story list: ${unknown.join(', ')}`);
      return 2;
    }
    approve(platform, rest);
    return 0;
  }
  console.error(`unknown command ${command}`);
  return 2;
};

if (basename(process.argv[1] ?? '') === 'visual.mjs') {
  process.exitCode = main(process.argv.slice(2));
}
