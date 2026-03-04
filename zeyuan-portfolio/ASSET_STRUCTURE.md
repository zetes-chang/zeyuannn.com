# Asset Structure (Deployment Ready)

This repo is now cleaned for deployment. Keep and deploy only this project folder:

- `/Users/zeyuan/Documents/Zeyuan.com/zeyuan-portfolio`

## Folder Layout

- `src/`
  - React app code (landing page, sidebar, theme, shared layout, legacy page renderer)
- `public/site-pages/`
  - One folder per migrated page slug
  - Each folder contains `index.html` and its assets (for that page)
- `index.html`
  - Vite entry html
- `package.json`
  - Build/runtime scripts

## URL Mapping Rule

Any migrated page follows this mapping:

- URL: `/<slug>`
- Source file: `public/site-pages/<slug>/index.html`

Example:

- URL: `/govt-bond`
- File: `public/site-pages/govt-bond/index.html`

## Imported Slugs (Current)

- `about`
- `archived-experiment`
- `archived-hci`
- `archived-product-design`
- `asthma`
- `bmw`
- `charting-3`
- `emotutor`
- `faded`
- `firefly-1`
- `freshness-tag`
- `govt-bond`
- `hedging-asset-loan-origination`
- `home`
- `microgame`
- `pass-i-on`
- `reverse`
- `siemens`
- `siri`
- `tapsonics`
- `usage-metrics`
- `ux-consulting`
- `words-matters`

## Add New Page Later

1. Create `public/site-pages/<slug>/`
2. Put source at `public/site-pages/<slug>/index.html`
3. Add `<slug>` to `legacyProjectSlugs` in `src/projectData.js`
4. Test route `http://localhost:5173/<slug>`

## Cleanup Completed

- Removed top-level duplicates/backups:
  - `site_dump_2.0/`
  - `site-pages.partial.backup.1770824116/`
  - `site-pages.link.backup.1770824116`
  - `zeyuannn-site/`
- Removed runtime/build artifacts:
  - `zeyuan-portfolio/node_modules/`
  - `zeyuan-portfolio/dist/`
- Removed all `.DS_Store` files under `/Users/zeyuan/Documents/Zeyuan.com`
- Removed unused legacy assets/folders in prior cleanup:
  - `public/projects/`
  - `public/site-pages 2`
  - `public/site-pages.partial`
  - `public/legacy`
  - `public/pass-i-on`

## Deploy Note

For Vercel, set project root to:

- `/Users/zeyuan/Documents/Zeyuan.com/zeyuan-portfolio`
