# Tappy mobile

Expo (SDK 58) app for iOS and Android. Scope, screens and delivery matrix: [M01 consolidation](../../docs/planning/MOBILE_M01_CONSOLIDATION.md).

## Requirements

- Node `22.23.4` (`.node-version`). Node ≥22.18 is required because `app.config.ts` imports TypeScript through Node's native type stripping.
- Xcode with an iOS 16.4+ simulator, and Android Studio with an API 24+ emulator.

## Setup

```bash
cp .env.example .env
npm ci
npm run ios       # or: npm run android
```

## Environments

| `EXPO_PUBLIC_TAPPY_ENV` | API                                              | Build                                                                |
| ----------------------- | ------------------------------------------------ | -------------------------------------------------------------------- |
| `development`           | any http(s) URL, usually `http://localhost:8000` | `Tappy Dev`, `mx.tappy.mobile.dev`                                   |
| `preview`               | https only                                       | `Tappy Prueba`, `mx.tappy.mobile.preview`, internal EAS distribution |

`production` is rejected on purpose: this plan does not deliver an operating build. The config fails with a list of problems when a variable is missing or invalid, or when a public variable looks like a credential. Public variables are embedded in the app, so they never hold pey keys, tokens or bank data.

## Checks

```bash
npm run verify    # expo lint + tsc + jest
```
