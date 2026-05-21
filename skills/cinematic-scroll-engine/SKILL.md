---
name: cinematic-scroll-engine
description: Transform a video file into an immersive scroll-driven cinematic website. Canvas frame sequencing + GSAP + Lenis with multi-layer parallax, dynamic color extraction, enter/exit choreography, accessibility, and adaptive performance. Pairs with the `frontend-design` skill — when the user wants a scroll-driven video site, invoke both skills together: `frontend-design` decides the visual language (type, color, layout), this skill builds the runtime.
---

# Cinematic Scroll Engine

Transform a single video file into a **scroll-driven cinematic web experience** — not a simple frame player, but a production-grade immersive site with depth layers, dynamic theming, choreographed section transitions, accessibility, and self-tuning performance.

> Core philosophy: **scroll is the timeline.**

> **Companion skill:** This skill is the runtime half of a pair. The design half is **`frontend-design`** — it picks the typography, color zones, layout alternation, and motion intent that this engine then renders. **Always invoke `frontend-design` together with this skill** when building a scroll-driven video site; otherwise the engine works but the visuals trend toward generic. See `frontend-design` → "Scroll-Driven Website Design Addendum".

---

## Quick Start

1. User provides a video file path (MP4, MOV, WebM, etc.)
2. Ensure ffmpeg is installed (Phase 0)
3. Extract frames as WebP (150–300 frames)
4. Generate three files: `index.html` + `css/style.css` + `js/engine.js`
5. Load Lenis, GSAP, ScrollTrigger from CDN
6. Serve locally and test: `npx serve .`

**Output structure:**
```
project/
├── index.html
├── css/
│   └── style.css
├── js/
│   └── engine.js
└── frames/
    └── frame_0001.webp … frame_NNNN.webp
```

---

## Input

The user provides:
- **Required:** video file path
- **Optional:** brand name, text/copy for sections, color scheme, design direction

If optional inputs are missing, ask briefly or apply creative defaults that match the video's mood.

---

## Phase 0 — Environment Setup

### Install ffmpeg & ffprobe

Check if already available:

```bash
which ffmpeg && ffmpeg -version | head -1 || echo "NOT_INSTALLED"
which ffprobe && ffprobe -version | head -1 || echo "NOT_INSTALLED"
```

If not installed, install for the detected OS:

```bash
# Ubuntu / Debian / WSL
sudo apt update && sudo apt install -y ffmpeg

# macOS (Homebrew)
brew install ffmpeg

# Windows (winget)
winget install --id Gyan.FFmpeg -e

# Windows (choco)
choco install ffmpeg -y
```

Verify after install:
```bash
ffmpeg -version | head -1 && ffprobe -version | head -1
```

---

## Phase 1 — Video Analysis & Frame Extraction

### 1-1. Probe Video Metadata

```bash
ffprobe -v error -select_streams v:0 \
  -show_entries stream=width,height,duration,r_frame_rate,nb_frames \
  -of csv=p=0 "<VIDEO_PATH>"
```

Determine extraction strategy from the results:

| Duration | Extract FPS | Target Frames | Rationale |
|----------|------------|---------------|-----------|
| < 10s | original fps (cap 30) | ~150–300 | Short clips — every frame matters |
| 10–30s | 10–15 fps | ~200–300 | Balance between smoothness and payload |
| 30s+ | 5–10 fps | ~250–350 | Too many = memory blow-up, too few = stutter |

Output resolution: maintain aspect ratio, cap width at 1920px.

### 1-2. Extract Frames

**Format choice (2025+ baseline):** AVIF is the default — ~30–50% smaller than WebP at the same perceptual quality, and now supported by every evergreen browser. WebP remains as fallback for legacy targets. Pick one based on the project's browser matrix:

```bash
mkdir -p frames

# Default — AVIF (recommended). Smaller payload, faster load.
ffmpeg -i "<VIDEO_PATH>" \
  -vf "fps=<CALCULATED_FPS>,scale=<WIDTH>:-1" \
  -c:v libaom-av1 -still-picture 1 -crf 30 -cpu-used 6 \
  "frames/frame_%04d.avif"

# Fallback — WebP (use if AVIF encoder is unavailable or legacy support is required)
ffmpeg -i "<VIDEO_PATH>" \
  -vf "fps=<CALCULATED_FPS>,scale=<WIDTH>:-1" \
  -c:v libwebp -quality 82 \
  "frames/frame_%04d.webp"

ls frames/ | wc -l
```

<!-- AVIF 인코딩이 WebP보다 느리지만 한 번만 돌리면 되고, 사용자 다운로드 시간이 절반으로 준다. 특히 모바일에서 체감 차이 큼 -->

If AVIF encoder is missing, `ffmpeg -encoders | grep -i av1` will show nothing — fall back to WebP and continue. Update `CONFIG.frameExt` in the engine accordingly (`.avif` or `.webp`).

### 1-3. Pre-extract Dominant Colors (optional)

<!-- 여기서 뽑은 색을 CSS 변수로 넣으면 영상이랑 사이트 톤이 자동으로 맞는다 -->

Extract a representative palette from the video midpoint — useful for auto-generating theme variables:

```bash
ffmpeg -i "<VIDEO_PATH>" -vf "select=eq(n\,100),palettegen=max_colors=5" \
  -frames:v 1 palette_preview.png
```

---

## Phase 2 — Markup (index.html)

<!-- data 속성만 보면 뭐가 어떻게 움직일지 바로 알 수 있어야 한다 -->

### 2-1. Full Structure

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title><!-- Project Title --></title>

  <!-- Fonts: display + body pair. Google Fonts or local. -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=<!-- DISPLAY_FONT -->&family=<!-- BODY_FONT -->&display=swap" rel="stylesheet">

  <link rel="stylesheet" href="css/style.css">

  <!--
    Priority frame preload — kicks off frame fetching during HTML parse,
    ~200–500ms earlier than waiting for engine.js to discover them.
    Match these to CONFIG.priorityCount in engine.js (default: first 10 frames).
    Use fetchpriority="high" so the browser prioritizes these over deferred assets.
    IMPORTANT: emit one tag per priority frame; do NOT preload all frames here —
    that would saturate the connection and delay the loader UI from rendering.
  -->
  <link rel="preload" as="image" href="frames/frame_0001.webp" fetchpriority="high">
  <link rel="preload" as="image" href="frames/frame_0002.webp" fetchpriority="high">
  <link rel="preload" as="image" href="frames/frame_0003.webp" fetchpriority="high">
  <link rel="preload" as="image" href="frames/frame_0004.webp" fetchpriority="high">
  <link rel="preload" as="image" href="frames/frame_0005.webp" fetchpriority="high">
  <link rel="preload" as="image" href="frames/frame_0006.webp" fetchpriority="high">
  <link rel="preload" as="image" href="frames/frame_0007.webp" fetchpriority="high">
  <link rel="preload" as="image" href="frames/frame_0008.webp" fetchpriority="high">
  <link rel="preload" as="image" href="frames/frame_0009.webp" fetchpriority="high">
  <link rel="preload" as="image" href="frames/frame_0010.webp" fetchpriority="high">
  <!-- Swap .webp → .avif if Phase 1 used AVIF. Tip: generate these tags via a small build step (e.g. node script reading frames/ count) instead of by hand. -->
</head>
<body>

  <!-- Accessibility: skip link for keyboard users -->
  <a href="#main-content" class="skip-link">Skip to content</a>

  <!-- 1. Loader: frame preload progress -->
  <div id="loader" role="status" aria-label="Loading content">
    <div class="loader-brand"><!-- Brand --></div>
    <div class="loader-track">
      <div id="loader-bar"></div>
    </div>
    <div id="loader-percent">0%</div>
  </div>

  <!-- 2. Fixed header -->
  <header class="site-header">
    <nav>
      <div class="nav-logo"><!-- Logo --></div>
      <div class="nav-links"><!-- Nav links --></div>
    </nav>
  </header>

  <!-- 3. Scroll progress indicator -->
  <div class="progress-track" aria-hidden="true">
    <div class="progress-fill" id="progress-fill"></div>
    <div class="progress-label" id="progress-label"></div>
  </div>

  <!-- 4. Hero: standalone 100vh, separated from canvas -->
  <section class="hero-standalone" id="hero" aria-label="Hero">
    <span class="section-label"><!-- Label --></span>
    <h1 class="hero-heading">
      <!-- 단어마다 span으로 쪼개야 하나씩 튀어나오는 연출이 된다 -->
      <span class="word">Your</span>
      <span class="word">Headline</span>
      <span class="word">Here</span>
    </h1>
    <p class="hero-tagline"><!-- Sub-copy --></p>
    <div class="scroll-cue" aria-hidden="true">
      <span>Scroll</span>
      <svg width="16" height="24" viewBox="0 0 16 24" fill="none">
        <path d="M8 4v16M2 14l6 6 6-6" stroke="currentColor" stroke-width="1.5"/>
      </svg>
    </div>
  </section>

  <!-- 5. Canvas: fixed layer where video frames are painted -->
  <div class="canvas-wrap" id="canvas-wrap">
    <canvas id="canvas"></canvas>
  </div>

  <!-- 6. Parallax depth layers (stacked above canvas) -->
  <!-- 속도가 다른 레이어 겹쳐놓으면 알아서 입체적으로 보인다 -->
  <div class="parallax-layer parallax-bg" data-speed="0.3" aria-hidden="true"></div>
  <div class="parallax-layer parallax-mid" data-speed="0.6" aria-hidden="true"></div>
  <div class="parallax-layer parallax-fg" data-speed="1.0" aria-hidden="true"></div>

  <!-- 7. Dark overlay (for stats / center-text sections) -->
  <div id="dark-overlay" aria-hidden="true"></div>

  <!-- 8. Marquee text -->
  <div class="marquee-wrap" data-scroll-speed="-25" aria-hidden="true">
    <div class="marquee-text"><!-- Repeated large text --></div>
  </div>

  <!-- 9. Custom cursor (desktop only, touch auto-hidden) -->
  <div class="custom-cursor" id="custom-cursor" aria-hidden="true">
    <div class="cursor-dot"></div>
    <div class="cursor-trail"></div>
  </div>

  <!-- 10. Scroll container: determines total scroll height -->
  <main id="scroll-container" id="main-content">

    <!--
      Data-attribute API:
      - data-enter / data-leave: scroll % range (0–100)
      - data-animation: entrance animation type
      - data-exit: exit animation type (optional, defaults to reverse entrance)
      - data-theme: color theme while this section is active (light / dark)
      - data-persist: "true" = stay visible once entered, never exit
    -->

    <!-- Content section example -->
    <section class="scroll-section section-content align-left"
             data-enter="22" data-leave="38"
             data-animation="slide-left"
             data-exit="fade-out"
             data-theme="light">
      <div class="section-inner">
        <span class="section-label">001 / Feature</span>
        <h2 class="section-heading">Feature Headline</h2>
        <p class="section-body">Description text here.</p>
      </div>
    </section>

    <!-- Stats section example -->
    <section class="scroll-section section-stats"
             data-enter="54" data-leave="72"
             data-animation="stagger-up"
             data-exit="blur-out"
             data-theme="dark">
      <div class="stats-grid">
        <div class="stat">
          <span class="stat-number" data-value="24" data-decimals="0">0</span>
          <span class="stat-suffix">hrs</span>
          <span class="stat-label">Cold retention</span>
        </div>
      </div>
    </section>

    <!-- CTA section: final, persists on screen -->
    <section class="scroll-section section-cta align-left"
             data-enter="85" data-leave="100"
             data-animation="elastic-scale"
             data-persist="true"
             data-theme="dark">
      <div class="section-inner">
        <span class="section-label">FINAL</span>
        <h2 class="section-heading">Call to Action</h2>
        <a href="#" class="cta-button">Get Started</a>
      </div>
    </section>

  </main>

  <!-- CDN: order matters — Lenis → GSAP → ScrollTrigger → engine -->
  <script src="https://cdn.jsdelivr.net/npm/lenis@1/dist/lenis.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/ScrollTrigger.min.js"></script>
  <script src="js/engine.js"></script>
</body>
</html>
```

### 2-2. Data-Attribute API Reference

| Attribute | On | Values | Purpose |
|-----------|------|--------|---------|
| `data-enter` | section | 0–100 | Scroll % where section enters |
| `data-leave` | section | 0–100 | Scroll % where section exits |
| `data-animation` | section | animation key | Entrance animation type |
| `data-exit` | section | exit key | Exit animation type (omit = reverse entrance) |
| `data-theme` | section | `light` / `dark` / custom | Color theme while section is active |
| `data-persist` | section | `true` | Once visible, never hide |
| `data-speed` | parallax layer | 0.0–1.5 | Scroll speed multiplier for depth |
| `data-scroll-speed` | marquee | negative/positive | Horizontal marquee speed & direction |
| `data-value` | counter | number | Count-up target |
| `data-decimals` | counter | 0–2 | Decimal places for counter |

---

## Phase 3 — Style System (css/style.css)

<!-- 변수 몇 개 바꾸면 전체 분위기가 확 달라진다 -->

```css
/* ═══════════════════════════════════════════
   Design tokens — change these to shift the entire mood
   ═══════════════════════════════════════════ */

:root {
  /* Color theme: default = light */
  --bg: #f5f3f0;
  --bg-inverse: #0a0a0a;
  --text-primary: #1a1a1a;
  --text-secondary: #555555;
  --text-inverse: #f0ede8;
  --accent: #e8572a;

  /* Typography */
  --font-display: 'Inter Tight', sans-serif;
  --font-body: 'Inter', sans-serif;

  /* Layout */
  --scroll-height: 900vh;        /* ~130vh per section for 6 sections */
  --scroll-height-mobile: 600vh;

  /* Canvas */
  --frame-scale: 0.86;           /* 0.82–0.90 sweet spot */
  --frame-speed: 2.0;            /* 1.8–2.2, how fast video completes vs total scroll */

  /* Transitions */
  --theme-transition: 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}

/* Dark theme override — applied via data-active-theme attribute */
[data-active-theme="dark"] {
  --bg: #0a0a0a;
  --text-primary: #f0ede8;
  --text-secondary: #999999;
}


/* ═══════════════════════════════════════════
   Reset & base
   ═══════════════════════════════════════════ */

*, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
html { font-size: 16px; }

/* Lenis가 스크롤 잡고 있으니까 html overflow 건들면 싸운다 */
html.lenis, html.lenis body { height: auto; }
.lenis.lenis-smooth { scroll-behavior: auto; }

body {
  font-family: var(--font-body);
  background: var(--bg);
  color: var(--text-primary);
  overflow-x: hidden;
  -webkit-font-smoothing: antialiased;
  transition: background var(--theme-transition), color var(--theme-transition);
}


/* ═══════════════════════════════════════════
   Accessibility
   ═══════════════════════════════════════════ */

.skip-link {
  position: fixed; top: -100%; left: 50%;
  transform: translateX(-50%);
  background: var(--accent); color: #fff;
  padding: 0.8rem 1.6rem; border-radius: 0 0 8px 8px;
  z-index: 10000; font-weight: 600;
  transition: top 0.2s;
}
.skip-link:focus { top: 0; }

/* 모션 싫어하는 사람도 있다. 시스템 설정 존중해줘야 함 */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
  .parallax-layer, .marquee-wrap, .custom-cursor { display: none !important; }
  .scroll-section { opacity: 1 !important; transform: none !important; }
}


/* ═══════════════════════════════════════════
   Loader
   ═══════════════════════════════════════════ */

#loader {
  position: fixed; inset: 0; z-index: 9999;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  background: var(--bg-inverse); color: var(--text-inverse);
}
.loader-brand {
  font-family: var(--font-display); font-size: 1.4rem;
  letter-spacing: 0.15em; text-transform: uppercase; margin-bottom: 2rem;
}
.loader-track {
  width: min(280px, 60vw); height: 2px;
  background: rgba(255,255,255,0.15); border-radius: 1px; overflow: hidden;
}
#loader-bar { height: 100%; width: 0%; background: var(--text-inverse); transition: width 0.15s linear; }
#loader-percent { margin-top: 1rem; font-size: 0.85rem; font-variant-numeric: tabular-nums; opacity: 0.6; }


/* ═══════════════════════════════════════════
   Scroll progress indicator
   ═══════════════════════════════════════════ */

.progress-track {
  position: fixed; right: 1.5rem; top: 50%;
  transform: translateY(-50%);
  width: 2px; height: 30vh;
  background: rgba(255,255,255,0.1);
  z-index: 100; border-radius: 1px;
}
.progress-fill {
  width: 100%; height: 0%;
  background: var(--accent); border-radius: 1px;
  transition: height 0.1s linear;
}
.progress-label {
  position: absolute; right: 12px; top: 0;
  font-size: 0.65rem; letter-spacing: 0.08em;
  text-transform: uppercase; white-space: nowrap;
  opacity: 0.5; color: var(--text-primary);
  transform: translateY(-50%);
}


/* ═══════════════════════════════════════════
   Hero
   ═══════════════════════════════════════════ */

.hero-standalone {
  position: relative; z-index: 5;
  height: 100vh; width: 100%;
  display: flex; flex-direction: column;
  justify-content: center; padding: 0 8vw;
  background: var(--bg);
}
.hero-heading {
  font-family: var(--font-display);
  font-size: clamp(3rem, 12vw, 12rem);
  font-weight: 800; line-height: 0.95;
  letter-spacing: -0.03em;
}
.hero-heading .word {
  display: inline-block;
  opacity: 0; transform: translateY(40px);
}
.hero-tagline {
  margin-top: 1.5rem; font-size: clamp(1rem, 1.8vw, 1.4rem);
  color: var(--text-secondary); max-width: 36ch;
}
.scroll-cue {
  position: absolute; bottom: 3rem; left: 8vw;
  font-size: 0.75rem; letter-spacing: 0.12em;
  text-transform: uppercase; opacity: 0.4;
  display: flex; flex-direction: column; align-items: center; gap: 0.5rem;
}


/* ═══════════════════════════════════════════
   Canvas
   ═══════════════════════════════════════════ */

/* 캔버스가 fixed로 화면에 고정되고, 프레임은 JS가 그린다 */
.canvas-wrap {
  position: fixed; inset: 0; z-index: 1;
  clip-path: circle(0% at 50% 50%); /* hero 스크롤 시 원형으로 열린다 */
}
.canvas-wrap canvas { width: 100%; height: 100%; display: block; }


/* ═══════════════════════════════════════════
   Parallax depth layers
   ═══════════════════════════════════════════ */

.parallax-layer {
  position: fixed; inset: 0;
  pointer-events: none; will-change: transform; z-index: 2;
}
.parallax-bg { z-index: 1; }
.parallax-mid { z-index: 2; }
.parallax-fg { z-index: 3; }


/* ═══════════════════════════════════════════
   Scroll sections
   ═══════════════════════════════════════════ */

#scroll-container {
  position: relative; height: var(--scroll-height); z-index: 4;
}
.scroll-section {
  position: absolute; width: 100%;
  display: flex; align-items: center;
  pointer-events: none; opacity: 0;
}
.scroll-section.is-visible { pointer-events: auto; }

/* Force GPU compositing on every child that participates in entrance/exit.
   Without this, transform interpolation is rasterized per step → text looks
   like it "snaps" between positions instead of sliding. Particularly
   noticeable on slide-left/slide-right and clip-reveal. */
.scroll-section .section-label,
.scroll-section .section-heading,
.scroll-section .section-body,
.scroll-section .section-note,
.scroll-section .cta-button,
.scroll-section .cta-meta,
.scroll-section .stat {
  will-change: transform, opacity;
  backface-visibility: hidden;
  transform: translateZ(0);
}

.section-inner { max-width: 40vw; }

/* Side-aligned text — product occupies center, text hugs outer 40% */
.align-left { padding: 0 55vw 0 6vw; justify-content: flex-start; }
.align-right { padding: 0 6vw 0 55vw; justify-content: flex-end; }

.section-label {
  display: block; font-size: 0.7rem;
  letter-spacing: 0.15em; text-transform: uppercase;
  color: var(--text-secondary); margin-bottom: 1rem;
}
.section-heading {
  font-family: var(--font-display);
  font-size: clamp(2rem, 4.5vw, 4.5rem);
  font-weight: 700; line-height: 1.05;
  letter-spacing: -0.02em; margin-bottom: 1rem;
}
.section-body {
  font-size: clamp(0.95rem, 1.2vw, 1.15rem);
  line-height: 1.7; color: var(--text-secondary);
}


/* ═══════════════════════════════════════════
   Stats section
   ═══════════════════════════════════════════ */

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 2rem; text-align: center;
}
.stat-number {
  font-family: var(--font-display);
  font-size: clamp(2.5rem, 5vw, 4.5rem);
  font-weight: 800; font-variant-numeric: tabular-nums; display: block;
}
.stat-suffix { font-size: 1.2rem; opacity: 0.7; }
.stat-label {
  display: block; font-size: 0.75rem;
  letter-spacing: 0.1em; text-transform: uppercase;
  margin-top: 0.5rem; opacity: 0.5;
}


/* ═══════════════════════════════════════════
   Dark overlay + Marquee
   ═══════════════════════════════════════════ */

/* Scene veil. Background tracks the active theme via var(--bg) so the canvas
   is always painted in the current scene's tone — cream during light
   sections, espresso during dark. JS keeps opacity at ~0.78 from the moment
   the hero finishes wiping until the page ends. Without this, raw canvas
   frames bleed through in the brief gap between consecutive sections and
   read as a hard "line" against the body background. */
#dark-overlay {
  position: fixed; inset: 0; z-index: 3;
  background: var(--bg);
  opacity: 0;
  pointer-events: none;
  transition: background var(--theme-transition);
}
.marquee-wrap {
  position: fixed; top: 50%; left: 0;
  width: 100%; z-index: 4; transform: translateY(-50%);
  overflow: visible; pointer-events: none; opacity: 0;
}
.marquee-text {
  font-family: var(--font-display);
  font-size: clamp(6rem, 14vw, 14vw);
  font-weight: 900; white-space: nowrap;
  color: var(--text-inverse); opacity: 0.08;
  will-change: transform;
}


/* ═══════════════════════════════════════════
   Custom cursor
   ═══════════════════════════════════════════ */

.custom-cursor {
  position: fixed; top: 0; left: 0;
  pointer-events: none; z-index: 9998;
  mix-blend-mode: difference; /* 배경과 자동 대비 */
}
.cursor-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: #fff; transform: translate(-50%, -50%);
}
.cursor-trail {
  width: 36px; height: 36px; border-radius: 50%;
  border: 1px solid rgba(255,255,255,0.4);
  position: absolute; top: 0; left: 0;
  transform: translate(-50%, -50%);
  transition: width 0.25s, height 0.25s, opacity 0.25s;
}
.cursor-hover .cursor-trail { width: 56px; height: 56px; opacity: 0.8; }


/* ═══════════════════════════════════════════
   CTA button
   ═══════════════════════════════════════════ */

.cta-button {
  display: inline-block; margin-top: 1.5rem; padding: 1rem 2.4rem;
  background: var(--accent); color: #fff;
  font-family: var(--font-display);
  font-size: 0.9rem; font-weight: 600;
  letter-spacing: 0.06em; text-transform: uppercase;
  text-decoration: none; border-radius: 2px;
  transition: transform 0.2s, box-shadow 0.2s;
}
.cta-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0,0,0,0.25);
}


/* ═══════════════════════════════════════════
   Responsive
   ═══════════════════════════════════════════ */

@media (max-width: 768px) {
  :root { --scroll-height: var(--scroll-height-mobile); }

  /* 모바일에선 사이드 정렬하면 너무 좁으니까 중앙으로 모으고 배경 깔아서 읽히게 */
  .align-left, .align-right { padding: 0 6vw; justify-content: center; }
  .section-inner {
    max-width: 100%;
    background: rgba(0, 0, 0, 0.55);
    padding: 1.5rem; border-radius: 8px;
    backdrop-filter: blur(4px);
  }
  .section-inner * { color: var(--text-inverse); }
  .progress-track { display: none; }
  .custom-cursor { display: none; }
}
```


## Phase 4 — Engine Core (js/engine.js)

```js
(function () {
  "use strict";

  // ═══════════════════════════════════════
  // CONFIG — per-project tuning knobs
  // ═══════════════════════════════════════

  const CONFIG = {
    frameDir: "frames/",
    framePrefix: "frame_",
    frameExt: ".webp",
    framePadding: 4,               // frame_0001 → 4-digit zero-pad
    frameSpeed: 2.0,               // 1.8–2.2 recommended. 영상이 전체 스크롤 대비 얼마나 빨리 끝나는지
    imageScale: 0.86,              // 0.82–0.90. canvas 내 영상 비율 — 1.0이면 가장자리 잘림
    bgSampleInterval: 20,          // re-sample bg color every N frames
    parallax: true,
    customCursor: true,
    targetFPS: 30,                 // below this → auto-degrade quality
    enablePerfMonitor: false,      // true only during development
    reducedMotion: false,          // auto-set from media query at runtime
  };

  // OS에서 "동작 줄이기" 켜놨으면 자동으로 따라간다
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  CONFIG.reducedMotion = motionQuery.matches;
  motionQuery.addEventListener("change", (e) => {
    CONFIG.reducedMotion = e.matches;
    if (e.matches) disableAllAnimations();
  });


  // ═══════════════════════════════════════
  // DOM references
  // ═══════════════════════════════════════

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => [...document.querySelectorAll(sel)];

  const canvas = $("#canvas");
  const ctx = canvas.getContext("2d");
  const canvasWrap = $("#canvas-wrap");
  const heroSection = $("#hero");
  const scrollContainer = $("#scroll-container");
  const loader = $("#loader");
  const loaderBar = $("#loader-bar");
  const loaderPercent = $("#loader-percent");
  const progressFill = $("#progress-fill");
  const progressLabel = $("#progress-label");
  const cursorEl = $("#custom-cursor");


  // ═══════════════════════════════════════
  // Frame preloader — two-phase loading
  // 첫 10장 즉시 로드(빠른 첫 화면) → 나머지 백그라운드
  // ═══════════════════════════════════════

  let frames = [];
  let totalFrames = 0;
  let currentFrame = 0;
  let bgColor = "#111";

  function framePath(i) {
    return CONFIG.frameDir + CONFIG.framePrefix +
      String(i).padStart(CONFIG.framePadding, "0") + CONFIG.frameExt;
  }

  // Binary search — O(log n) HEAD requests instead of O(n).
  // For ~120 frames this is ~10 requests instead of 121, which matters because
  // the loader is blocked at 0% until detection finishes. With single-threaded
  // dev servers (`python -m http.server`) the sequential version visibly stalls
  // for seconds and users assume the page is broken.
  async function frameExists(i) {
    try {
      const res = await fetch(framePath(i), { method: "HEAD" });
      return res.ok;
    } catch (e) { return false; }
  }
  async function detectFrameCount() {
    if (!(await frameExists(1))) return 0;
    // Phase A: exponential probe — find an upper bound that does NOT exist
    let lo = 1, hi = 2;
    while (hi <= 10000 && (await frameExists(hi))) {
      lo = hi;
      hi *= 2;
    }
    // Phase B: binary search the gap between lo (exists) and hi (missing)
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (await frameExists(mid)) lo = mid;
      else hi = mid;
    }
    return lo;
  }

  async function preloadFrames() {
    totalFrames = await detectFrameCount();
    if (totalFrames === 0) {
      console.error("No frames found. Check the frames/ directory.");
      return;
    }

    let loaded = 0;
    const priorityCount = Math.min(10, totalFrames);

    function loadImage(index) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          frames[index] = img;
          loaded++;
          const pct = Math.round((loaded / totalFrames) * 100);
          loaderBar.style.width = pct + "%";
          loaderPercent.textContent = pct + "%";
          resolve();
        };
        img.onerror = () => { loaded++; resolve(); };
        img.src = framePath(index + 1);
      });
    }

    // Phase 1: priority frames for fast first paint
    const priority = [];
    for (let i = 0; i < priorityCount; i++) priority.push(loadImage(i));
    await Promise.all(priority);

    resizeCanvas();
    drawFrame(0);

    // Phase 2: remaining frames in background
    const remaining = [];
    for (let i = priorityCount; i < totalFrames; i++) remaining.push(loadImage(i));
    await Promise.all(remaining);

    loader.style.opacity = "0";
    setTimeout(() => (loader.style.display = "none"), 500);

    initEngine();
  }


  // ═══════════════════════════════════════
  // Canvas renderer — padded cover mode
  // 풀사이즈로 그리면 잘리고, 축소하면 테두리가 보인다. 그래서 살짝 줄이고 빈 데는 프레임 색으로 메꾼다
  // ═══════════════════════════════════════

  function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.scale(dpr, dpr);
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
  }

  function drawFrame(index) {
    const img = frames[index];
    if (!img) return;

    const cw = canvas.width, ch = canvas.height;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const scale = Math.max(cw / iw, ch / ih) * CONFIG.imageScale;
    const dw = iw * scale, dh = ih * scale;
    const dx = (cw - dw) / 2, dy = (ch - dh) / 2;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  // 프레임 꼭짓점 4군데 색을 따서 평균 내면 → 그게 배경색이 된다
  function sampleBgColor(img) {
    const sc = document.createElement("canvas");
    const sCtx = sc.getContext("2d");
    sc.width = img.naturalWidth;
    sc.height = img.naturalHeight;
    sCtx.drawImage(img, 0, 0);

    const corners = [
      [2, 2], [img.naturalWidth - 3, 2],
      [2, img.naturalHeight - 3], [img.naturalWidth - 3, img.naturalHeight - 3],
    ];
    let r = 0, g = 0, b = 0;
    corners.forEach(([x, y]) => {
      const d = sCtx.getImageData(x, y, 1, 1).data;
      r += d[0]; g += d[1]; b += d[2];
    });
    return `rgb(${Math.round(r/4)},${Math.round(g/4)},${Math.round(b/4)})`;
  }


  // ═══════════════════════════════════════
  // Dynamic color extraction
  // 영상 한가운데 프레임에서 많이 쓰인 색 뽑아서 CSS 변수로 꽂는다
  // ═══════════════════════════════════════

  function extractDominantColors(img, count) {
    const tc = document.createElement("canvas");
    const tCtx = tc.getContext("2d");
    const sw = 64;
    const sh = Math.round((img.naturalHeight / img.naturalWidth) * sw);
    tc.width = sw; tc.height = sh;
    tCtx.drawImage(img, 0, 0, sw, sh);

    const data = tCtx.getImageData(0, 0, sw, sh).data;
    const map = {};

    // 비슷한 색끼리 묶어야 하니까 8단위로 끊어서 그룹핑
    for (let i = 0; i < data.length; i += 16) {
      const r = Math.round(data[i] / 8) * 8;
      const g = Math.round(data[i+1] / 8) * 8;
      const b = Math.round(data[i+2] / 8) * 8;
      const key = `${r},${g},${b}`;
      map[key] = (map[key] || 0) + 1;
    }

    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, count)
      .map(([c]) => `rgb(${c})`);
  }

  function applyDynamicPalette() {
    if (frames.length < 10) return;
    const mid = frames[Math.floor(frames.length / 2)];
    if (!mid) return;
    const colors = extractDominantColors(mid, 3);
    if (colors[0]) document.documentElement.style.setProperty("--dynamic-bg", colors[0]);
    if (colors[1]) document.documentElement.style.setProperty("--dynamic-accent", colors[1]);
    if (colors[2]) document.documentElement.style.setProperty("--dynamic-text", colors[2]);
  }


  // ═══════════════════════════════════════
  // Lenis smooth scroll
  // ═══════════════════════════════════════

  let lenis;

  function initLenis() {
    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }


  // ═══════════════════════════════════════
  // Hero entrance animation
  // ═══════════════════════════════════════

  function initHero() {
    if (CONFIG.reducedMotion) {
      $$(".hero-heading .word").forEach((w) => {
        w.style.opacity = 1; w.style.transform = "none";
      });
      return;
    }

    gsap.to(".hero-heading .word", {
      opacity: 1, y: 0, stagger: 0.08, duration: 0.9, ease: "power3.out", delay: 0.3,
    });
    gsap.from(".hero-tagline", { opacity: 0, y: 20, duration: 0.8, delay: 0.8 });
    gsap.from(".scroll-cue", { opacity: 0, y: 10, duration: 0.6, delay: 1.2 });
  }


  // ═══════════════════════════════════════
  // Hero → Canvas transition: circle wipe
  // ═══════════════════════════════════════

  function initHeroTransition() {
    ScrollTrigger.create({
      trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: 0.5,
      onUpdate: (self) => {
        const p = self.progress;
        heroSection.style.opacity = Math.max(0, 1 - p * 15);
        const wipeProgress = Math.min(1, Math.max(0, (p - 0.01) / 0.06));
        canvasWrap.style.clipPath = `circle(${wipeProgress * 80}% at 50% 50%)`;
      },
    });
  }


  // ═══════════════════════════════════════
  // Frame ↔ Scroll binding
  // ═══════════════════════════════════════

  function initFrameScroll() {
    ScrollTrigger.create({
      trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: 0.5,
      onUpdate: (self) => {
        const accelerated = Math.min(self.progress * CONFIG.frameSpeed, 1);
        const index = Math.min(Math.floor(accelerated * totalFrames), totalFrames - 1);
        if (index !== currentFrame) {
          currentFrame = index;
          requestAnimationFrame(() => drawFrame(currentFrame));
          if (index % CONFIG.bgSampleInterval === 0 && frames[index]) {
            bgColor = sampleBgColor(frames[index]);
          }
        }
      },
    });
  }


  // ═══════════════════════════════════════
  // Enter + Exit animation system
  // 12 enter types + 4 exit types, all data-attribute driven.
  //
  // CRITICAL INVARIANT — every animation in this engine is SCROLL-LINKED,
  // never time-based. We build paused GSAP timelines and call .progress(lp)
  // from inside ScrollTrigger.onUpdate. Why this matters:
  //   - On a scroll-driven site users scrub at wildly different speeds. A
  //     time-based `enterTl.play()` running for 1.0s gets out of sync with
  //     fast scrollers (the section flashes by before the text appears) and
  //     with stop-and-go users (the animation finishes while they're still
  //     reading the section name).
  //   - Counters on a separate gsap.fromTo() tween break the same way:
  //     stop scrolling and the number keeps climbing on its own; scroll back
  //     up and you collide with a still-running tween.
  //   - The scroll-linked variant keeps every visual change deterministic in
  //     scroll position. Stop, the animation stops. Scroll back, it reverses.
  //     The user is always in control.
  //
  // Phase split inside each section's lp range:
  //   0.00 → 0.25  ENTER_PHASE — entrance plays out
  //   0.25 → 0.80  readable plateau — section fully visible, no motion
  //   0.80 → 1.00  EXIT_PHASE  — exit plays out (or simple opacity tail)
  // ═══════════════════════════════════════

  const ENTER_PHASE = 0.30;
  const EXIT_PHASE  = 0.20;
  // ENTER_PHASE 0.30 (not 0.25): a typical section is 12–14% of total scroll,
  // so 0.25 compresses entrance into ~3.5% of total scroll = only a handful
  // of frames at normal scroll speed → motion looks chunky. 0.30 gives ~4%
  // which is enough for sub-pixel transform interpolation to look smooth.

  // Note: duration/ease/stagger here are still meaningful — they shape the
  // *internal* timing of the timeline, which we then drive with .progress().
  // CRITICAL — keep stagger:duration ratio ≤ 0.10. Larger ratios create a
  // visible chain (each child trailing far behind the previous one) which,
  // compressed into ENTER_PHASE worth of scroll, reads as chunky/jittery
  // rather than wave-like. Smaller distances (50px not 80px) and shorter
  // durations also help when the playback window is short.
  const ENTER_ANIMATIONS = {
    "fade-up":       () => ({ y: 40, opacity: 0, stagger: 0.06, duration: 0.7, ease: "power3.out" }),
    "slide-left":    () => ({ x: -50, opacity: 0, stagger: 0.07, duration: 0.7, ease: "power3.out" }),
    "slide-right":   () => ({ x: 50,  opacity: 0, stagger: 0.07, duration: 0.7, ease: "power3.out" }),
    "scale-up":      () => ({ scale: 0.88, opacity: 0, stagger: 0.06, duration: 0.8, ease: "power2.out" }),
    "rotate-in":     () => ({ y: 30, rotation: 2, opacity: 0, stagger: 0.06, duration: 0.75, ease: "power3.out" }),
    "stagger-up":    () => ({ y: 50, opacity: 0, stagger: 0.08, duration: 0.7, ease: "power3.out" }),
    "clip-reveal":   () => ({ clipPath: "inset(100% 0 0 0)", opacity: 0, stagger: 0.07, duration: 0.85, ease: "power3.out" }),
    "blur-in":       () => ({ filter: "blur(10px)", opacity: 0, stagger: 0.06, duration: 0.8, ease: "power2.out" }),
    "elastic-scale": () => ({ scale: 0.6, opacity: 0, stagger: 0.08, duration: 1.0, ease: "back.out(1.4)" }),
    "mask-reveal":   () => ({ clipPath: "polygon(0 0, 0 0, 0 100%, 0 100%)", opacity: 0, stagger: 0.08, duration: 0.9, ease: "power3.out" }),
    "split-chars":   null, // handled separately
    "typewriter":    null, // handled separately
  };

  const EXIT_ANIMATIONS = {
    "fade-out":   () => ({ opacity: 0, duration: 0.5, ease: "power2.in" }),
    "slide-away": () => ({ x: -100, opacity: 0, duration: 0.6, ease: "power3.in" }),
    "scale-down": () => ({ scale: 0.9, opacity: 0, duration: 0.5, ease: "power2.in" }),
    "blur-out":   () => ({ filter: "blur(10px)", opacity: 0, duration: 0.6, ease: "power2.in" }),
  };

  function setupSectionAnimation(section) {
    const type     = section.dataset.animation;
    const exitType = section.dataset.exit;
    const persist  = section.dataset.persist === "true";
    const enter    = parseFloat(section.dataset.enter) / 100;
    const leave    = parseFloat(section.dataset.leave) / 100;
    const midpoint = ((enter + leave) / 2) * 100;

    // 섹션을 enter~leave 딱 중간에 갖다 놓는다
    section.style.top = midpoint + "%";
    section.style.transform = "translateY(-50%)";

    const children = section.querySelectorAll(
      ".section-label, .section-heading, .section-body, .section-note, .cta-button, .cta-meta, .stat"
    );

    if (type === "split-chars") { setupSplitChars(section, enter, leave, persist); return; }
    if (type === "typewriter")  { setupTypewriter(section, enter, leave, persist); return; }

    // lazy:false forces GSAP to apply the "from" state immediately on
    // construction — without it, progress(0) on a paused timeline can leave
    // children in their original CSS until the first tick.
    const enterTl = gsap.timeline({ paused: true });
    if (ENTER_ANIMATIONS[type]) enterTl.from(children, { ...ENTER_ANIMATIONS[type](), lazy: false });
    enterTl.progress(0).pause();

    let exitTl = null;
    if (exitType && EXIT_ANIMATIONS[exitType]) {
      exitTl = gsap.timeline({ paused: true });
      exitTl.to(children, { ...EXIT_ANIMATIONS[exitType](), lazy: false });
    }

    ScrollTrigger.create({
      trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: 0.5,
      onUpdate: (self) => {
        const p = self.progress;

        if (p < enter) {
          section.style.opacity = 0;
          section.classList.remove("is-visible");
          enterTl.progress(0);
          if (exitTl) exitTl.progress(0);
          return;
        }

        if (p <= leave) {
          const lp = (p - enter) / (leave - enter);
          section.style.opacity = 1;
          section.classList.add("is-visible");

          // Drive entrance directly from scroll position
          enterTl.progress(Math.min(1, lp / ENTER_PHASE));

          // Exit only kicks in inside the last EXIT_PHASE of the section
          if (exitTl) {
            const exitStart = 1 - EXIT_PHASE;
            const exitP = lp > exitStart ? (lp - exitStart) / EXIT_PHASE : 0;
            exitTl.progress(exitP);
          }
          return;
        }

        // p > leave
        if (persist) {
          section.style.opacity = 1;
          section.classList.add("is-visible");
          enterTl.progress(1);
          if (exitTl) exitTl.progress(0);
        } else {
          if (exitTl) exitTl.progress(1);
          // hard fade tail past `leave` so section disappears cleanly
          const xp = Math.min(1, (p - leave) / 0.05);
          section.style.opacity = 1 - xp;
          if (xp >= 1) section.classList.remove("is-visible");
        }
      },
    });
  }

  // split-chars: character-by-character reveal, scroll-linked.
  // Each char gets a small staggered window inside ENTER_PHASE so the whole
  // headline finishes by lp 0.25 — same plateau as every other section.
  function setupSplitChars(section, enter, leave, persist) {
    const heading = section.querySelector(".section-heading");
    if (heading && !heading.dataset.split) {
      heading.dataset.split = "1";
      // Walk children — preserve inline elements like <em> while splitting
      // their text into <span class="split-char"> per character.
      const html = [...heading.childNodes].map((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          return node.textContent.split("").map((ch) =>
            ch === " " ? " " : `<span class="split-char" style="display:inline-block;opacity:0;transform:translateY(20px)">${ch}</span>`
          ).join("");
        }
        if (node.nodeType === Node.ELEMENT_NODE) {
          const tag = node.tagName.toLowerCase();
          const inner = node.textContent.split("").map((ch) =>
            ch === " " ? " " : `<span class="split-char" style="display:inline-block;opacity:0;transform:translateY(20px)">${ch}</span>`
          ).join("");
          return `<${tag}>${inner}</${tag}>`;
        }
        return "";
      }).join("");
      heading.innerHTML = html;
    }

    const otherChildren = section.querySelectorAll(".section-label, .section-body");
    const enterOtherTl = gsap.timeline({ paused: true });
    enterOtherTl.from(otherChildren, { y: 30, opacity: 0, stagger: 0.12, duration: 0.6, ease: "power3.out", lazy: false });
    enterOtherTl.progress(0).pause();

    ScrollTrigger.create({
      trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: 0.5,
      onUpdate: (self) => {
        const p = self.progress;
        const chars = section.querySelectorAll(".split-char");

        if (p < enter) {
          section.style.opacity = 0;
          section.classList.remove("is-visible");
          enterOtherTl.progress(0);
          chars.forEach((ch) => { ch.style.opacity = 0; ch.style.transform = "translateY(20px)"; });
          return;
        }

        if (p <= leave) {
          section.style.opacity = 1;
          section.classList.add("is-visible");
          const lp = (p - enter) / (leave - enter);

          const stagger = 0.5;       // last char STARTS at stagger * ENTER_PHASE
          const dur     = 1 - stagger; // each char animates over the remainder
          chars.forEach((ch, i) => {
            const charDelay = (i / Math.max(chars.length - 1, 1)) * stagger;
            const localP = (lp / ENTER_PHASE - charDelay) / dur;
            const cp = Math.min(1, Math.max(0, localP));
            ch.style.opacity = cp;
            ch.style.transform = `translateY(${(1 - cp) * 20}px)`;
          });

          enterOtherTl.progress(Math.min(1, lp / ENTER_PHASE));
          return;
        }

        if (persist) {
          section.style.opacity = 1;
          section.classList.add("is-visible");
          chars.forEach((ch) => { ch.style.opacity = 1; ch.style.transform = "translateY(0)"; });
          enterOtherTl.progress(1);
        } else {
          const xp = Math.min(1, (p - leave) / 0.05);
          section.style.opacity = 1 - xp;
          if (xp >= 1) section.classList.remove("is-visible");
        }
      },
    });
  }

  // typewriter: text typed character-by-character on scroll, scoped to ENTER_PHASE.
  function setupTypewriter(section, enter, leave, persist) {
    const body = section.querySelector(".section-body");
    if (!body) return;
    const original = body.textContent;
    body.textContent = "";

    ScrollTrigger.create({
      trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: 0.5,
      onUpdate: (self) => {
        const p = self.progress;
        if (p < enter) {
          body.textContent = "";
          section.style.opacity = 0;
          section.classList.remove("is-visible");
          return;
        }
        if (p <= leave) {
          section.style.opacity = 1;
          section.classList.add("is-visible");
          const lp = (p - enter) / (leave - enter);
          const tp = Math.min(1, lp / ENTER_PHASE);
          body.textContent = original.slice(0, Math.floor(tp * original.length));
          return;
        }
        body.textContent = original;
        if (!persist) {
          const xp = Math.min(1, (p - leave) / 0.05);
          section.style.opacity = 1 - xp;
          if (xp >= 1) section.classList.remove("is-visible");
        }
      },
    });
  }


  // ═══════════════════════════════════════
  // Counter animations — numbers count up from 0, scroll-linked.
  //
  // Counters MUST track scroll position, not run as their own gsap.fromTo
  // tween. A separate tween creates two visible bugs:
  //   1. Stop scrolling and the number keeps climbing on its own.
  //   2. Scroll back up past `enter`, then back down — a fresh tween starts
  //      and collides with the still-running first tween (numbers freeze or
  //      jump). Reversing scroll feels broken.
  //
  // The fix is to compute the displayed value directly from scroll progress
  // and write it on every onUpdate. Scroll back, the number ticks back down.
  //
  // Phasing: don't start counting from lp 0 — at lp 0 the section is still
  // entering from below and the heading is mid-animation. Start counting
  // when the section is centered on screen (lp ~0.40) and finish before
  // exit (lp ~0.80). Otherwise users miss the count-up entirely because by
  // the time they read "The Numbers" the values have already settled.
  // ═══════════════════════════════════════

  function initCounters() {
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
    const COUNT_START = 0.40;  // begin once section is centered
    const COUNT_END   = 0.80;  // finish before exit phase

    $$(".stat-number").forEach((el) => {
      const target   = parseFloat(el.dataset.value);
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      const section  = el.closest(".scroll-section");
      const enter    = parseFloat(section.dataset.enter) / 100;
      const leave    = parseFloat(section.dataset.leave) / 100;

      const format = (v) => decimals > 0 ? v.toFixed(decimals) : String(Math.round(v));

      ScrollTrigger.create({
        trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: 0.5,
        onUpdate: (self) => {
          const p = self.progress;
          if (p < enter)        { el.textContent = "0"; return; }
          if (p > leave)        { el.textContent = format(target); return; }

          const lp = (p - enter) / (leave - enter);
          if (lp < COUNT_START)      el.textContent = "0";
          else if (lp >= COUNT_END)  el.textContent = format(target);
          else {
            const cp = (lp - COUNT_START) / (COUNT_END - COUNT_START);
            el.textContent = format(target * easeOutCubic(cp));
          }
        },
      });
    });
  }


  // ═══════════════════════════════════════
  // Horizontal marquee — scroll-linked lateral movement
  // ═══════════════════════════════════════

  function initMarquee() {
    $$(".marquee-wrap").forEach((wrap) => {
      const speed = parseFloat(wrap.dataset.scrollSpeed) || -25;
      const text = wrap.querySelector(".marquee-text");
      const enterAt = parseFloat(wrap.dataset.enter || "30") / 100;
      const leaveAt = parseFloat(wrap.dataset.leave || "70") / 100;

      gsap.to(text, {
        xPercent: speed, ease: "none",
        scrollTrigger: { trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: 0.5 },
      });

      ScrollTrigger.create({
        trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: 0.5,
        onUpdate: (self) => {
          wrap.style.opacity = (self.progress >= enterAt && self.progress <= leaveAt) ? 1 : 0;
        },
      });
    });
  }


  // ═══════════════════════════════════════
  // Dark overlay — dims canvas behind stats sections
  // ═══════════════════════════════════════

  // Scene veil — sits between canvas (z-1) and text sections (z-4). Color
  // tracks the active theme via `background: var(--bg)` in CSS, so the veil
  // is cream during light sections and espresso during dark sections.
  //
  // Why "global veil" beats "dark only when stats":
  // when section A fades out and section B fades in, there's a brief window
  // where neither text block is visible. With a stats-only dark overlay,
  // the raw canvas frame shows through during these gaps and creates a
  // visible "line" against the body background — strong enough that users
  // notice it as a discontinuity. Keeping the veil on continuously, with
  // its color following the theme, means the canvas is always painted in
  // the current scene's tone and section-to-section transitions look like
  // one continuous gradient.
  function initSceneVeil() {
    const veil = $("#dark-overlay");  // id retained for HTML backward compat
    if (!veil) return;

    const fadeInStart = 0.04;   // ramp in just after hero exits
    const fadeInEnd   = 0.16;   // fully on by the time first content section enters
    const maxOpacity  = 0.78;   // strong enough to mute canvas, light enough to keep frames sensed
    const smoothstep  = (t) => t * t * (3 - 2 * t);

    ScrollTrigger.create({
      trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: 0.5,
      onUpdate: (self) => {
        const p = self.progress;
        let o;
        if (p < fadeInStart)    o = 0;
        else if (p < fadeInEnd) o = smoothstep((p - fadeInStart) / (fadeInEnd - fadeInStart)) * maxOpacity;
        else                    o = maxOpacity;  // stays on through CTA persist
        veil.style.opacity = o;
      },
    });
  }
  // legacy alias — older boot sequences may still reference initDarkOverlay
  const initDarkOverlay = initSceneVeil;


  // ═══════════════════════════════════════
  // Theme transitions — smooth bg/text color morphing between sections
  // 섹션 넘어갈 때 배경이 슥 바뀌면서 분위기 전환되는 그 느낌
  // ═══════════════════════════════════════

  function initThemeTransitions() {
    // Sort sections by enter so the gap-resolution loop below can early-exit
    // once it walks past the user's current scroll position.
    const sections = $$(".scroll-section[data-theme]")
      .map((sec) => ({
        el: sec,
        enter: parseFloat(sec.dataset.enter) / 100,
        leave: parseFloat(sec.dataset.leave) / 100,
        theme: sec.dataset.theme,
      }))
      .sort((a, b) => a.enter - b.enter);

    let activeTheme = "light";

    ScrollTrigger.create({
      trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: 0.5,
      onUpdate: (self) => {
        const p = self.progress;

        // STICKY THEME — the resolved theme is held across inter-section
        // gaps. The naive "default to light each tick, overwrite if inside
        // a section" loop produces a visible dark→light→dark flicker every
        // time the user scrolls through a gap between two dark sections
        // (e.g. 50→54% if section A leaves at 50 and section B enters at
        // 54). The fix: in a gap, keep the *previous* section's theme until
        // the next section's `enter` boundary takes over.
        let newTheme = activeTheme;
        for (const sec of sections) {
          if (p >= sec.enter && p <= sec.leave) {
            newTheme = sec.theme;
            break;
          }
          if (p < sec.enter) break;        // we're before this section — last sticky theme stands
          newTheme = sec.theme;             // we're in a gap AFTER this section — make it sticky
        }

        if (newTheme !== activeTheme) {
          activeTheme = newTheme;
          document.documentElement.setAttribute("data-active-theme", newTheme);
        }
      },
    });
  }


  // ═══════════════════════════════════════
  // Parallax depth layers
  // 레이어마다 속도가 다르니까 스크롤하면 앞뒤가 따로 움직여서 입체감이 난다
  // ═══════════════════════════════════════

  function initParallax() {
    if (!CONFIG.parallax) return;
    $$(".parallax-layer").forEach((layer) => {
      const speed = parseFloat(layer.dataset.speed) || 0.5;
      ScrollTrigger.create({
        trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: 0.5,
        onUpdate: (self) => {
          layer.style.transform = `translate3d(0, ${self.progress * window.innerHeight * speed * -1}px, 0)`;
        },
      });
    });
  }


  // ═══════════════════════════════════════
  // Custom cursor — blend-mode trail on desktop
  // ═══════════════════════════════════════

  function initCustomCursor() {
    if (!CONFIG.customCursor) return;
    // 터치 기기에선 커서 자체가 필요 없으니 끄고 나간다
    if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
      if (cursorEl) cursorEl.style.display = "none";
      return;
    }

    document.body.style.cursor = "none";
    const dot = cursorEl.querySelector(".cursor-dot");
    const trail = cursorEl.querySelector(".cursor-trail");
    let mx = 0, my = 0, tx = 0, ty = 0;

    document.addEventListener("mousemove", (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.left = mx + "px";
      dot.style.top = my + "px";
    });

    // trail follows with slight lerp delay
    (function animateTrail() {
      tx += (mx - tx) * 0.15;
      ty += (my - ty) * 0.15;
      trail.style.left = tx + "px";
      trail.style.top = ty + "px";
      requestAnimationFrame(animateTrail);
    })();

    $$("a, button, .cta-button").forEach((el) => {
      el.addEventListener("mouseenter", () => cursorEl.classList.add("cursor-hover"));
      el.addEventListener("mouseleave", () => cursorEl.classList.remove("cursor-hover"));
    });
  }


  // ═══════════════════════════════════════
  // Scroll progress indicator
  // ═══════════════════════════════════════

  function initProgressIndicator() {
    // Snapshot section bounds + labels once so the per-tick loop is cheap
    // and can early-exit.
    const sections = $$(".scroll-section")
      .map((sec) => ({
        enter: parseFloat(sec.dataset.enter),
        leave: parseFloat(sec.dataset.leave),
        label: (sec.querySelector(".section-label")?.textContent || "").trim(),
      }))
      .sort((a, b) => a.enter - b.enter);

    // STICKY LABEL — exactly the same gap-resolution pattern used by the
    // theme resolver. The naive "reset to empty each tick, overwrite if
    // inside a section" loop blanks the progress indicator during every
    // inter-section gap, which users read as a bug ("the indicator stops
    // showing the section name halfway through scrolling"). Hold the
    // previous section's label until the next one's enter boundary.
    let activeLabel = "";

    ScrollTrigger.create({
      trigger: scrollContainer, start: "top top", end: "bottom bottom", scrub: 0.5,
      onUpdate: (self) => {
        const pct = self.progress * 100;
        progressFill.style.height = pct + "%";
        progressLabel.style.top = pct + "%";

        let newLabel = activeLabel;
        for (const sec of sections) {
          if (pct >= sec.enter && pct <= sec.leave) {
            newLabel = sec.label;
            break;
          }
          if (pct < sec.enter) break;        // before this section — keep previous sticky label
          newLabel = sec.label;               // gap AFTER this section — make it sticky
        }

        if (newLabel !== activeLabel) {
          activeLabel = newLabel;
          progressLabel.textContent = newLabel;
        }
      },
    });
  }


  // ═══════════════════════════════════════
  // Performance monitor — FPS tracking + auto quality adjustment
  // 개발 때만 켜서 어디서 프레임 드랍 나는지 확인하고, 배포할 땐 끌 것
  // ═══════════════════════════════════════

  let perfEl = null;
  let fCount = 0, lastCheck = performance.now(), quality = 1;

  function initPerfMonitor() {
    if (!CONFIG.enablePerfMonitor) return;

    perfEl = document.createElement("div");
    perfEl.style.cssText =
      "position:fixed;top:8px;left:8px;z-index:99999;background:rgba(0,0,0,0.8);" +
      "color:#0f0;font:12px monospace;padding:6px 10px;border-radius:4px;pointer-events:none;";
    document.body.appendChild(perfEl);

    (function tick() {
      fCount++;
      const now = performance.now();
      if (now - lastCheck >= 1000) {
        const fps = fCount;
        fCount = 0; lastCheck = now;
        perfEl.textContent = `FPS: ${fps} | Q: ${quality.toFixed(1)}`;

        // 느려지면 퀄리티 낮추고, 괜찮아지면 다시 올린다
        if (fps < CONFIG.targetFPS && quality > 0.5) {
          quality -= 0.1;
          canvas.style.imageRendering = "pixelated";
          resizeCanvas();
        } else if (fps >= CONFIG.targetFPS + 10 && quality < 1) {
          quality = Math.min(1, quality + 0.05);
          canvas.style.imageRendering = "auto";
          resizeCanvas();
        }
      }
      requestAnimationFrame(tick);
    })();
  }


  // ═══════════════════════════════════════
  // Keyboard navigation
  // ═══════════════════════════════════════

  function initKeyboardNav() {
    const sections = $$(".scroll-section");
    let idx = -1;

    document.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        idx = Math.min(idx + 1, sections.length - 1);
        jumpTo(idx);
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        idx = Math.max(idx - 1, 0);
        jumpTo(idx);
      } else if (e.key === "Home") { e.preventDefault(); idx = 0; jumpTo(0); }
        else if (e.key === "End")  { e.preventDefault(); idx = sections.length - 1; jumpTo(idx); }
    });

    function jumpTo(i) {
      const sec = sections[i];
      if (!sec) return;
      const enter = parseFloat(sec.dataset.enter) / 100;
      lenis.scrollTo(enter * scrollContainer.scrollHeight, { duration: 1.2 });
    }
  }


  // ═══════════════════════════════════════
  // Mobile gesture optimizations
  // ═══════════════════════════════════════

  function initMobileGestures() {
    // 캔버스에서 두 손가락 벌리면 확대되는 거 막아야 한다
    canvasWrap.addEventListener("touchstart", (e) => {
      if (e.touches.length > 1) e.preventDefault();
    }, { passive: false });

    // 처음 온 사람한테 "스크롤해보세요" 살짝 알려주고 사라지게
    if ("ontouchstart" in window && !sessionStorage.getItem("swipe-hint")) {
      const hint = document.createElement("div");
      hint.style.cssText =
        "position:fixed;bottom:15%;left:50%;transform:translateX(-50%);" +
        "font-size:0.8rem;color:rgba(255,255,255,0.6);z-index:100;" +
        "animation:fadeInOut 3s forwards;pointer-events:none;";
      hint.textContent = "Scroll to explore";
      document.body.appendChild(hint);
      sessionStorage.setItem("swipe-hint", "1");
      setTimeout(() => hint.remove(), 3500);
    }
  }


  // ═══════════════════════════════════════
  // Reduced-motion fallback
  // ═══════════════════════════════════════

  function disableAllAnimations() {
    $$(".scroll-section").forEach((sec) => {
      sec.style.opacity = 1;
      sec.style.transform = "none";
      sec.classList.add("is-visible");
    });
    $$(".parallax-layer, .marquee-wrap, .custom-cursor").forEach((el) => {
      el.style.display = "none";
    });
  }


  // ═══════════════════════════════════════
  // Engine init — boot all modules in order
  // ═══════════════════════════════════════

  function initEngine() {
    initLenis();
    initHero();
    initHeroTransition();
    initFrameScroll();
    $$(".scroll-section").forEach(setupSectionAnimation);
    initCounters();
    initMarquee();
    initDarkOverlay();
    initThemeTransitions();
    initParallax();
    initCustomCursor();
    initProgressIndicator();
    initKeyboardNav();
    initMobileGestures();
    initPerfMonitor();
    applyDynamicPalette();

    window.addEventListener("resize", () => { resizeCanvas(); drawFrame(currentFrame); });
    if (CONFIG.reducedMotion) disableAllAnimations();
  }

  // ═══════════════════════════════════════
  // Boot
  // ═══════════════════════════════════════

  preloadFrames();

})();
```


---

## Configuration Reference

| Variable | Location | Default | Range | Purpose |
|----------|----------|---------|-------|---------|
| `--scroll-height` | CSS | `900vh` | 600–1200vh | Total scroll length. ~130vh+ per section |
| `--scroll-height-mobile` | CSS | `600vh` | 400–800vh | Mobile scroll length |
| `--frame-scale` | CSS | `0.86` | 0.82–0.90 | Video size within canvas. 1.0 = edge clipping |
| `--frame-speed` | CSS | `2.0` | 1.8–2.2 | Video playback acceleration vs scroll |
| `--theme-transition` | CSS | `1.2s` | 0.8–1.6s | Light↔dark crossfade for body bg AND scene veil. Must be roughly equal to the wall-clock duration of the scene-veil scroll-ramp; mismatched timings are what creates the visible "line" between sections |
| `CONFIG.frameSpeed` | JS | `2.0` | 1.8–2.2 | Same as CSS, used in JS |
| `CONFIG.imageScale` | JS | `0.86` | 0.82–0.90 | Same as CSS, used in JS |
| `CONFIG.bgSampleInterval` | JS | `20` | 10–50 | Re-sample bg color every N frames |
| `CONFIG.targetFPS` | JS | `30` | 24–60 | Perf monitor threshold |
| `CONFIG.enablePerfMonitor` | JS | `false` | bool | Show FPS counter (dev only) |
| `CONFIG.parallax` | JS | `true` | bool | Parallax layers on/off |
| `CONFIG.customCursor` | JS | `true` | bool | Custom cursor on/off |
| `ENTER_PHASE` | JS const | `0.30` | 0.25–0.40 | Fraction of section's lp range used for entrance. Below ~0.25, motion gets compressed into too few scroll frames and looks chunky. Above ~0.40, the readable plateau shrinks |
| `EXIT_PHASE` | JS const | `0.20` | 0.15–0.30 | Fraction of section's lp range used for exit |
| `COUNT_START` | JS const (counters) | `0.40` | 0.30–0.50 | When count-up begins, as fraction of section lp. Should be ≥ ENTER_PHASE so digits aren't competing with heading entrance |
| `COUNT_END` | JS const (counters) | `0.80` | 0.65–0.85 | When count-up settles. Must be ≤ (1 − EXIT_PHASE) so the final value is visible before the section exits |
| `scrub` (ScrollTrigger) | JS arg | `0.5` | 0.3–1.0 | Lerp window in seconds for scroll → animation progress. `true`/`0` = instant (jittery). `0.5` = smooth without feeling laggy. `1.0` = silky but adds noticeable inertia after user stops scrolling |

---

## Enter Animation Reference

Never use the same type for consecutive sections.

**Note on duration:** every entrance is scroll-linked via `enterTl.progress(lp / ENTER_PHASE)`, so the "Duration" column below is GSAP's *internal* timeline length — it shapes the relative pacing of stagger vs base tween, but the wall-clock time the user experiences is dictated by how fast they scroll through ENTER_PHASE. Don't try to "speed up" an entrance by lowering its duration; lower `ENTER_PHASE` instead.

| Type | Initial State | Final State | Internal Duration | Easing |
|------|--------------|-------------|-------------------|--------|
| `fade-up` | y:50, opacity:0 | y:0, opacity:1 | 0.9s | power3.out |
| `slide-left` | x:-80, opacity:0 | x:0, opacity:1 | 0.9s | power3.out |
| `slide-right` | x:80, opacity:0 | x:0, opacity:1 | 0.9s | power3.out |
| `scale-up` | scale:0.85, opacity:0 | scale:1, opacity:1 | 1.0s | power2.out |
| `rotate-in` | y:40, rot:3°, opacity:0 | origin | 0.9s | power3.out |
| `stagger-up` | y:60, opacity:0 | y:0, opacity:1 | 0.8s | power3.out |
| `clip-reveal` | inset(100%) clipped | inset(0%) full | 1.2s | power4.inOut |
| `blur-in` | blur(12px), opacity:0 | blur(0), opacity:1 | 1.0s | power2.out |
| `elastic-scale` | scale:0.5, opacity:0 | scale:1, opacity:1 | 1.2s | elastic.out |
| `mask-reveal` | polygon clipped | polygon full | 1.1s | power3.inOut |
| `split-chars` | per-char below+hidden | per-char sequential | scroll-linked | — |
| `typewriter` | empty text | typed char-by-char | scroll-linked | — |

## Exit Animation Reference

| Type | Effect | Duration | Easing |
|------|--------|----------|--------|
| `fade-out` | Opacity to 0 | 0.5s | power2.in |
| `slide-away` | Slides left + fades | 0.6s | power3.in |
| `scale-down` | Shrinks + fades | 0.5s | power2.in |
| `blur-out` | Blurs + fades | 0.6s | power2.in |

---

## Recipes — Preset Configurations

### Cinematic Dark — product launch, high-end

```css
:root {
  --bg: #050505; --bg-inverse: #f5f3f0;
  --text-primary: #e8e4df; --text-secondary: #888;
  --accent: #ff4d2a;
  --font-display: 'Space Grotesk', sans-serif;
  --scroll-height: 1000vh; --frame-scale: 0.88;
}
```
```
Sections: hero → slide-left → clip-reveal → split-chars → stagger-up(stats/dark) → elastic-scale(CTA)
Exits:    —    → fade-out    → blur-out    → slide-away  → fade-out                → (persist)
```

### Product Bright — energetic, clean product showcase

```css
:root {
  --bg: #fafaf8; --bg-inverse: #1a1a1a;
  --text-primary: #111; --text-secondary: #666;
  --accent: #2563eb;
  --font-display: 'Inter Tight', sans-serif;
  --scroll-height: 850vh; --frame-scale: 0.84;
}
```
```
Sections: hero → fade-up → slide-right → scale-up → stagger-up(stats) → mask-reveal(CTA)
Exits:    —    → fade-out → scale-down  → fade-out → blur-out          → (persist)
```

### Editorial Minimal — magazine style, typography-driven

```css
:root {
  --bg: #f0ece4; --bg-inverse: #1d1d1d;
  --text-primary: #222; --text-secondary: #777;
  --accent: #c0392b;
  --font-display: 'Playfair Display', serif;
  --scroll-height: 800vh; --frame-scale: 0.82;
}
```
```
Sections: hero → typewriter → slide-left → blur-in → rotate-in(stats) → fade-up(CTA)
Exits:    —    → fade-out   → blur-out   → slide-away → fade-out      → (persist)
```

---

## Premium Checklist (Non-Negotiable)

<!-- 이 항목 중 하나라도 빠지면 "그냥 웹페이지"다 -->

1. **Lenis smooth scroll** — native scroll feels "web page", Lenis feels "experience"
2. **Every animation is scroll-linked, never time-based** — entrance, exit, counters all driven by `ScrollTrigger.onUpdate` calling `.progress(lp)` on paused timelines or writing values directly. Time-based tweens drift out of sync with the user's scroll speed (see Anti-Patterns)
3. **4+ distinct animation types** — never repeat the same entrance type consecutively
4. **Staggered reveals** — label → heading → body → CTA, never all at once
5. **No glassmorphism cards** — text on clean backgrounds, hierarchy via font size/weight/color
6. **Direction variety** — sections enter from different directions (left, right, up, scale, clip, blur)
7. **Global scene veil** — `#dark-overlay` (repurposed) ramps in once after hero exits and stays on at ~0.78 opacity through the page end. Background tracks current theme via `var(--bg)` so canvas frames stay continuously painted in the active scene tone. Without this, canvas frames bleed through between sections as a visible boundary line
8. **Horizontal text marquee** — at least one oversized text element sliding on scroll (12vw+)
9. **Counter animations** — all numbers count up from 0, never appear statically. Phase them via `COUNT_START`/`COUNT_END` so they fire while the section is centered, not during entrance
10. **Massive typography** — hero 12rem+, section headings 4rem+, marquee 10vw+
11. **CTA persists** — `data-persist="true"` keeps final section visible
12. **Hero prominence + generous scroll** — hero gets 20%+ scroll range, 800vh+ total for 6 sections
13. **Side-aligned text ONLY** — all text in outer 40% zones, never center (exception: stats with dark overlay)
14. **Circle-wipe hero reveal** — hero scrolls away, canvas reveals via `clip-path: circle()`
15. **Frame speed 1.8–2.2** — product animation completes by ~55% scroll
16. **Exit animations** — entrance-only sections feel abrupt, always pair with an exit
17. **Theme transitions — STICKY across gaps** — smooth light↔dark morphing between sections via `data-theme`. The resolver must hold the previous section's theme during inter-section gaps; defaulting back to light each tick produces a visible flicker as users scroll through consecutive dark sections
18. **Accessibility** — `prefers-reduced-motion`, keyboard nav, skip link, ARIA labels
19. **Performance safeguard** — FPS auto-degrades quality when dropping below threshold
20. **Binary-search frame detection** — never use `O(n)` sequential HEAD probes; the loader visibly stalls at 0% on slow servers

---

## Anti-Patterns

<!-- 이걸 하면 "아, 템플릿 돌렸구나" 느낌이 바로 난다 -->

| Anti-pattern | Problem | Fix |
|-------------|---------|-----|
| Cycling cards in a pinned section | Each card gets too little scroll time | Give each card its own section (8–10% range) |
| `Math.max` at 1.0 (pure cover) | Product clips into header/edges | Use `IMAGE_SCALE` 0.82–0.90 |
| `Math.min` (pure contain) | Visible border that doesn't match bg | Bg sampling + padded cover |
| FRAME_SPEED < 1.8 | Product animation feels sluggish | Use 1.8–2.2 |
| Hero < 20% scroll range | First impression rushes past | Allocate 20%+ to hero |
| Same animation for consecutive sections | Feels copy-pasted | Alternate 4+ types minimum |
| Wide centered grid over canvas | Obscures video, looks cluttered | Use 40% side zones with vertical lists |
| < 800vh for 6 sections | Everything overlaps or rushes | 800vh+ (~130vh per section) |
| No exit animation | Sections cut abruptly | Always set `data-exit` |
| No `prefers-reduced-motion` | Accessibility violation | CSS media query + JS fallback |
| `enterTl.play()` for entrance / `gsap.fromTo()` for counters | Time-based animation drifts out of sync with scroll. Fast scrollers see nothing; slow scrollers see motion finish before they finish reading. Counters keep climbing after user stops. Reversing scroll collides with running tweens. | Build paused timelines and call `enterTl.progress(lp / ENTER_PHASE)` from inside `ScrollTrigger.onUpdate`. Counters: compute `target * easeOutCubic(cp)` directly from scroll position and write `el.textContent` every tick — no separate tween. |
| Sequential `O(n)` HEAD requests in `detectFrameCount` | Loader stuck at 0% for seconds while detection runs (especially on `python -m http.server`, which is single-threaded and competes with priority preloads). Users assume page is broken and leave. | Binary search: exponential probe to find an upper bound, then bisect. ~10 HEAD requests for 120 frames instead of 121. |
| Counters starting at lp 0 | By the time the section is centered on screen, count-up has already finished. User reads "The Numbers" and sees only the final value — the animation moment is wasted. | Phase: `COUNT_START = 0.40` (begin once section is centered), `COUNT_END = 0.80` (settle before exit). |
| `enterTl.from(...)` without `lazy: false` | First `progress(0)` on a paused timeline can leave children in their original CSS for one tick → visible flash. | Pass `{ ...config, lazy: false }` to `from()` and `to()`, then call `enterTl.progress(0).pause()` once on construction. |
| `scrub: true` on slide / clip-reveal entrances | `scrub: true` snaps progress instantly to scroll position. Combined with a short ENTER_PHASE (~3–4% of total scroll), each scroll tick advances progress by a chunk that the eye reads as "step, step, step" rather than smooth motion. | Use `scrub: 0.5` on every ScrollTrigger. The 0.5s lerp smooths the progress curve so transforms interpolate between scroll ticks. |
| Large stagger (≥ 0.12) over a short ENTER_PHASE | The last child starts moving long after the first one finishes — visible as a chain of discrete pop-ins instead of a unified entrance. | Keep stagger:duration ratio ≤ 0.10 (e.g. duration 0.7s, stagger 0.07s). Reduce slide distance (50px not 80px) so each child's individual motion is short enough to read as a single sweep. |
| Animating `transform` on text without `will-change` / GPU layer hint | Browser repaints text raster on each tick; sub-pixel transforms quantize visibly, so sliding text "snaps" between positions. | Add `will-change: transform, opacity` and `transform: translateZ(0)` to entrance children. Forces a compositor layer so transform interpolation is GPU-smooth. |
| Dark overlay only active during stats section | When section A fades out and section B fades in, neither text block is fully visible for a moment. The raw canvas frame shows through that gap and creates a visible "line" against the body background. The discontinuity is especially obvious between two consecutive light-theme sections. | Make the overlay a *global scene veil*: ramp it in once after the hero exits and keep it on until the page ends. Set `background: var(--bg)` so its color tracks the active theme (cream during light sections, espresso during dark). Canvas frames stay continuously painted in the current scene tone. |
| Hard linear opacity ramps (`fade = 0.04`) on the scene veil / dark overlay | Short linear fades over 4% of scroll render as a near-instant edge against the much slower CSS body-background transition. The mismatch in timing curves IS the visible line. | Use a longer ramp (~10–12% of scroll) with smoothstep easing (`t*t*(3-2t)`). Match the wall-clock duration to the CSS `--theme-transition` so body bg and veil cross-fade together. |
| `--theme-transition` shorter than the veil scroll-ramp duration | Body background finishes its CSS crossfade in 0.6s while the scroll-linked veil is still ramping for another 1+ seconds. The eye reads the gap as two unrelated changes — a "line" appears where the body finishes first. | Set `--theme-transition` to ~1.2s and use the same easing curve (`cubic-bezier(0.22, 1, 0.36, 1)`) so both phases land at roughly the same time. |
| Heavy canvas vignette at low light-frame contrast | Strong vignette (e.g. 0.5 opacity dark ring at the edges) is invisible against a dark body bg but suddenly appears as a hard ring when the theme switches to light. | Use a soft vignette (~0.3 opacity at the edges, transition zone starting at 40% radius not 30%). The vignette should hint at depth, not draw a frame around the canvas. |
| Theme resolution defaults to "light" every tick (`let newTheme = "light"`) | When the user is in an inter-section gap (e.g. 50→54% between two dark sections), no section matches the loop, so `newTheme` falls back to `"light"`. The result is a visible dark→light→dark flicker every time the scroll crosses a gap between two same-theme dark sections — late in the page this reads as the page "sparkling" or "blinking". | Make theme resolution **sticky**: initialize `newTheme = activeTheme` and, when in a gap, hold the most recently entered section's theme until the next section's `enter` boundary takes over. |
| Any per-tick "section context" lookup that resets to a default each frame (theme, progress label, breadcrumb, current chapter, color, etc.) | Same root cause as the theme flicker. Inter-section gaps fall through every `if (p in section) ...` check, the local variable defaults to its initial value, and downstream UI snaps back to a "neutral" state for the duration of the gap. Visible as label blanking, theme flicker, breadcrumb jumping, etc. | **Universal fix — sticky gap resolution**: `let newX = activeX; for (sec of sortedSections) { if (in range) { newX = sec.x; break; } if (p < sec.enter) break; newX = sec.x; }` Apply this pattern to every per-tick resolver derived from section data. |

---

## Clip-Path Variations

| Effect | Start | End |
|--------|-------|-----|
| Circle expand | `circle(0% at 50% 50%)` | `circle(80% at 50% 50%)` |
| Wipe from left | `inset(0 100% 0 0)` | `inset(0 0% 0 0)` |
| Wipe from bottom | `inset(100% 0 0 0)` | `inset(0% 0 0 0)` |
| Diamond expand | `polygon(50% 0%, 50% 0%, 50% 100%, 50% 100%)` | `polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)` |
| Diagonal slice | `polygon(0 0, 0 0, 0 100%, 0 100%)` | `polygon(0 0, 100% 0, 100% 100%, 0 100%)` |

---

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| Frames not loading | Opened via `file://` or wrong path | Serve via HTTP, check frame path |
| Choppy scrolling | Low `scrub` value or too many frames | Confirm `scrub: 0.5`, cap at 300 frames |
| White flashes | Loader removed before all frames loaded | Hide loader only after full preload |
| Blurry canvas | Missing devicePixelRatio scaling | `resizeCanvas()` applies dpr |
| Lenis not working | ScrollTrigger not connected | `lenis.on("scroll", ScrollTrigger.update)` required |
| Loader stuck at 0% for several seconds | Sequential `detectFrameCount` (`O(n)` HEAD requests) racing with priority preloads on a single-threaded dev server | Use binary-search detection (see updated `detectFrameCount`). ~10 requests for ~120 frames |
| Counters static | Missing `data-value` attribute | Verify attribute + snap config |
| Counters keep counting after scroll stops, or freeze when scrolling back | Separate `gsap.fromTo()` tween decoupled from scroll position | Compute value directly from `self.progress` and write `el.textContent` on every tick (see scroll-linked `initCounters`) |
| Section appears, but the entrance animation finishes too late and user has already scrolled past the heading | Time-based `enterTl.play()` — its 1.0s duration is fixed regardless of how fast user scrolls through the section | Replace with `enterTl.progress(lp / ENTER_PHASE)` so entrance is bound to scroll position; lower `ENTER_PHASE` if it still feels slow |
| Section heading flashes original CSS for one frame before animation starts | `gsap.timeline().from()` without `lazy: false` doesn't apply the "from" state synchronously | Pass `lazy: false` and call `enterTl.progress(0).pause()` immediately after construction |
| Numbers in stats section have already settled by the time section is centered on screen | `COUNT_START = 0` makes counters race the entrance animation; both finish before user can read the labels | Phase counters: `COUNT_START ≈ 0.40`, `COUNT_END ≈ 0.80`, so count-up plays during the readable plateau |
| Visible "line" between two consecutive sections (especially same-theme) | In the brief gap between section A's exit and section B's entrance, the raw canvas frame shows through and contrasts hard against the body background. Looks like a horizontal line cutting across the page during scroll. | Use a global scene veil (`#dark-overlay` repurposed) with `background: var(--bg)` so it tracks the theme. Ramp it on once after the hero (~0.04 → 0.16 of total scroll) with smoothstep easing, then keep it at ~0.78 opacity through the end. |
| Hard ring/halo around canvas appears when theme switches | Canvas vignette opacity too high (0.4–0.5) and inner radius too small (≤30%). Invisible against dark frames, jumps out against light theme. | Lower vignette to ~0.3 opacity and start the transparent zone at 40% radius. Vignette should suggest depth, not draw a border. |
| Page "blinks" or "sparkles" in the back half — bg/text colors flash light then dark repeatedly as user scrolls through dark-themed sections | `initThemeTransitions` resets `newTheme = "light"` every tick. In the gap between two dark sections, no `data-theme` matches and the resolved theme falls back to light for the duration of the gap, then snaps back to dark when the next section enters. With `--theme-transition: 1.2s` the body bg never finishes a full crossfade, so each gap reads as a flash. | Sticky theme: initialize `newTheme = activeTheme` and, in a gap, hold the most recently entered section's theme. See the updated `initThemeTransitions` for the gap-resolution loop. |
| Right-side progress indicator label disappears between sections | `initProgressIndicator` resets `label = ""` every tick. The label is only set when the scroll is inside a section's enter–leave range, so any inter-section gap blanks it out. Users see a working "001 / The Bean" label that vanishes mid-scroll, then reappears as "002 / The Grind". | Same sticky-gap pattern as theme: hold the previous section's label through gaps. See the updated `initProgressIndicator`. |
| Mobile memory crash | Too many frames or resolution too high | Cap at 150 frames, 1280px wide |
| Cursor visible on mobile | Missing touch device check | Auto-handled by `initCustomCursor()` |
| Theme not transitioning | Missing `data-theme` attribute | Add `data-theme="light/dark"` to sections |
| FPS dropping hard | Frames too large or too many layers | Enable perf monitor, auto-adjusts quality |

---

## Network Optimization (Optional)

The base engine already does a lot for first-load (AVIF format, priority preload, two-phase fetch, FPS-driven quality). These optional layers help when frames are heavy, when many users revisit, or when the project must hit strict Core Web Vitals budgets.

### A. Service Worker — cache frames for revisits

<!-- 한 번 받은 프레임을 다시 받게 하지 마라. 재방문 LCP가 두 배 이상 좋아진다 -->

For sites users return to (portfolios, brand microsites, product pages), a Service Worker turns the second visit into an instant load. Frames are immutable assets — perfect cache targets.

Create `sw.js` at the site root:

```js
// sw.js — cache-first strategy for frames, network-first for HTML/CSS/JS
const VERSION = "v1";  // bump this when frames change to invalidate the cache
const FRAME_CACHE = `frames-${VERSION}`;

self.addEventListener("install", (e) => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  // Drop old frame caches when VERSION changes
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k.startsWith("frames-") && k !== FRAME_CACHE)
            .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Only cache frame assets — let everything else hit the network
  if (!url.pathname.startsWith("/frames/")) return;

  e.respondWith(
    caches.open(FRAME_CACHE).then(async (cache) => {
      const hit = await cache.match(e.request);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    })
  );
});
```

Register in `index.html` (after the engine script):

```html
<script>
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js"));
  }
</script>
```

**Cache invalidation rule:** when you re-extract frames (different video, different fps), bump `VERSION` in `sw.js`. Old frames get evicted on next activation.

### B. HTTP caching headers (server-side, equivalent for static hosts)

If a Service Worker is overkill, a CDN or static host can do most of the same work via response headers. Frames are content-addressed by name and never mutate within a deploy, so:

```
Cache-Control: public, max-age=31536000, immutable
```

Set this on `frames/*.{avif,webp}`. On Netlify/Vercel/Cloudflare Pages, configure via `_headers`, `vercel.json`, or `_routes.json` respectively.

### C. CDN delivery

Frame bytes scale linearly with users — push them off the origin. Any static host (Cloudflare R2 + Workers, Vercel Edge Network, Netlify CDN, S3 + CloudFront) is fine since frames are immutable. Co-locate frames with HTML to avoid extra DNS lookups.

### D. Sprite sheet (advanced, opt-in)

Combining many frames into one large image trades **HTTP request count** for **single-decode latency**. Useful when:
- Total frames < 100 (otherwise sheet becomes too large for mobile GPUs to decode)
- HTTP/1.1 only (with HTTP/2/3 multiplexing, individual frames are usually faster)
- You can guarantee `image-rendering` doesn't introduce blur

Generation:

```bash
# 10x10 grid of 200px-wide thumbnails
ffmpeg -i "<VIDEO_PATH>" -vf "fps=<FPS>,scale=200:-1,tile=10x10" sprite.webp
```

Rendering swaps `drawImage(img, 0, 0)` for `drawImage(sheet, srcX, srcY, w, h, 0, 0, w, h)` with `srcX/srcY` derived from frame index. **Skip this unless you've measured a clear win** — the base architecture is already fast for most cases.

---

## Phase 5 — Testing & Validation

### Functional checks

1. Serve locally: `npx serve .` or `python3 -m http.server 8000`
2. Full scroll test:
   - [ ] Smooth scroll active (Lenis)
   - [ ] Frame playback synced to scroll
   - [ ] Each section has a DIFFERENT enter animation
   - [ ] Exit animations fire on leave
   - [ ] Marquee text slides horizontally
   - [ ] Counters count up from 0
   - [ ] Dark overlay fades in/out
   - [ ] Theme transitions (light↔dark)
   - [ ] CTA section persists at end
   - [ ] Hero → canvas circle-wipe transition
3. Responsive: verify center alignment + backdrop overlay below 768px
4. Accessibility: enable `prefers-reduced-motion`, confirm all animations disabled
5. Keyboard: arrow keys / j/k navigate between sections
6. Performance: set `CONFIG.enablePerfMonitor = true`, verify FPS and auto-adjustment

### Quality gate — Lighthouse / Core Web Vitals

<!-- 측정 안 하면 production-grade 라고 말할 수 없다 -->

Before shipping, run Lighthouse (Chrome DevTools → Lighthouse, or `npx lighthouse <url> --view`) and verify against these targets. Mobile profile, Slow 4G throttling.

| Metric | Target | Why it matters here |
|--------|--------|----------------------|
| **LCP** (Largest Contentful Paint) | **< 2.5s** | Hero heading or first frame must paint fast — `<link rel="preload">` on priority frames is what gets you here |
| **CLS** (Cumulative Layout Shift) | **< 0.1** | Loader → canvas swap should not shift content; canvas is `position: fixed` |
| **INP** (Interaction to Next Paint) | **< 200ms** | Scroll event handlers must stay light; FPS monitor is the canary |
| **FCP** (First Contentful Paint) | **< 1.8s** | Loader text/bar should show almost immediately |
| **TBT** (Total Blocking Time) | **< 200ms** | GSAP/Lenis init must not block the main thread; defer if needed |
| **Lighthouse Performance score** | **≥ 85** mobile, **≥ 95** desktop | Below this means something regressed |
| **Accessibility score** | **= 100** | Skip link, ARIA labels, reduced-motion are already wired — verify they actually pass |

**If LCP fails:** check that priority preload tags match the actual frame filenames, and that the loader UI element (the visible LCP candidate) renders without waiting on JS.

**If CLS fails:** look for fonts swapping in late (use `font-display: swap` + reserve heading space), or canvas resizing after first paint.

**If INP fails:** profile the scroll handler — usually a `drawFrame` doing too much per tick, or a parallax layer recalculating layout. The `CONFIG.enablePerfMonitor` overlay is the first stop.
