# Hue Hunt

**Color palette finder for your photos.** Take a photo, choose an image, or paste a screenshot, and Hue Hunt shows its main colors, each with a name, HEX, RGB and HSL, ready to copy as CSS variables or a Tailwind config.

Everything runs in your browser. Images never leave your device: there is no server, no account and no upload.

## Features

- **Six main colors from any picture**, each named from a list of 32,004 color names, with the share of the image it covers.
- **Three ways in:** "Choose a photo", "Take a photo" (phones and tablets), or drag and drop or paste an image anywhere on the page. PNG, JPG and WEBP up to 20 MB; phone photos keep their EXIF orientation.
- **Tap-to-pick:** tap any point in the photo for the exact color of that pixel, shown in a zoomed loupe. Keyboard users move it with the arrow keys (1px, or 10px with Shift), press Enter to add the color to the palette, and Escape to close.
- **Copy anything:** tap a swatch or any HEX / RGB / HSL value. Copy the palette as CSS variables or a Tailwind config, or download it as a 1200×630 PNG card.
- **My palettes:** save palettes in this browser (with a small thumbnail), then open, copy, download or delete them, with undo.
- **Installable and offline:** an installable web app (PWA) that keeps working without a connection once it has been opened.
- **Accessible:** real buttons and labels, visible focus, screen-reader announcements for progress and copies, 44px touch targets, and reduced-motion support.

## Getting started

Requires Node.js 22 or later.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server (the service worker is off in development) |
| `npm run build` | Static export to `out/`, then generates the offline service worker `out/sw.js` |
| `npm run preview` | Serves `out/` like a static host on http://localhost:4173 (`-- --port 8080` to change) |
| `npm test` | Runs the Vitest suite once (`npm run test:watch` to keep it running) |
| `npm run lint` | ESLint |

To try offline mode and installing, use `npm run build && npm run preview`, open the page once, then go offline.

## How the colors are found

All of this runs in a Web Worker (`lib/palette.worker.ts`), so the page never freezes. The worker reports progress back to the page as it goes.

1. **Sampling.** The image is drawn to a canvas scaled so its longest side is 200px. Pixels with alpha below 125 are skipped. The pixel buffer is transferred (not copied) to the worker.
2. **Color space.** Each pixel goes sRGB → linear RGB → XYZ (D65) → CIELAB, where distances match how different colors look.
3. **Clustering.** k-means in Lab with k = 10, at most 20 iterations, stopping early when no centroid moves more than 0.5. It starts from k-means++ with a seeded random generator, so the same image always gives the same palette.
4. **Merging.** Clusters closer than ΔE 5 (CIEDE2000), which look the same at a glance, are merged.
5. **Choosing.** Every cluster covering 3% or more is kept. A smaller one (0.5–3%) is kept only if it is a true accent: at least ΔE 20 from every larger color, and not a blend lying between two of them, like the pixels where a red and a white stripe meet. Everything else is folded into its nearest kept color. At most 6 colors are kept.
6. **Shares.** Percentages are shares of the whole image and always add up to 100.
7. **Names.** Each color gets the nearest name from [`color-name-list`](https://github.com/meodai/color-names) by CIEDE2000. The list's Lab values are computed once and cached in the worker. If two colors land on the same name, the later one is marked "(lighter)" or "(darker)".

Each color is returned as `{ hex, rgb, hsl, lab, percentage, name, isLight }`, where `isLight` means relative luminance above 0.5 (dark text reads better on it).

## Project structure

```
app/
  layout.tsx             Fonts, metadata, the sky and hills, service worker registration
  page.tsx               Home: hero, image input, and the app window (example or your result)
  palettes/page.tsx      My palettes: list, open, copy, download, delete with undo
  how-it-works/page.tsx  How it works
  not-found.tsx          404 page
  manifest.ts            Web app manifest
  icon.svg, favicon.ico, apple-icon.png
components/
  Header.tsx             Logo, navigation, Install app button
  Sky.tsx                Night sky, stars, sparkles and hills
  DropZone.tsx           Buttons, file inputs, page-wide drag and drop and paste, status row
  PaletteWindow.tsx      The app window: image, swatches, values, CSS / Tailwind tabs
  ImagePicker.tsx        Tap-to-pick with the loupe and keyboard control
  Palette.tsx            Palette list (used on My palettes)
  ServiceWorker.tsx      Registers sw.js and offers "Reload" when a new version is ready
lib/
  colors.ts              Conversions, CIEDE2000, palette extraction (pure, no DOM)
  naming.ts              Nearest color name, lighter/darker for repeated names
  palette.worker.ts      The Web Worker
  palette-client.ts      Talks to the worker; cancelling a job terminates it
  image.ts               Validation, decoding (EXIF-aware), pixel sampling
  picker.ts              Full-resolution pixel reads, loupe drawing, display ↔ image coordinates
  export.ts              CSS variables, Tailwind config, PNG card, clipboard
  storage.ts             Saved palettes in localStorage (every access guarded)
  store.tsx              App state: status, image, palette, progress, error
  useInstallPrompt.ts    The beforeinstallprompt handling
  __tests__/             Vitest suite
scripts/
  build-sw.mjs           Generates out/sw.js with the precache list after `next build`
  sw.template.js         The service worker source
  preview.mjs            Static preview server for out/
PRODUCT.md               Who it's for and what it must do
DESIGN.md                The visual system ("The Night Darkroom")
```

## Tests

`npm test` runs:

- **Conversions:** known Lab values (white L\* 100; black L\* 0; #FF0000 L\* 53.24 a\* 80.09 b\* 67.20), within 0.01.
- **CIEDE2000:** all 34 test pairs from Sharma, Wu & Dalal (2005), within 0.0001.
- **Extraction on synthetic images:**
  - a 50/50 red/blue image gives two colors at 50% each
  - a solid color gives one at 100%
  - the same image twice gives an identical palette
  - transparent pixels are skipped
  - small accents are kept and edge blends folded in
- **Naming:** red is named "…Red…"; repeated names get "(lighter)" / "(darker)".
- **Export:** the exact CSS variables and Tailwind formats, with deduplicated keys.

`lib/__tests__/sweep.test.ts` is a tuning aid, skipped unless `HUEHUNT_SWEEP_DIR` points at raw RGBA dumps of real photos. It prints the palette for several settings side by side.

## Offline and installing

- `npm run build` writes `out/sw.js` with every exported file to precache (about 2.6 MB, including the color-name list) and a version taken from their contents.
- **Pages** are network-first, with the cached copy used offline.
- **Scripts, styles, fonts and icons** are cache-first.
- **Updates:** a new version installs in the background, and the page offers **Reload** instead of swapping files under an open tab.
- **"Install app"** appears in the header only when the browser offers installation (Chromium-based browsers). It stays hidden when the app is already installed. On iOS, use Share → Add to Home Screen.

## Deploying

The build is a static site in `out/`; any static host works (Netlify, Vercel, Cloudflare Pages, GitHub Pages, S3).

- **Pages are folders** (`trailingSlash: true`), so `/how-it-works/` is served from `how-it-works/index.html` even on hosts without clean-URL rules.
- **Serve `404.html`** for unknown paths.
- **Don't cache `sw.js`:** serve it with `Cache-Control: no-cache` (or a short max-age), so updates reach users. Everything under `_next/static/` has hashed file names and can be cached for good.
- **Use HTTPS.** Service workers and the clipboard require it (`localhost` is exempt).

## Privacy

- Images are decoded, sampled and analysed in the browser. Nothing is uploaded or sent anywhere.
- Saved palettes live in this browser's `localStorage` only. Clearing site data removes them.
- There are no cookies, analytics or third-party requests: the fonts are self-hosted at build time.

## Credits

- Color names: [color-name-list](https://github.com/meodai/color-names) by David Aerne and contributors (MIT).
- Example photo (`public/sample/dune.webp`): Luca Zanon on [Unsplash](https://unsplash.com/photos/aViOQZzikVs) (Unsplash License).
- Fonts: Instrument Sans, Funnel Display and DM Mono, from Google Fonts (SIL Open Font License).
- CIEDE2000 reference data: G. Sharma, W. Wu, E. N. Dalal, "The CIEDE2000 color-difference formula", *Color Research & Application* 30 (2005).
