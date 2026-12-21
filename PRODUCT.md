# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Designers and developers who want the palette of a photo to use in their own work: a website, an app, a design file. They are often mid-task, on a laptop with a screenshot or reference image, or on a phone with the camera pointed at something they saw. Their job is to get usable color values (and the CSS or Tailwind to paste) out of an image quickly.

## Product Purpose

Hue Hunt finds the colors in an image. The user takes a photo or uploads one, and sees its six main colors, each with a name, HEX, RGB and HSL, the share of the image it covers, and one-tap copying. Tapping any point on the image shows the exact color there. Palettes can be saved on the device.

Success: someone goes from "I like the colors in this picture" to values pasted into their code or design in well under a minute, without an account.

## Positioning

Fast and free. No account, no sign-up, no paid APIs, no upload wait: the result appears as soon as the image is chosen, because all processing happens in the browser.

## Operating Context

- Inputs: PNG, JPG or WEBP from the file picker, drag and drop, or the phone camera (`capture="environment"`).
- Outputs the user carries elsewhere: HEX / RGB / HSL values, a block of CSS custom properties, a Tailwind config snippet.
- Used on desktop browsers and phones; installable as a PWA and usable offline once installed.

## Capabilities and Constraints

- Static export (Next.js App Router, TypeScript, Tailwind CSS); no backend. Images never leave the device.
- Color extraction: downscale to ~150px wide, skip transparent pixels, k-means with k = 6 and k-means++ init in CIELAB, run in a Web Worker so the UI never freezes.
- Color names: nearest entry in the `color-name-list` package (32,004 names) by CIEDE2000 / deltaE in Lab.
- Saved palettes live in localStorage only (no sync across devices).
- Screens: Home, Results, My palettes, How it works.
- Install button appears only when the browser fires `beforeinstallprompt` and the app is not already installed.
- Open: pricing is "free" with no plans to monetize stated; do not add paid tiers or limits.

## Brand Commitments

- Name: Hue Hunt.
- Public launch: the product is meant for real users, so every screen must be ship-ready (errors, empty states, offline, accessibility).

## Evidence on Hand

- No users, testimonials, usage numbers or press yet. Do not invent any.
- The 32,004 figure is the count of names in the installed `color-name-list` package.
- Sample image on the home screen: `public/sample/dune.webp` (Luca Zanon, Unsplash License) with its real computed palette.

## Product Principles

1. Values first: every color is something a designer can copy and use immediately, in the format their code expects.
2. Nothing in the way: no account, no upload, no wait; the first action is always picking an image.
3. Private by construction: the image stays on the device, and the product says so plainly.
4. Honest output: the palette shown is exactly what the algorithm computed; no curated or "improved" colors.

## Accessibility & Inclusion

- WCAG 2.2 AA: text contrast at least 4.5:1, visible focus rings, real buttons and labels, touch targets at least 44px.
- Color is never the only carrier of information: every swatch also shows its name and values in text.
- Respect `prefers-reduced-motion`.
