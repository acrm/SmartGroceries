# Frontend PWA Bootstrap Prompt (Clean/DDD)

Use this prompt in GitHub "Jumpstart your project with Copilot" to create a production-ready frontend repository.

## 1) Goal
Create a frontend-only web app that:
- Works in desktop and mobile browsers.
- Works as installable PWA (home-screen app, standalone mode).
- Supports offline app-shell after first online load.
- Uses Clean/DDD-style architecture.
- Enforces strict AI-agent workflow with mandatory version bumping.

## 2) Stack
- React 19 + TypeScript
- Vite
- Zustand (or equivalent lightweight state)
- vite-plugin-pwa
- GitHub Pages deployment compatibility

## 3) Required Repository Structure

```text
.
├── .github/
│   ├── copilot-instructions.md
│   └── workflows/deploy.yml
├── docs/
│   ├── ARCHITECTURE.md
│   ├── GAME_LOGIC.md
│   ├── TODO.md
│   └── AGENT_BOOTSTRAP_PROMPT.md
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── scripts/
│   └── update-version.js
├── src/
│   ├── domain/
│   ├── application/
│   ├── infrastructure/
│   ├── presentation/
│   │   ├── components/
│   │   └── pages/
│   ├── App.tsx
│   ├── main.tsx
│   ├── App.css
│   └── index.css
├── tmp/
│   └── .gitkeep
├── AI_AGENT_INSTRUCTIONS.md
├── build-notes.md
├── index.html
├── package.json
├── version.json
├── vite.config.ts
├── tsconfig.json
├── tsconfig.app.json
└── tsconfig.node.json
```

## 4) Clean/DDD Contract (Mandatory)

Implement architecture rules:
- `domain/`: entities, value objects, domain rules, pure TS only.
- `application/`: use-cases, app services, state orchestration.
- `infrastructure/`: storage adapters (e.g., localStorage), external integrations.
- `presentation/`: React pages/components only, no business logic leakage.
- Dependency direction: presentation -> application -> domain; infrastructure plugged into application via interfaces.

Add `docs/ARCHITECTURE.md` with:
- Folder responsibilities.
- Dependency boundaries.
- State ownership and persistence strategy.

## 5) PWA Contract (Mandatory)

Configure full PWA support:
- Add `vite-plugin-pwa`.
- Configure manifest with:
  - `name`, `short_name`, `description`
  - `start_url`, `scope`
  - `display: standalone`
  - `theme_color`, `background_color`, `lang`
  - icons (at least app icons + maskable where possible)
- Register service worker in `src/main.tsx`.
- Enable app-shell/offline cache and SPA fallback.
- Ensure compatibility with non-root base path (GitHub Pages repo path).

`index.html` must include:
- `viewport`
- `theme-color`
- `apple-mobile-web-app-capable`
- `mobile-web-app-capable`
- `apple-touch-icon`

## 6) Versioning & Commit Workflow (Mandatory)

Version format: `<weekCode>-<minor>.<build>`.

Create `version.json`:

```json
{
  "weekCode": "2026w10",
  "minor": 0,
  "build": 1,
  "currentVersion": "2026w10-0.1"
}
```

Create `scripts/update-version.js` that:
- Supports `--minor`, `--desc`, `--commit-staged-only`, `--no-commit`.
- Updates `version.json` + `package.json` version field.
- Appends `build-notes.md` line: `- <version> — <description>`.
- Creates commit message: `<version>: <description>` (unless `--no-commit`).

`package.json` scripts must include:
- `bump:build`
- `bump:minor`
- `bump:build:staged`
- `bump:minor:staged`

## 7) Temporary Files Policy (Mandatory)

- Temporary/debug/patch/rewrite files are allowed only inside `tmp/`.
- Do not create temp files in repository root or source folders.
- After commit, remove temporary files from `tmp/`.
- Keep `tmp/.gitkeep` only.

## 8) Instructions Files (Mandatory)

Create/update both:
- `AI_AGENT_INSTRUCTIONS.md`
- `.github/copilot-instructions.md`

Both files must enforce:
- Chat language: Russian.
- File content language: English.
- Mandatory bump after tracked changes.
- Docs synchronization after source changes.
- Temporary files policy from section 7.

## 9) Documentation (Mandatory)

Create/update concise docs:
- `README.md`: setup, run, build, deploy, architecture summary, PWA behavior.
- `docs/GAME_LOGIC.md`: functional behavior/rules.
- `docs/TODO.md`: roadmap.
- `docs/ARCHITECTURE.md`: Clean/DDD boundaries and module map.
- `docs/AGENT_BOOTSTRAP_PROMPT.md`: exact verbatim copy of the original bootstrap prompt used to create the project.

Rules for the prompt copy:
- Keep the file text-identical to the source prompt (no paraphrasing, trimming, or formatting cleanup).
- If the prompt is updated and reused to regenerate or re-bootstrap the project, replace this file with the new exact copy.

## 10) Deployment (Mandatory)

Configure `vite.config.ts` with repo-aware base:
- production base: `/<repo>/`
- dev base: `/`

Provide `.github/workflows/deploy.yml` for GitHub Pages deploy from `dist`.

## 11) Validation Steps (Run End-to-End)

Run and ensure success:

```bash
npm install
npm run typecheck
npm run lint
npm run build
```

Then perform first version bump:

```bash
npm run bump:build -- --desc "Initial Clean DDD PWA bootstrap"
```

## 12) Final Report Format (Russian)

Return concise report with:
1. What was created/updated.
2. Architecture summary (Clean/DDD).
3. PWA readiness summary (manifest, SW, offline, install mode).
4. Validation results (`typecheck`, `lint`, `build`).
5. Final version from `version.json`.
6. Remaining manual steps:
   - push to remote,
   - enable GitHub Pages,
   - verify public URL.

## 13) Scope Guardrails

- Keep implementation minimal and coherent.
- Do not add unrelated features.
- Prefer simple, maintainable code.
- Preserve existing files when compatible; otherwise update to meet this contract.
