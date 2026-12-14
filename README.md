# Cinema for AI Creators (`cinema-guide`)

Static cinematography reference website for AI video creators, generated from the pinned `cinema-skill` catalogue.

- **Production site:** `https://cinema.swiftwf.com`
- **Runtime:** Node.js `>= 24` ESM (`"type": "module"`), zero runtime or dev npm dependencies
- **Output:** 100% static HTML, CSS, JS, SVG diagrams, and local WebP plates under `dist/`

## Architecture

- `data/catalogue/`: Pinned copy of all 15 JSON files from `cinema-skill/catalogue/`.
- `data/catalogue-manifest.json`: Pinned catalogue semver, sync timestamp, entry count, and SHA-256 checksums for all 15 files.
- `data/media-manifest.json`: Verified local image plate entries (`/assets/examples/*.webp`) validated before every build.
- `data/media-briefs.json`: Deterministic Google Flow + Nano Banana prompt queue exported by `npm run media:briefs`.
- `src/`: Zero-dependency static site generator (`config.mjs`, `catalogue.mjs`, `semver.mjs`, `html.mjs`, `prompt-formatter.mjs`, `diagrams.mjs`, `layout.mjs`, and `pages/`).
- `scripts/`: Build, catalogue sync, drift gate, link checker, accessibility/security validator, media brief exporter, and local preview server.
- `static/`: Design tokens, stylesheets, progressive-enhancement client script, favicon, and local example assets.

### Catalogue Drift Gate

`npm run check:drift` and `npm run build` verify that every pinned file in `data/catalogue/` matches its SHA-256 hash in `data/catalogue-manifest.json` and passes schema validation. When the sibling `cinema-skill` checkout is present (`../cenima-skill` or `--source <dir>`), the build fails if the pinned `catalogue_version` is older than upstream or if any file hash differs.

## Commands

Requires Node.js `>= 24`:

```bash
# Sync the 15 catalogue JSON files from a local cinema-skill checkout and update data/catalogue-manifest.json
npm run sync:catalogue -- --source ../cenima-skill

# Verify pinned catalogue integrity (add --strict-source to require upstream skill repo)
npm run check:drift -- --source ../cenima-skill --strict-source

# Build the static site into dist/ (runs drift check and media manifest validation first)
npm run build

# Serve dist/ locally on http://127.0.0.1:4173
npm run preview

# Run all unit and integration tests (build dist/ first so link and a11y dist checks pass)
npm test

# Crawl dist/ for broken internal links, fragment anchors, assets, and Pages root files
npm run check:links

# Validate accessibility, mobile viewport tags, CSS braces, and static security invariants
npm run check:a11y

# Export deterministic Batch 1 & Batch 2 media generation briefs to data/media-briefs.json
npm run media:briefs
```

## CI & GitHub Pages Deployment

- **CI (`.github/workflows/ci.yml`)**: Runs on every push and pull request. Executes drift check, build, `npm test`, `npm run check:links`, and `npm run check:a11y`.
- **Pages Deploy (`.github/workflows/deploy.yml`)**: Runs on `push` to `main` (and `workflow_dispatch`), verifies the full build, uploads `dist/`, and deploys via `actions/deploy-pages@v4`.
- **Optional strict upstream drift check in CI**: Set repository variable `SKILL_REPO` (for example `amir-qayyum-khan/cinema-skill`) and, if the skill repository is private, secret `SKILL_REPO_TOKEN` so CI checks out the skill repository as a sibling directory and enforces `--strict-source`.

### Custom Domain & DNS (`cinema.swiftwf.com`)

The build outputs `dist/CNAME` with `cinema.swiftwf.com` and `dist/.nojekyll`.

1. In your DNS provider, create a `CNAME` record:
   - **Host / Name:** `cinema`
   - **Target / Value:** `<github-user-or-org>.github.io`
2. In the GitHub repository settings under **Pages**:
   - Set **Source** to **GitHub Actions**.
   - Set **Custom domain** to `cinema.swiftwf.com`.
   - Enable **Enforce HTTPS** once DNS propagation completes.

## Licences

- **Site code (`src/`, `scripts/`, `static/`, `test/`):** MIT License — see [LICENSE](LICENSE).
- **Site prose and catalogue documentation:** Creative Commons Attribution 4.0 International (CC BY 4.0) — see [LICENSE-CONTENT](LICENSE-CONTENT).
