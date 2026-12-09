import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PNG } from 'pngjs';

import { TARGETS, compareImages, maestroFlow, readStoryIds } from './visual.mjs';

const solid = (width, height, [r, g, b]) => {
  const png = new PNG({ width, height });
  for (let index = 0; index < png.data.length; index += 4) {
    png.data[index] = r;
    png.data[index + 1] = g;
    png.data[index + 2] = b;
    png.data[index + 3] = 255;
  }
  return png;
};

const paint = (png, { x, y, width, height }, [r, g, b]) => {
  for (let row = y; row < y + height; row += 1) {
    for (let column = x; column < x + width; column += 1) {
      const index = (row * png.width + column) * 4;
      png.data[index] = r;
      png.data[index + 1] = g;
      png.data[index + 2] = b;
    }
  }
  return png;
};

const white = [255, 255, 255];
const ink = [25, 34, 29];

test('passes identical captures', () => {
  const result = compareImages(solid(100, 200, white), solid(100, 200, white), 20);
  assert.equal(result.ok, true);
  assert.equal(result.changedRatio, 0);
});

test('fails when an amount is clipped and returns the diff image', () => {
  const baseline = paint(solid(100, 200, white), { x: 10, y: 100, width: 60, height: 20 }, ink);
  const clipped = paint(solid(100, 200, white), { x: 10, y: 100, width: 30, height: 20 }, ink);
  const result = compareImages(baseline, clipped, 20);
  assert.equal(result.ok, false);
  assert.ok(result.changedRatio > 0.02);
  assert.ok(result.diff instanceof PNG);
});

test('ignores the status bar rows', () => {
  const baseline = paint(solid(100, 200, white), { x: 0, y: 0, width: 40, height: 10 }, ink);
  const laterClock = paint(solid(100, 200, white), { x: 50, y: 0, width: 40, height: 10 }, ink);
  assert.equal(compareImages(baseline, laterClock, 20).ok, true);
});

test('fails when the capture size changes', () => {
  const result = compareImages(solid(100, 200, white), solid(100, 210, white), 20);
  assert.deepEqual([result.ok, result.reason], [false, 'size']);
});

test('builds a Maestro flow that waits for each story before the screenshot', () => {
  const flow = maestroFlow(['review--revisar'], 'ios');
  assert.match(flow, /openLink: tappy:\/\/catalog\/review--revisar/);
  assert.match(flow, /id: visual-story-review--revisar/);
  assert.match(flow, /takeScreenshot: visual\/output\/actual\/ios\/review--revisar/);
});

test('large text targets capture their own story list with the platform status bar', () => {
  assert.deepEqual(Object.keys(TARGETS), [
    'ios',
    'android',
    'ios-dark',
    'android-dark',
    'ios-large',
    'android-large',
  ]);
  assert.equal(TARGETS['ios-large'].statusBar, TARGETS.ios.statusBar);
  assert.equal(TARGETS['android-large'].statusBar, TARGETS.android.statusBar);
  const large = readStoryIds(TARGETS['ios-large'].stories);
  assert.ok(large.length > 0);
  assert.notDeepEqual(large, readStoryIds(TARGETS.ios.stories));
});
