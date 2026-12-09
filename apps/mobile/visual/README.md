# Visual regression detector

Native screenshots of catalog stories compared against reviewed baselines.

| Target          | Stories             | Device setting                                                                    |
| --------------- | ------------------- | --------------------------------------------------------------------------------- |
| `ios`           | `stories.txt`       | iPhone 16 Pro, iOS 26.5, light theme, text size `large` (default)                 |
| `android`       | `stories.txt`       | Pixel 9 Pro XL, API 36, light theme, `font_scale` 1.0                             |
| `ios-dark`      | `stories.txt`       | same iPhone, dark theme, text size `large`                                        |
| `android-dark`  | `stories.txt`       | same Pixel, dark theme, `font_scale` 1.0                                          |
| `ios-large`     | `stories-large.txt` | same iPhone, light theme, text size `accessibility-extra-extra-extra-large` (AX5) |
| `android-large` | `stories-large.txt` | same Pixel, light theme, `font_scale` 2.0 (the largest the system setting offers) |

- Story lists hold one catalog id per line. `src/catalog/stories.test.tsx` fails if an id does not exist.
- Baselines: `baselines/<target>/<id>.png`. Output (ignored by git): `output/actual`, `output/diff`, `output/report-<target>.json`.
- Check the text size before capturing: a different scale changes every capture.

## Run

1. Start Metro with the catalog enabled: `EXPO_PUBLIC_STORYBOOK_ENABLED=true npx expo start --port 8083`. Do not set `CI=1`: it stops Metro from watching files.
2. Install the development build on the reference device. On Android, point the app at Metro (`adb reverse tcp:8081 tcp:8083`).
3. `npm run visual:flow -- <target>`
4. `npm run visual:capture -- --device <id> -e APP_ID=mx.tappy.mobile.dev visual/output/flow-<target>.yaml`
5. `npm run visual:collect -- <target>`
6. `npm run visual:compare -- <target>` exits 1 when a capture differs from its baseline by more than 0.1 % of its pixels (status bar rows are ignored), when the size changes, or when a baseline is missing. The diff image is written to `output/diff`.

## Updating a baseline

Baselines change only after a person reviews the new capture: `npm run visual:approve -- <target> <story ids>`. Never approve every story to make a failure go away.
