---
name: Hue Hunt
description: Color palette finder for your photos, on a night sky where only the photo's colors shine.
colors:
  night-top: "#010208"
  night-mid: "#030820"
  night-bottom: "#0A1636"
  hill-back: "#070E26"
  hill-front: "#02040D"
  panel: "#0B1430"
  lamp-gold: "#F5D98B"
  lamp-gold-hover: "#F9E4A8"
  ink-on-gold: "#0A1435"
  logo-lime: "#DAFA9C"
  logo-grey: "#5C5C5C"
  starlight: "#FFFFFF"
  mist: "#B9C4E6"
  haze: "#9EABD3"
  error-rose: "#FFB3C0"
typography:
  display:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "72px"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.036em"
  display-mobile:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "44px"
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: "-0.036em"
  headline:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: "-0.036em"
  headline-large:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "56px"
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: "-0.036em"
  title:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.55
  body-mobile:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.55
  caption:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.4
  nav-caption:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1.2
  label:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 600
    lineHeight: 1.2
  value:
    fontFamily: "DM Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.4
  value-small:
    fontFamily: "DM Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.4
  logo:
    fontFamily: "Funnel Display, Instrument Sans, sans-serif"
    fontSize: "22px"
    fontWeight: 500
    letterSpacing: "-0.02em"
rounded:
  xs: "2px"
  sm: "8px"
  md: "10px"
  lg: "14px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "20px"
  lg: "32px"
  xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.lamp-gold}"
    textColor: "{colors.ink-on-gold}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 26px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.lamp-gold-hover}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.starlight}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 26px"
    height: "48px"
  button-install:
    backgroundColor: "transparent"
    textColor: "{colors.lamp-gold}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "44px"
  app-window:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.lg}"
  swatch:
    rounded: "{rounded.sm}"
---

# Design System: Hue Hunt

## Overview

**Creative North Star: "The Night Darkroom"**

Hue Hunt is a dark, quiet room built for one job: showing the colors of a photo. The night sky, its hills and its few stars are the walls of the room; they are deep, low-saturation navy so that the user's photo and its six swatches are always the brightest, most saturated things on screen. The interface itself speaks in two voices only: white and misty blue for words, a single lamp-gold for the one thing to do next.

The tool is crisp and precise. Values are set in mono, corners are tight, panels are separated by tone and hairlines rather than shadows, and nothing decorative competes with a swatch. The sky gives the product its warmth; the tool on top of it stays exact.

**Key Characteristics:**
- Deep navy gradient sky with sparse stars and two dark hills, on every screen.
- The photo and its palette are the only saturated color; chrome is navy, white and mist.
- One gold action per screen; lime appears only in the logo.
- Tight corners (8–14px), mono values, hairline borders.
- Flat tonal layering; no drop shadows.

## Colors

A near-monochrome navy night, lit by one warm lamp.

### Primary
- **Lamp Gold** (`lamp-gold`): the single primary action on a screen ("Choose a photo"), the Install outline, the drag-over outline and the focus ring. Text on it is Ink on Gold.

### Secondary
- **Logo Lime** (`logo-lime`) with **Logo Grey** (`logo-grey`): only inside the six-square logo mark. Never on buttons, links or text.

### Neutral
- **Night Top / Mid / Bottom** (`night-top`, `night-mid`, `night-bottom`): the vertical sky gradient (0%, 50%, 100%).
- **Back Hill / Front Hill** (`hill-back`, `hill-front`): the two layered hill silhouettes anchored to the bottom of the page.
- **Panel Navy** (`panel`): the inside of the app window and other working surfaces.
- **Starlight** (`starlight`): headings, swatch names, primary text; also the stars.
- **Mist** (`mist`): body copy, nav links, secondary values.
- **Haze** (`haze`): small notes and helper text (still ≥ 4.5:1 on the sky).
- **Error Rose** (`error-rose`): inline error messages.

### Named Rules
**The Photo Is Brighter Rule.** No interface color may be more saturated than the swatches it frames. If a new element draws the eye before the photo does, it is wrong.

**The One Lamp Rule.** Lamp Gold marks one action per screen (plus Install and focus). A second gold button means one of them should be secondary.

## Typography

**Display Font:** Instrument Sans (with system-ui)
**Body Font:** Instrument Sans (with system-ui)
**Label/Mono Font:** DM Mono, for every color value, file name and technical note
**Logo Font:** Funnel Display, for the "Hue Hunt" wordmark only

**Character:** a precise neo-grotesk that reads as a tool, paired with a mono that makes values look copyable.

### Hierarchy
- **Display** (500, 72px desktop / 44px phone, 1.02, -0.036em): the one hero headline per screen.
- **Headline** (500, 40px phone / 56px desktop, 1.04): page titles such as "How it works", "My palettes", the 404 page.
- **Title** (600, 18px): step and section titles, swatch names in lists.
- **Body** (400, 18px desktop / 17px phone, 1.55): explanatory copy; the home subhead is one line at desktop width.
- **Caption** (400, 14px): status lines, error messages, small header actions (Install, Choose another).
- **Label** (600, 15px): buttons and nav.
- **Value** (DM Mono 500, 13px; 12px under swatches where six sit in a row): HEX / RGB / HSL, percentages, file names, code snippets.
- **Nav caption** (500, 11px): the short labels under the phone nav icons ("Help", "Palettes").

### Named Rules
**The Mono Means Copyable Rule.** Anything set in DM Mono is a value the user can copy or a literal (file type, file name). Never set prose in mono.

## Layout

Content sits in a 1280px container with 48px side padding from 640px up and 16px on phones. The home hero is centred: headline, one line of copy, the two actions, then the app window, which takes the remaining height of the first screen and fades into the hills. On phones everything stacks, buttons go full width with "Take a photo" first, and the palette strip wraps to three columns.

The hills strip is `clamp(150px, 18vw, 260px)` tall and always anchored to the bottom of the page, never the viewport; content keeps clear of it with bottom padding.

## Elevation & Depth

Flat. Depth comes from tone: the sky is darkest, the app window's frame is a 5% white veil with a 14% mist hairline, and its inside is Panel Navy. There are no drop shadows anywhere; the only glow is the faint drop-shadow on the gold sparkles in the sky.

### Named Rules
**The Tone Not Shadow Rule.** To lift a surface, make it a step lighter navy and give it a hairline (`rgba(201,211,240,0.12–0.16)`). Never add a box-shadow.

## Shapes

Tight, consistent corners: 2px on the logo cells, 8px on swatches and small chips, 10px on buttons and images, 14px on the app window. Circles are only for stars and for the tap-to-pick marker.

## Components

### Buttons
- **Shape:** tightly rounded (10px), 48px tall (44px for header actions).
- **Primary:** Lamp Gold fill, Ink on Gold text, 600 weight, 26px side padding.
- **Secondary:** transparent with a mist hairline (`rgba(201,211,240,0.45)`), white text; hover brightens the border to white and adds a 5% white fill.
- **Install:** transparent with a 70% gold hairline and gold text; shown only when the browser offers install.
- **Hover / Press:** hover shifts colour over 160ms; press scales to 0.97 over 140ms with the strong ease-out.
- **Focus:** 2px Lamp Gold outline, 3px offset.

### App Window
- **Corner Style:** 14px outer frame, 10px inner panel.
- **Background:** 5% white veil frame around a Panel Navy body.
- **Border:** mist hairline; turns Lamp Gold while a file is dragged over the page.
- **Header bar:** 44px, file name in Value type on the left, output tabs on the right.

### Swatch
- 8px corners, a tall colour block, then name (Title, white) and value line (Value, mist). The name and value always accompany the colour, so it never relies on hue alone.

### Navigation
- Text links in Mist, 15px/500, hover to white; the current page is white with a 1px gold underline and `aria-current="page"`. On phones each link is a 44px icon with a short visible caption. Logo left, links and Install right.

### Tabs
- Mist text, 13px/500; the selected tab is white on a 10% white chip with a hairline. Never gold. Arrow keys move between tabs.

## Do's and Don'ts

### Do:
- **Do** keep the night sky, stars and both hills behind every screen.
- **Do** show every colour with its name and values in text.
- **Do** use DM Mono for every HEX / RGB / HSL value and percentage.
- **Do** keep one Lamp Gold action per screen.

### Don't:
- **Don't** use pill-shaped buttons; corners are 10px.
- **Don't** add box-shadows or glows to panels or buttons.
- **Don't** use lime outside the logo mark.
- **Don't** let stars sit behind headline or body text (the star layer is masked around the hero copy).
- **Don't** add a mascot or character illustration.
