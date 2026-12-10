# SmartGroceries Test

A separate, installable test build that uses the same application source.
The production config, deployment workflow, and application source are unchanged.

From the repository root, use Node.js 20+:

```sh
npm ci
npm exec -- vite build --config test-app/vite.config.ts
npm exec -- vite preview --config test-app/vite.config.ts
```

Open http://127.0.0.1:4174/. Make a few synthetic purchases and verify that
they remain after a reload. This baseline intentionally does not add JSON
export. For the follow-up, build the export-enabled revision and serve it at
the exact same origin (including the same port). Do not clear its site data.

The build output is `test-app/dist/`, separate from production `dist/`. For
testing installation on a phone, serve it at the root of a dedicated HTTPS
origin and keep that origin stable between revisions. Do not copy it under
the production GitHub Pages host, even in a subfolder: browser storage is
shared across paths, and the production service worker can control its
subpaths. The test build intentionally uses the real storage schema/key,
isolated by browser origin. Use synthetic data only.
