---
name: scene-overlay-engine
description: Build a single-section sticky frame-based scroll website where the entire page IS one video scene. No hero, no header, no nav, no footer, no normal sections — every label, card, title, progress UI, and CTA appears as a time-scheduled overlay inside the sticky stage. The user scrolls, the canvas plays the frame sequence, and overlays fade in and out on a video-time cue list. Use when the user describes a scene in seconds (not sections), gives you a frame folder + duration + fps, and wants overlays that appear and disappear at specific timestamps. Pairs with `frontend-design` for the visual language.
---

# Scene Overlay Engine

Transform a video clip into a **single full-screen scene website**. The whole page is one sticky stage. The user scrolls through the scene's duration; the canvas paints frames; overlays (labels, cards, headlines, CTAs, micro UI) fade in and out on a **video-time cue list**.

> Core philosophy: **the scene IS the page.** No surrounding chrome, no separating sections — every UI element lives inside the stage and is choreographed against video time, not scroll position.

> **Companion skill:** invoke `frontend-design` together with this skill for the visual language (typography, color palette, card styling, motion intent). This skill builds the runtime; `frontend-design` decides what it looks like.

> **Sibling skill:** `cinematic-scroll-engine` is the multi-section variant — narrative-style sites where the canvas plays through 5–8 separate text sections. Choose **scene-overlay-engine** when the brief is about a single moment (a coffee being made, a product unfolding, a dish being plated, a transformation), and **cinematic-scroll-engine** when the brief is a multi-chapter story.

---

## When to use this skill

Trigger phrases (English/Korean):
- "single full-screen sticky frame scroll", "video frame scene", "scene-based website"
- "no hero / no footer / no nav / no separate sections"
- "all UI as overlays inside the video", "overlays inside the sticky stage"
- "X-second video / Y frames at Z fps"
- "scene 12 / 15s / N frames" style briefs
- 한국어: "단일 풀스크린 영상 신", "오버레이만 있는 사이트", "히어로/풋터 없이 영상 안에 카드"

If the brief mentions multiple scroll sections or a narrative across chapters, use **cinematic-scroll-engine** instead.

---

## Quick Start

1. User provides:
   - Frame folder path + filename pattern + frame count
   - Video duration in seconds + fps
   - Overlay timeline (which labels/cards/CTAs appear at which timestamps)
2. Generate three files: `index.html` + `css/style.css` + `js/engine.js`
3. No CDN libs required (Lenis/GSAP optional). The engine is ~250 lines of vanilla JS.
4. Serve locally and test: `npx serve .` or `python3 -m http.server`

**Output structure:**
```
project/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── engine.js
└── assets/frames/<scene-id>/
    └── frame_0000.webp … frame_NNNN.webp
```

---

## Input

The user provides:
- **Required:** frame folder path + extension + frame count, video duration, fps
- **Required:** the overlay timeline as a list of `(start_time, end_time, content)` tuples
- **Optional:** brand/scene name, copy text, color palette, design direction

If the user gives you the timeline in seconds (e.g. "3.0–5.0s show Card 1 with text X"), implement it verbatim. Don't re-time it without confirming.

---

## Phase 0 — Environment Setup

Same as `cinematic-scroll-engine`. Install ffmpeg/ffprobe if missing:

```bash
which ffmpeg && ffmpeg -version | head -1 || echo "NOT_INSTALLED"
# Ubuntu/WSL: sudo apt install -y ffmpeg
# macOS:      brew install ffmpeg
# Windows:    winget install --id Gyan.FFmpeg -e
```

---

## Phase 1 — Frame Extraction

Frame count is **dictated by `duration × fps`** — typically 300–600 frames for a 10–20 second scene. The user told you the count; honor it exactly.

```bash
mkdir -p assets/frames/<scene-id>

# Required: extract at the exact fps the brief specifies, not "auto"
ffmpeg -i "<VIDEO_PATH>" \
  -vf "fps=<FPS>,scale=1920:-1" \
  -c:v libwebp -quality 80 \
  "assets/frames/<scene-id>/frame_%04d.webp"

# AVIF alternative (smaller payload, slower encode):
ffmpeg -i "<VIDEO_PATH>" \
  -vf "fps=<FPS>,scale=1920:-1" \
  -c:v libaom-av1 -still-picture 1 -crf 30 -cpu-used 6 \
  "assets/frames/<scene-id>/frame_%04d.avif"

# Verify count matches duration * fps
ls assets/frames/<scene-id>/ | wc -l
```

**Frame index convention:** if the brief says `frame_0000.webp` to `frame_0449.webp`, that's **0-based** (450 total). If it says `frame_0001.webp` to `frame_0450.webp`, that's **1-based**. Encode the convention into a `framePathFn(i)` callback so this is centralized in one place.

**No placeholder if the user gave a real video.** When the user wants to "build the structure first" without a real video, generate a multi-phase ffmpeg gradient sequence that hints at the scene phases (e.g. dark→warm→light for a coffee extraction). See [Phase 1B](#phase-1b--placeholder-frames) below.

### Phase 1B — Placeholder frames

Generate per-phase gradients via ffmpeg + concatenate by renaming. Example for a 3-phase 15s scene at 30fps:

```bash
mkdir -p assets/frames/<scene-id>

# Phase 1: 0–5s, 150 frames (dark center)
ffmpeg -hide_banner -loglevel error -f lavfi \
  -i "gradients=size=1280x720:type=radial:c0=0x150d08:c1=0x3a2317:x0=640:y0=360:speed=0.004:duration=5:rate=30" \
  -frames:v 150 -c:v libwebp -quality 80 "assets/frames/<scene-id>/phase1_%04d.webp"

# Phase 2: 5–10s, 150 frames (mid)
ffmpeg -hide_banner -loglevel error -f lavfi \
  -i "gradients=size=1280x720:type=radial:c0=0xb9783a:c1=0xe8d7c3:x0=640:y0=360:speed=0.005:duration=5:rate=30" \
  -frames:v 150 -c:v libwebp -quality 80 "assets/frames/<scene-id>/phase2_%04d.webp"

# Phase 3: 10–15s, 150 frames (light)
ffmpeg -hide_banner -loglevel error -f lavfi \
  -i "gradients=size=1280x720:type=radial:c0=0xf3e5d2:c1=0xb9783a:x0=640:y0=360:speed=0.006:duration=5:rate=30" \
  -frames:v 150 -c:v libwebp -quality 80 "assets/frames/<scene-id>/phase3_%04d.webp"

# Concatenate into a single 0-based sequence
i=0
for phase in 1 2 3; do
  for n in $(seq -f "%04g" 1 150); do
    mv "assets/frames/<scene-id>/phase${phase}_${n}.webp" \
       "$(printf 'assets/frames/<scene-id>/frame_%04d.webp' $i)"
    i=$((i+1))
  done
done
```

---

## Phase 2 — Markup (index.html)

The DOM **must** match this skeleton. The engine assumes it.

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><!-- Scene Title --></title>

  <!-- Fonts: pick warm sans-serif + KR pair (Hanken Grotesk + Pretendard works well) -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="<!-- Google Fonts URL -->" rel="stylesheet">
  <link rel="stylesheet" href="<!-- Pretendard or other KR font -->">

  <link rel="stylesheet" href="css/style.css">

  <!-- Priority preload first ~8 frames so loader can render quickly -->
  <link rel="preload" as="image" href="assets/frames/<scene-id>/frame_0000.webp" fetchpriority="high">
  <link rel="preload" as="image" href="assets/frames/<scene-id>/frame_0001.webp" fetchpriority="high">
  <!-- … repeat through frame_0007 -->
</head>
<body>

  <!-- Loader overlay -->
  <div id="loader" role="status" aria-label="Loading">
    <div class="loader-mark"><!-- Scene name --></div>
    <div class="loader-track"><div id="loader-bar"></div></div>
    <div id="loader-percent">0%</div>
  </div>

  <!--
    The ENTIRE page is this one section. No <header>, no <nav>, no other
    <section> outside this one, no <footer>. If the user asks for a header,
    nav, or footer, push back: those go INSIDE the .scene-overlay as
    overlay elements.
  -->
  <main>
    <section class="video-frame-scene scene-<id>" aria-label="<scene description>">

      <div class="sticky-stage">
        <canvas class="frame-canvas" id="frame-canvas" aria-hidden="true"></canvas>

        <!-- Optional aesthetic depth layers between canvas and overlay -->
        <div class="stage-veil" aria-hidden="true"></div>
        <div class="stage-warmth" aria-hidden="true"></div>

        <div class="scene-overlay" id="scene-overlay">

          <!-- Persistent micro UI corners (always visible, never a real header) -->
          <div class="overlay-micro overlay-top-left">
            <span class="dot" aria-hidden="true"></span>
            <span>SCENE&nbsp;<id></span>
          </div>
          <div class="overlay-micro overlay-top-right" id="time-readout" aria-live="polite">
            <span id="time-current">00.0</span>
            <span class="time-sep">/</span>
            <span><DURATION>s</span>
          </div>

          <!-- Overlay scrub progress bar (NOT a real chrome scroll bar) -->
          <div class="scrub-rail" aria-hidden="true">
            <div class="scrub-fill" id="scrub-fill"></div>
            <div class="scrub-marks">
              <!-- optional tick marks per phase -->
            </div>
          </div>

          <!-- Phase label, bottom-left -->
          <div class="phase-label" id="phase-label">
            <span class="phase-tick" aria-hidden="true"></span>
            <span class="phase-text" id="phase-text">SCENE LABEL</span>
          </div>

          <!-- Optional bottom-right ending micro line -->
          <div class="ending-micro" id="ending-micro" aria-hidden="true">
            <!-- ending text, only fades in near the end -->
          </div>

          <!-- ─────────────────────────
               TIME-SCHEDULED OVERLAYS
               One <article>/<div> per content card or title.
               Each gets a unique id matching the JS schedule.
          ───────────────────────── -->

          <article class="overlay-card card-<key>" id="card-<key>" data-phase="<key>">
            <header class="card-head">
              <span class="card-label">LABEL</span>
              <span class="card-step">01</span>
            </header>
            <h2 class="card-title">Title text</h2>
            <p class="card-body">Body text</p>
          </article>

          <!-- Headlines, completion blocks, CTA, recipe-notes etc. -->

        </div>
      </div>

      <!-- Spacer determines total scroll distance for the section -->
      <div class="scroll-spacer" id="scroll-spacer"></div>

    </section>
  </main>

  <!-- Optional grain overlay for analog warmth -->
  <div class="grain" aria-hidden="true"></div>

  <script src="js/engine.js"></script>
</body>
</html>
```

### Required DOM contracts

| Element | id | Purpose |
|---------|----|---------|
| `<canvas class="frame-canvas">` | `frame-canvas` | Where frames are painted |
| `<section class="video-frame-scene">` | — | Outer wrapper, has `position: relative` |
| `<div class="sticky-stage">` | — | The full-viewport sticky-positioned stage |
| `<div class="scene-overlay">` | `scene-overlay` | Holds all overlays (`pointer-events: none` by default; children re-enable) |
| `<div class="scroll-spacer">` | `scroll-spacer` | Sets section scroll height via CSS variable |
| `#loader` + `#loader-bar` + `#loader-percent` | — | Visible while frames preload |
| `#scrub-fill` | — | Width animates 0→100% with section progress |
| `#time-current` | — | Text content set every tick to the current videoTime |
| `#phase-text` + `#phase-label` | — | Bottom-left phase label |

---

## Phase 3 — Style System (css/style.css)

```css
:root {
  /* Project palette — replace per scene */
  --bg:           /* main scene bg, used by loader + body */;
  --text-main:    /* primary text on overlays */;
  --text-secondary: /* card body text */;
  --accent:       /* warm accent color used by phase tick, scrub fill, accent glow */;
  --card-dark:    /* rgba — dark glass card bg */;
  --card-light:   /* rgba — light glass card bg */;
  --card-border:  /* rgba — card border */;
  --accent-glow:  /* rgba — accent glow */;

  --font-sans:    'Hanken Grotesk', system-ui, sans-serif;
  --font-kr:      'Pretendard Variable', system-ui, sans-serif;

  --ease-out:     cubic-bezier(0.22, 1, 0.36, 1);

  --scroll-distance:        9600px;   /* desktop */
  --scroll-distance-mobile: 7200px;
}

*, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }

html { scroll-behavior: auto; }   /* native scroll only — Lenis NOT used here */

body {
  font-family: var(--font-sans);
  background: var(--bg);
  color: var(--text-main);
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
  /* Mandatory for any project with Korean (CJK) copy. Without this, lines
     break mid-word — "첫 한 방울이 전체 경" instead of "첫 한 방울이". The
     overflow-wrap clause keeps long English tokens from spilling out. */
  word-break: keep-all;
  overflow-wrap: break-word;
}

/* ─── Section + Sticky Stage ─── */

.video-frame-scene { position: relative; width: 100%; }

.scroll-spacer {
  width: 100%;
  height: var(--scroll-distance);
  pointer-events: none;
}

.sticky-stage {
  position: sticky;
  top: 0;
  width: 100%;
  height: 100vh;
  height: 100svh;          /* mobile address-bar safe */
  overflow: hidden;
  background: var(--bg);
  z-index: 1;
}

.frame-canvas {
  position: absolute; inset: 0;
  width: 100%; height: 100%;
  z-index: 1;
}

.scene-overlay {
  position: absolute; inset: 0; z-index: 3;
  pointer-events: none;
}
.scene-overlay > * { pointer-events: auto; }
.scene-overlay [aria-hidden="true"] { pointer-events: none; }

/* ─── Persistent micro UI ─── */

.overlay-micro {
  position: absolute;
  display: inline-flex; align-items: center; gap: 0.55rem;
  font-size: 11px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  font-weight: 500;
  color: var(--text-secondary);
  font-variant-numeric: tabular-nums;
}
.overlay-top-left  { top: 28px; left: 32px; }
.overlay-top-right { top: 28px; right: 32px; }

/* ─── Scrub rail ─── */

.scrub-rail {
  position: absolute;
  bottom: 30px; left: 50%; transform: translateX(-50%);
  width: clamp(220px, 36vw, 480px);
  height: 1px;
  background: rgba(255, 255, 255, 0.16);
}
.scrub-fill {
  height: 100%; width: 0%;
  background: linear-gradient(to right, var(--accent), var(--text-main));
  box-shadow: 0 0 12px var(--accent-glow);
  transition: width 0.08s linear;
}

/* ─── Cards (shared) ─── */

.overlay-card {
  position: absolute;
  /* Default sized for English copy. For Korean/CJK projects, bump the floor
     and ceiling by ~30px so 16–22 character titles don't wrap mid-word
     even before word-break: keep-all takes effect. */
  width: clamp(310px, 28vw, 420px);
  padding: 28px 30px 26px;
  /* IMPORTANT: card opacity must clear ~0.80 against most video frames.
     0.68 (a common "tasteful" choice) leaves text readable only when the
     scene happens to be dark behind it. As soon as the underlying frame
     gets brighter (e.g. milk pour, snow, daylight) the text loses
     contrast. 0.82+ keeps it legible across any frame. */
  background: var(--card-dark);          /* rgba(*, 0.82) */
  border: 1px solid var(--card-border);
  border-radius: 4px;
  backdrop-filter: blur(14px) saturate(140%);
  -webkit-backdrop-filter: blur(14px) saturate(140%);
  box-shadow:
    0 24px 60px rgba(0, 0, 0, 0.45),
    inset 0 1px 0 rgba(255, 248, 241, 0.06);
  opacity: 0;
  visibility: hidden;
  will-change: opacity, transform, filter;
  overflow: hidden;
}

/* ─── Free-floating text (no card bg) ───
   Headlines, completion blocks, and other prose that sits directly on the
   canvas WITHOUT a card background MUST have:
   1. A soft radial scrim ::before (darkens just the area under the text,
      fades into the scene at the edges so it doesn't read as a card).
   2. A text-shadow (cheap insurance against frame-to-frame contrast jumps).
   Without these, the text disappears whenever the video frame behind it
   gets bright. */
.title-headline,
.completion-block {
  position: relative;  /* establishes positioning context for ::before */
}
.title-headline::before,
.completion-block::before {
  content: "";
  position: absolute;
  inset: -64px -100px -52px -100px;     /* bleed past text edges */
  background: radial-gradient(ellipse at 50% 50%,
    rgba(20, 12, 8, 0.78) 0%,
    rgba(20, 12, 8, 0.42) 50%,
    transparent 80%);
  z-index: -1;
  pointer-events: none;
  filter: blur(8px);
}
.headline-text,
.completion-text {
  text-shadow: 0 2px 14px rgba(0, 0, 0, 0.6), 0 0 32px rgba(0, 0, 0, 0.4);
}
.headline-sub,
.completion-sub {
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.6);
}

.card-label {
  font-size: 11px; letter-spacing: 0.18em;
  text-transform: uppercase; font-weight: 600;
  color: var(--accent);
}
.card-title {
  font-family: var(--font-kr);
  font-size: clamp(20px, 1.6vw, 26px);
  font-weight: 600; line-height: 1.3;
  letter-spacing: -0.02em;
  color: var(--text-main);
  margin-bottom: 12px;
  text-wrap: balance;
}
.card-body {
  font-family: var(--font-kr);
  font-size: clamp(14px, 1.05vw, 16px);
  line-height: 1.65;
  color: var(--text-secondary);
}

/* ─── Mobile ─── */

@media (max-width: 768px) {
  :root { --scroll-distance: var(--scroll-distance-mobile); }

  /* Cards become bottom-anchored full-width single column */
  .overlay-card {
    width: calc(100% - 40px);
    left: 20px !important;
    right: auto;
    bottom: 64px;
    top: auto;
    transform: none;
    padding: 22px;
    max-height: 36vh;
    background: var(--card-dark-mob);
    backdrop-filter: blur(16px) saturate(140%);
  }
}

/* ─── Reduced motion ─── */

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## Phase 4 — Engine Core (js/engine.js)

The engine has **four** responsibilities. No more, no less.

1. Preload frames in two phases (priority + rest), update loader.
2. On scroll, compute `sectionProgress` → draw the right canvas frame.
3. Compute `videoTime = sectionProgress × videoDuration`, write it to the time readout and scrub bar.
4. Walk the overlay schedule and apply each item's per-tick visibility/transform via inline styles.

No GSAP, no Lenis. Vanilla rAF + scroll listener. ~250 lines.

```js
(function () {
  "use strict";

  const CONFIG = {
    framePathFn: (i) => `assets/frames/<scene-id>/frame_${String(i).padStart(4, "0")}.webp`,
    frameCount:    /* duration * fps, e.g. 450 */,
    videoDuration: /* seconds, e.g. 15.0 */,
    fps:           /* e.g. 30 */,
    priorityCount: 12,
  };

  const $  = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];

  const canvas      = $("#frame-canvas");
  const ctx         = canvas.getContext("2d", { alpha: false });
  const section     = $(".video-frame-scene");
  const loader      = $("#loader");
  const loaderBar   = $("#loader-bar");
  const loaderPct   = $("#loader-percent");
  const scrubFill   = $("#scrub-fill");
  const timeCurrent = $("#time-current");
  const phaseText   = $("#phase-text");
  const phaseLabel  = $("#phase-label");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile      = window.matchMedia("(max-width: 768px)").matches;

  /* ─── Frame preload ─── */
  const frames = new Array(CONFIG.frameCount);
  let currentFrame = -1;
  let bgColor = /* fallback bg color */;

  function loadImage(i) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload  = () => { frames[i] = img; resolve(); };
      img.onerror = () => resolve();
      img.src = CONFIG.framePathFn(i);
    });
  }

  async function preloadFrames() {
    let loaded = 0;
    const total = CONFIG.frameCount;
    const onOne = () => {
      loaded++;
      const pct = Math.round((loaded / total) * 100);
      loaderBar.style.width = pct + "%";
      loaderPct.textContent = pct + "%";
    };

    const priority = [];
    for (let i = 0; i < CONFIG.priorityCount; i++) priority.push(loadImage(i).then(onOne));
    await Promise.all(priority);

    resizeCanvas();
    if (frames[0]) bgColor = sampleBgColor(frames[0]);
    drawFrame(0);

    const rest = [];
    for (let i = CONFIG.priorityCount; i < total; i++) rest.push(loadImage(i).then(onOne));
    await Promise.all(rest);

    loader.style.opacity = "0";
    setTimeout(() => (loader.style.display = "none"), 700);

    bootEngine();
  }

  /* ─── Canvas (cover fit, full bleed) ─── */
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width  = window.innerWidth  * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width  = window.innerWidth  + "px";
    canvas.style.height = window.innerHeight + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawFrame(i) {
    const img = frames[i];
    if (!img) return;
    const cw = window.innerWidth, ch = window.innerHeight;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    // Cover (no padding) — full bleed
    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale, dh = ih * scale;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
  }

  function sampleBgColor(img) {
    /* sample 4 corners, average — see cinematic-scroll-engine for full impl */
  }

  /* ─── Scroll → section progress ───
     The sticky stage occupies one viewport. The scroll-spacer determines
     total scroll distance. Progress = (scrolledPast / spacerHeight). */
  function getSectionProgress() {
    const sectionTop  = section.offsetTop;
    const totalScroll = section.offsetHeight - window.innerHeight;
    const scrolled    = Math.max(0, window.scrollY - sectionTop);
    if (totalScroll <= 0) return 0;
    return Math.max(0, Math.min(1, scrolled / totalScroll));
  }

  /* ─── Phase label cue list ─── */
  // text changes when videoTime crosses each `until` boundary
  const PHASES = [
    { until: 1.5,    text: "SCENE LABEL",   emphasis: false },
    { until: 3.0,    text: "PHASE A",        emphasis: true  },
    /* ... */
    { until: Infinity, text: "COMPLETION",   emphasis: true  },
  ];

  /* ─── Overlay schedule ───
     Each item: { id, in, out, apply, fadeIn?, fadeOut? }
       in/out      — videoTime window (seconds)
       fadeIn/Out  — seconds of cross-fade at each end (default 0.5)
       apply       — key into APPLY map; the function writes inline style */
  const SCHEDULE_DESKTOP = [
    { id: "card-1", in: 3.0, out: 7.0, apply: "card-left",   fadeIn: 0.7, fadeOut: 0.6 },
    { id: "card-2", in: 5.0, out: 9.0, apply: "card-right",  fadeIn: 0.6, fadeOut: 0.5 },
    /* ... */
    { id: "cta",    in: 13.0, out: 15.0, apply: "cta-rise",  fadeIn: 0.9, fadeOut: 0.0 },
  ];

  const SCHEDULE_MOBILE = [/* one card at a time, narrower windows */];

  const SCHEDULE = isMobile ? SCHEDULE_MOBILE : SCHEDULE_DESKTOP;

  /* ─── Per-overlay style appliers ───
     IMPORTANT: each apply fn must include the element's BASE positioning
     transform inside the transform string (e.g. translateY(-50%) for a
     vertically-centered card). Otherwise the entrance animation overwrites
     the base position and the card jumps. */
  const APPLY = {
    "card-left": (el, p) => {
      el.style.opacity   = p;
      el.style.transform = `translateY(calc(-50% + ${(1 - p) * 24}px)) scale(${0.96 + 0.04 * p})`;
      el.style.filter    = `blur(${(1 - p) * 8}px)`;
    },
    "card-right": (el, p) => {
      el.style.opacity   = p;
      el.style.transform = `translateY(calc(-50% + ${(1 - p) * 32}px)) rotate(${(1 - p) * 3}deg) scale(${0.95 + 0.05 * p})`;
    },
    "card-center-bottom": (el, p) => {
      el.style.opacity   = p;
      el.style.transform = `translateX(-50%) scale(${0.94 + 0.06 * p})`;
      el.style.filter    = `blur(${(1 - p) * 10}px)`;
    },
    "cta-rise": (el, p) => {
      el.style.opacity   = p;
      el.style.transform = `translateX(-50%) scale(${0.94 + 0.06 * p})`;
      el.style.backdropFilter         = `blur(${p * 18}px)`;
      el.style.webkitBackdropFilter   = `blur(${p * 18}px)`;
    },
    "fade": (el, p) => { el.style.opacity = p; },
  };

  /* ─── Visibility resolver ─── */
  const ease  = (t) => 1 - Math.pow(1 - t, 3);  // power3.out
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function overlayProgress(t, item) {
    const inT = item.in, outT = item.out;
    if (t < inT || t > outT) return null;
    const fIn  = item.fadeIn  ?? 0.5;
    const fOut = item.fadeOut ?? 0.5;
    const enterEnd  = inT + fIn;
    const exitStart = outT - fOut;
    if (t < enterEnd) return { phase: "enter", p: ease(clamp((t - inT) / fIn, 0, 1)) };
    if (t > exitStart && fOut > 0) return { phase: "exit", p: 1 - ease(clamp((t - exitStart) / fOut, 0, 1)) };
    return { phase: "hold", p: 1 };
  }

  /* Pre-resolve element refs and hide everything */
  const items = SCHEDULE.map((s) => {
    const el = document.getElementById(s.id);
    if (el) { el.style.opacity = "0"; el.style.visibility = "hidden"; }
    return { ...s, el, applyFn: APPLY[s.apply] };
  });

  let lastPhaseText = "";
  function updatePhaseLabel(t) {
    let phase = PHASES[PHASES.length - 1];
    for (const p of PHASES) { if (t < p.until) { phase = p; break; } }
    if (phase.text !== lastPhaseText) {
      lastPhaseText = phase.text;
      phaseText.textContent = phase.text;
    }
    phaseLabel.classList.toggle("is-emphasis", phase.emphasis);
  }

  function updateOverlays(t) {
    for (const item of items) {
      const el = item.el;
      if (!el || !item.applyFn) continue;
      const status = overlayProgress(t, item);
      if (!status) {
        if (el.style.visibility !== "hidden") {
          el.style.visibility = "hidden";
          el.style.opacity = "0";
        }
        if (el.classList.contains("is-active")) el.classList.remove("is-active");
        continue;
      }
      if (el.style.visibility !== "visible") el.style.visibility = "visible";
      // is-active triggers single-shot CSS animations (sweep, steam, etc.)
      if ((status.phase === "enter" || status.phase === "hold") && !el.classList.contains("is-active")) {
        el.classList.add("is-active");
      }
      item.applyFn(el, status.p);
    }
  }

  /* ─── Single rAF tick, scroll-driven ─── */
  let lastFrameIdx = -1;
  let lastBgSampleAt = -1;
  let scheduled = false;

  function tick() {
    const sp = getSectionProgress();
    const t  = sp * CONFIG.videoDuration;

    const idx = Math.min(CONFIG.frameCount - 1, Math.round(sp * (CONFIG.frameCount - 1)));
    if (idx !== lastFrameIdx) {
      lastFrameIdx = idx;
      currentFrame = idx;
      drawFrame(idx);
      if (Math.abs(idx - lastBgSampleAt) >= 30 && frames[idx]) {
        bgColor = sampleBgColor(frames[idx]);
        lastBgSampleAt = idx;
      }
    }

    scrubFill.style.width = (sp * 100) + "%";
    timeCurrent.textContent = t.toFixed(1).padStart(4, "0");

    updatePhaseLabel(t);
    updateOverlays(t);
  }

  function scheduleTick() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; tick(); });
  }

  function bootEngine() {
    if (reducedMotion) {
      // Show every overlay statically
      items.forEach((it) => {
        if (!it.el || !it.applyFn) return;
        it.el.style.visibility = "visible";
        it.applyFn(it.el, 1);
      });
    }

    window.addEventListener("scroll", scheduleTick, { passive: true });
    window.addEventListener("resize", () => {
      resizeCanvas();
      if (currentFrame >= 0) drawFrame(currentFrame);
      scheduleTick();
    });

    tick();
    requestAnimationFrame(tick);
  }

  preloadFrames();
})();
```

---

## Configuration Reference

| Variable | Location | Default | Purpose |
|----------|----------|---------|---------|
| `CONFIG.frameCount` | JS | brief-defined | `duration × fps`. Hard-coded — no auto-detection needed since the user provides it |
| `CONFIG.videoDuration` | JS | brief-defined | Seconds. The whole timeline is in seconds |
| `CONFIG.fps` | JS | brief-defined | Used only for documentation/sanity-check; engine doesn't care |
| `CONFIG.priorityCount` | JS | `12` | Frames preloaded before loader fades. Higher = longer loader, faster first interaction |
| `--scroll-distance` | CSS | `9600px` | Desktop spacer height. Longer = slower scrub, more dwell on each overlay |
| `--scroll-distance-mobile` | CSS | `7200px` | Mobile spacer height (typically 75% of desktop) |
| `fadeIn` per item | JS schedule | `0.5` | Cross-fade in seconds. Use 0.7–0.9 for cards, 0.4–0.6 for micro labels |
| `fadeOut` per item | JS schedule | `0.5` | Cross-fade out. Set to `0.0` for elements that should stay visible to the end (CTA, ending micro) |

---

## Overlay Apply Reference

The engine ships with these apply patterns. Add new ones inline as needed.

| Apply key | Initial state | Final state | Notes |
|-----------|--------------|-------------|-------|
| `fade` | opacity:0 | opacity:1 | Simplest case; use for micro labels, indicators |
| `card-left` | y:+24, scale:0.96, blur:8 | y:0, scale:1, blur:0 | Vertically centered card on the left |
| `card-right` | y:+32, rotate:3°, scale:0.95 | y:0, rotate:0, scale:1 | Right card with slight tilt |
| `card-center-bottom` | scale:0.94, blur:10 | scale:1, blur:0 | Centered lower card |
| `cta-rise` | scale:0.94, backdrop-blur:0 | scale:1, backdrop-blur:18 | CTA with backdrop-filter ramp |
| `headline` | y:32, blur:10 | y:0, blur:0 | Free-positioned headline block |

**Custom apply rule:** if an element's CSS uses a non-zero positioning transform (e.g. `translateY(-50%)` for vertical centering, `translateX(-50%)` for horizontal centering), the apply fn MUST embed that transform in its computed string. Otherwise the inline `transform` overrides the base position and the card jumps to (0,0) on entrance.

---

## Premium Checklist (Non-Negotiable)

0. **Every overlay must communicate something** — every label, line, dot, and widget on the canvas needs to either (a) name itself ("DROP", "FIRST POUR"), (b) track a real element in the video (the actual drip stream, the actual product), or (c) be persistent UI (timecode, scrub bar, brand mark). Decorative widgets without one of these reads as broken UI ("is this a drag handle?"). When in doubt, cut it.
1. **Single section only** — no `<header>`, `<nav>`, `<footer>`, or other `<section>` outside the scene. If the user asks for them, push back: those become overlays inside `.scene-overlay`
2. **Sticky positioning, not fixed** — the stage uses `position: sticky; top: 0` so the page can have natural scroll behavior; never use `position: fixed` for the stage
3. **`100svh` not `100vh`** on the stage — mobile address bars eat into `vh` and cause the stage to jump on first scroll
4. **Cover fit, no padding** — `Math.max(cw/iw, ch/ih)` on canvas draw. Frames fill the viewport edge-to-edge
5. **Time-scheduled, not scroll-position-scheduled** — overlay schedule is in seconds. Compute `videoTime = sectionProgress × duration` once, then drive everything from time
6. **Inline transform respects base position** — every apply fn includes the element's CSS positioning transform (`translateX(-50%)` etc.) in its inline string
7. **`is-active` class for single-shot CSS animations** — use it to trigger CSS keyframe animations (sweep, steam, sparkle) once per entry. Reset on exit
8. **Phase label is sticky** — bottom-left phase text changes by time but is always visible (the persistent corner UI is non-negotiable, like a film timecode)
9. **Scrub bar is overlay, not chrome** — the visible progress indicator lives inside `.scene-overlay`, not as a fixed top/bottom bar with its own z-index outside the stage
10. **Mobile = one card at a time** — desktop schedule may have 2–3 cards visible simultaneously; mobile schedule must serialize them with no overlap
10a. **Quadrant-aware scheduling on desktop** — when two overlays share the same screen quadrant (top-right, bottom-center, etc.), their windows must NOT cross-fade in the same area. Either align timestamps (`A.out == B.in`, fadeOut/fadeIn ≤0.3s) or split them vertically. Audit: for every pair `(A, B)` where the cross window `[B.in, A.out]` is non-empty, check that their CSS positions don't put them in the same screen region
11. **Cards bottom-anchored on mobile** — full-width minus 20px side padding, bottom: 60–64px (above the scrub rail)
12. **CTA never covers the focal point** — for product/scene reveals, the CTA goes lower-center with `max-height: 34vh` on mobile so the final frame's hero subject stays visible
13. **`backdrop-filter` for glass cards** — never solid bg; always `rgba(*, 0.68)` + `backdrop-filter: blur(14px) saturate(140%)` to feel like part of the scene
14. **Frame count hard-coded** — the user gave you `duration × fps`; bake it into CONFIG. Don't binary-search like the multi-section engine does
15. **Two-phase preload** — first ~12 frames before loader hides, rest in background. The first frame must be ready before the loader fades

---

## Anti-Patterns

| Anti-pattern | Why it's bad | Fix |
|-------------|-------------|-----|
| Adding a separate `<header>` or `<nav>` outside the scene | Breaks the "scene IS the page" model. Creates a chrome bar that competes with the scene | Move nav into `.scene-overlay` as `.overlay-micro` corner UI |
| Adding a separate `<footer>` outside the scene | Same — drops the user out of the scene at the end | The CTA card with optional ending micro line IS the footer; put them inside `.scene-overlay` near the end of the timeline |
| Multiple `<section>` siblings | Splits scroll into chapters; this is the cinematic-scroll-engine model, not this one | Use cinematic-scroll-engine instead, or collapse into one scene |
| `position: fixed` for the stage | Loses natural scroll context, breaks `scroll-spacer` math | Use `position: sticky; top: 0` |
| Using `100vh` instead of `100svh` on mobile | iOS/Android address bars cause the stage to resize on first scroll, frames jump | `height: 100vh; height: 100svh;` (cascading override) |
| Scroll-position-scheduled overlays (e.g. "show card at 22% scroll") | Forces designers to think in scroll percentages instead of scene time. Makes timeline edits painful | Always schedule in seconds. Compute `videoTime` once per tick from `sectionProgress` |
| Apply fn that overwrites base positioning transform | A vertically-centered card with `translateY(-50%)` jumps to (0,0) when the apply fn writes `transform: translateY(...)` | Embed the base transform in every apply: `translateY(calc(-50% + ${dy}px))` |
| Using GSAP just for the entrance fades | Overkill — the engine drives every overlay with one rAF tick already; adding GSAP doubles the animation surface and creates timing conflicts | Vanilla `requestAnimationFrame` + inline style writes are enough |
| Schedule with overlapping cards on mobile | Mobile screen is too narrow; two cards visible at once forces tiny text | Mobile schedule MUST serialize cards (one in, one out before next) |
| Solid card backgrounds | Looks like a normal webpage on top of an image, not part of the scene | `backdrop-filter: blur(14px) saturate(140%)` with `rgba` background |
| Card opacity below ~0.80 (e.g. `rgba(*, 0.68)`) | Text reads fine while the underlying frame is dark, then becomes invisible the moment the scene brightens (milk pour, snow, daylight). The exact transparency that looks "tasteful" on the start frame fails on the end frame. | Use ~0.82 for desktop cards, ~0.88 for mobile. The blur + saturate filter keeps it feeling diaphanous even at high opacity. |
| Free-floating text (headline, completion message) painted directly on the canvas with no scrim | The text disappears whenever the frame behind it gets bright. Reads fine in early frames, illegible in late frames. | Add a `::before` radial scrim that bleeds past the text edges (negative inset, `filter: blur(8px)`) AND a `text-shadow`. The scrim fades into the scene so it doesn't look like a card; the shadow is cheap insurance for any leftover bright pixels. |
| Decorative micro-widget on the canvas with no clear purpose (e.g. a vertical "drip indicator" line, a floating dot, an animated pulse) | If the widget doesn't either *track* a real element in the video (the actual coffee drip, the actual pour stream) OR have a label that says what it does, users read it as broken UI: "is this a drag handle? a loading indicator? am I supposed to click it?" The visual cost is permanent confusion for zero communication. | Either remove it, or pair it with a tiny inline label (e.g. `EXTRACTION` next to the line) so the user understands what it represents. Default to remove — overlay budget is precious; spend it on cards/labels that carry meaning. |
| Light-tinted card variants (e.g. `rgba(cream, 0.18)`) used "for visual variety" | The whole point of the bright card is contrast against a dark video, but the moment the underlying frame brightens (steam, milk pour, daylight) the card becomes nearly transparent and its text vanishes. Looks tasteful in screenshots, fails in motion. | Keep all overlay cards on the same dark-glass spec (`rgba(dark, 0.82–0.88)` + backdrop-blur). Differentiate cards by accent details — colored top line, glow, border weight, position — not by inverting the whole surface. |
| Two overlay elements scheduled on the same screen quadrant during their fade-cross window | The `out → in` handoff between Card A and Card B looks clean *only if* their fade windows don't visually collide. If both occupy the right edge from 7.0–7.5s while one fades out and the other fades in, the user sees a brief moment with two stacked cards in the same area. | Either (a) align timestamps so `A.out == B.in` exactly and shrink fades to ≤0.3s, OR (b) separate them vertically (e.g. A at top:5%, B at top:36%) so even during the cross they don't overlap. Inspect the schedule for any pair where `(A.out - A.fadeOut) < B.in` AND they share the same quadrant. |
| Korean / CJK copy without `word-break: keep-all` | Default browser line-breaking treats CJK characters as individual breakable units. A title like "첫 한 방울이 전체 경험을 시작합니다." wraps to "첫 한 방울이 전체 경" + "험을 시작합니다." — splitting "경험" mid-word. Looks broken. | Apply `word-break: keep-all; overflow-wrap: break-word;` at the `body` level. `keep-all` only allows breaks at spaces (so words stay intact); `break-word` lets unusual long English/URL tokens still wrap so they don't overflow the card. Pair with adequate card width — `clamp(310px, 28vw, 420px)` for CJK projects. |
| Self-referential / "meta" copy in user-facing overlays (e.g. "Scene 31 · 15s · 450 frames · No hero · No footer") | Reads as developer notes leaked into the production page. Even if the meta is true, it tells the user nothing they need — and breaks the illusion that the scene is a finished brand experience. | Move the meta to comments in the source. CTA meta block is for things the visitor actually wants: address, hours, capacity, reservation rules. Not the scene's frame count. |
| Loader removed before first frame is decoded | First user paint shows a blank canvas | `await Promise.all(priority)` then `drawFrame(0)` then hide loader |
| Forgetting `pointer-events: none` on `.scene-overlay` | Overlay container blocks scroll events; user can't scroll over cards | `pointer-events: none` on the overlay, `pointer-events: auto` on direct children |
| `text-wrap: balance` missing from headlines/cards | Korean and English mixed copy gets ugly orphans | Always set on `.card-title`, `.headline-text`, `.completion-text` |

---

## Recipes — Preset Configurations

### Coffee / Beverage Ritual (15s, 450f@30)

```
Palette:    espresso brown / warm crema / milk cream / soft beige
Phases:     LATTE RITUAL → FIRST DROP → CONTINUOUS POUR → CREMA → MILK → TEXTURE → ART → COMPLETION
Schedule:   drip 1.5–5.5  |  card-drop 3–11  |  headline 5–7.5  |
            card-blend 7–11  |  card-texture 9–13.5  |
            recipe-notes + completion 11–13.5  |  CTA 13–15  |  ending 14.2–15
```

### Product Unfold (10s, 300f@30)

```
Palette:    studio dark / product accent
Phases:     HOLD → REVEAL → DETAIL → COMPLETE
Schedule:   spec-card 1–5  |  detail-card 4–8  |  CTA 8–10  |  legal micro 9–10
```

### Transformation / Process (20s, 600f@30)

```
Palette:    cool start → warm end (cross-fade in CSS via theme variable)
Phases:     BEFORE → CHANGE → AFTER
Schedule:   stat-card-A 2–7  |  process-card 6–14  |  result-card 13–18  |  CTA 17–20
```

---

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Stage doesn't stay pinned, scrolls away with the page | `.sticky-stage` is missing `position: sticky` or its parent has `overflow: hidden` | Confirm sticky is on the stage and the section + ancestors don't clip overflow |
| Overlays don't appear at all | Hidden by initial inline style; `updateOverlays` not running because `bootEngine()` wasn't called | Confirm `preloadFrames` finishes — if 0 frames found, loader stays at 0 and engine never boots |
| Cards jump to top-left when entering | Apply fn overwrites base CSS positioning transform | Embed base transform in apply: `translateY(calc(-50% + ${dy}px))` |
| Mobile: stage height jumps on first scroll | Used `100vh`, address bar collapse changes viewport height | Use `height: 100vh; height: 100svh;` cascading override |
| Loader stuck at 0% | Frame URLs wrong — 404 every time | Check `framePathFn` matches actual file names; verify 0-based vs 1-based |
| Frames painted but stretched / black bars | Used contain instead of cover; or DPR scaling missing | `Math.max(cw/iw, ch/ih)`; setTransform with dpr |
| Time readout flickers | Calling `phaseText.textContent = ...` every tick even when unchanged | Cache `lastPhaseText` and only write on change |
| Cards visible but blocking scroll | `.scene-overlay` missing `pointer-events: none`, or children re-enabled it on something that shouldn't (e.g. the whole overlay) | Re-enable pointer-events only on interactive elements (CTA button), not on entire cards |
| Schedule edits don't take effect | Schedule is the const `SCHEDULE_DESKTOP` array but the device is mobile | Edit both `SCHEDULE_DESKTOP` and `SCHEDULE_MOBILE`, or write a helper that derives mobile from desktop |
| User asks "what is this thing for?" about a small visual element | Decorative widget (vertical line, dot, pulse) that doesn't represent anything in the video and has no label | Either remove it, or pair with a tiny inline label so its purpose is obvious. Anonymous decoration on a video reads as broken UI |
| Card 3 (or any "differently styled" card) text becomes invisible mid-scene | Used a light-tinted card variant (e.g. `rgba(cream, 0.18)`) for visual variety. The transparency that read as "elegant glass" against a dark frame disappears against a bright frame | Make all cards the same dark-glass spec; differentiate via accent line/glow/border, not by inverting the surface |
| Two cards stacked in the same screen area for ~half a second during transition | Schedule has `A.out > B.in` (cross-fade window) AND both cards are positioned in the same quadrant (e.g. both right-aligned) | Either pull the timestamps to `A.out == B.in` with fadeOut/fadeIn ≤0.3s, OR move one card vertically so they don't overlap during the cross |
| Korean text wraps mid-word inside cards ("첫 한 방울이 전체 경" / "험을 시작합니다") | `word-break: keep-all` not set; default break treats CJK chars as individually breakable | Add `word-break: keep-all; overflow-wrap: break-word;` to `body`. Bump card width if titles are long (~16+ Korean chars): `clamp(310px, 28vw, 420px)` |
| CTA bottom shows developer-style meta ("Scene 31 · 15s · 450 frames") | Authoring shortcut left in production copy | Replace with visitor-relevant meta (address, hours, reservation policy) or remove the line entirely |
| First section paint shows the wrong frame | `getSectionProgress` returns 1 instead of 0 because `section.offsetTop` is computed before layout | Defer the first `tick()` with `requestAnimationFrame(tick)` after `bootEngine()` (already done in the template) |

---

## Phase 5 — Testing & Validation

Local serve and walk the timeline in seconds:

1. `python3 -m http.server 8000` (or `npx serve .`)
2. Open the page, watch the loader complete (should reach 100% in 1–2s on localhost)
3. Slowly scroll from top to bottom and verify against the brief:
   - [ ] Phase label updates at each `until` boundary
   - [ ] Each overlay enters at its `in` time and exits at its `out` time
   - [ ] Cards never jump position on enter (transform respects base)
   - [ ] Time readout matches the visible scene state
   - [ ] Scrub fill goes 0→100% across the full scroll
4. Resize to mobile (< 768px) and verify the mobile schedule kicks in (one card at a time)
5. Throttle network to "Slow 3G" and confirm loader stays visible until enough frames are preloaded
6. Test `prefers-reduced-motion: reduce` — every overlay should appear statically at full opacity

### Lighthouse targets

Mobile, Slow 4G:

| Metric | Target |
|--------|--------|
| LCP | < 2.5s (priority preload + small first frames) |
| CLS | < 0.1 (canvas fixed, overlays absolutely positioned) |
| INP | < 200ms (single rAF, batched DOM writes) |
| Accessibility | = 100 |
| Performance | ≥ 85 mobile, ≥ 95 desktop |

---

## Network Optimization (Optional)

Same patterns as `cinematic-scroll-engine`:
- Service Worker for frame caching (revisits)
- HTTP `Cache-Control: public, max-age=31536000, immutable` on frames
- CDN delivery (Cloudflare R2, Vercel Edge, S3+CloudFront)
- AVIF for ~30–50% smaller payload than WebP

See the `cinematic-scroll-engine` skill's "Network Optimization" section for full snippets.
