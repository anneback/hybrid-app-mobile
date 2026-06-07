# jesann-hybrid/mobile

Capacitor shell that wraps `@jesann-hybrid/webapp` for iOS and Android distribution.

See `../docs/superpowers/specs/2026-06-05-jesann-hybrid-design.md` for full design context.

## Requirements

- Node 20 (see `.nvmrc`)
- pnpm (auto-activated by `corepack enable`, pinned via `packageManager` field)
- Xcode + CocoaPods (for iOS builds)
- Android SDK (for Android builds)
- Fastlane (for submission lanes)

## How it works

This repo contains no application code. It installs `@jesann-hybrid/webapp` as an npm package from the GitLab registry, copies its `dist/` into `www/`, and lets Capacitor build native apps from that.

```
@jesann-hybrid/webapp@1.4.0 (npm registry)
        │
        ▼
  pnpm install
        │
        ▼
  node_modules/@jesann-hybrid/webapp/dist/
        │
        ▼
  stage-webapp.mjs → www/
        │
        ▼
  cap sync → ios/ + android/
        │
        ▼
  fastlane build → .ipa / .aab
```

## Scripts

| Script              | What it does                                        |
| ------------------- | --------------------------------------------------- |
| `pnpm dev`          | Interactive local dev (pick version, stage, launch) |
| `pnpm stage`        | Copy webapp dist/ → www/                            |
| `pnpm lint`         | ESLint                                              |
| `pnpm format`       | Prettier write                                      |
| `pnpm format:check` | Prettier check                                      |
| `pnpm test`         | Unit tests (Vitest)                                 |
| `pnpm cap <cmd>`    | Capacitor CLI                                       |

## Local development

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

The `dev` script will:

1. Check your GitLab registry auth
2. Let you pick a published webapp version
3. Install it to `.dev-cache/`
4. Stage it to `www/`
5. Run `cap sync` and launch the simulator

## Bumping the webapp version

The webapp version is pinned in `package.json` as an exact dependency. To bump:

```bash
pnpm add @jesann-hybrid/webapp@1.5.0
git add package.json pnpm-lock.yaml
git commit -m "chore: bump webapp 1.4.0 → 1.5.0"
```

## Version override (CI)

To build against a specific webapp version without changing the repo, trigger a pipeline manually with `WEBAPP_VERSION=1.3.2`. The install step will use that version instead of the pinned one.

## GitLab one-time setup

1. In the **webapp** project: Settings → CI/CD → Job token permissions → add this project.
2. Replace `99999` in `.npmrc` with the webapp project's numeric ID.

## Demo mode

Fastlane lanes are structurally complete but run in demo mode:

- iOS: unsigned simulator build (no Match signing)
- Android: `assembleRelease` (no keystore)
- Submit lanes log "would upload" instead of actually submitting

To go live: add `MATCH_GIT_URL`, `APP_STORE_CONNECT_API_KEY`, `GOOGLE_PLAY_JSON_KEY`, and `ANDROID_KEYSTORE_BASE64` as CI variables.
