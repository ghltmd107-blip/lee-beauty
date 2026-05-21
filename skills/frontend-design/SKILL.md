---
name: frontend-design
description: Create distinctive, production-grade frontend interfaces with high design quality. Generates creative, polished code that avoids generic AI aesthetics. Covers typography systems, color architecture, spatial composition, motion choreography, responsive strategy, accessibility, and performance. Pairs with the `cinematic-scroll-engine` skill — when the user wants a scroll-driven video site, invoke both skills together: this one decides the design language, `cinematic-scroll-engine` builds the runtime.
---

This skill guides creation of distinctive, production-grade frontend interfaces that avoid generic "AI slop" aesthetics. Implement real working code with exceptional attention to aesthetic details and creative choices.

The user provides frontend requirements: a component, page, application, or interface to build. They may include context about the purpose, audience, or technical constraints.

> **Companion skill:** For scroll-driven cinematic websites built from a video file, this skill is designed to be invoked **alongside `cinematic-scroll-engine`**. This skill defines the visual language (type, color, layout, motion intent); `cinematic-scroll-engine` provides the frame-extraction → Canvas → GSAP/Lenis runtime. The [Scroll-Driven Website Design Addendum](#scroll-driven-website-design-addendum) below applies whenever they are paired.

---

## Design Thinking

Before writing a single line of code, answer these questions and commit to a direction:

1. **Purpose** — What problem does this interface solve? Who uses it, and under what conditions (rushed commute, focused work session, casual browsing)?
2. **Tone** — Pick a strong aesthetic pole. Don't hedge between two. Examples (use for inspiration, then design something true to the context):
   - Brutally minimal — white space IS the design, every pixel earns its place
   - Maximalist chaos — layered, overlapping, dense, noisy, alive
   - Retro-futuristic — CRT glow, monospaced type, phosphor green
   - Organic/natural — rounded shapes, earth tones, hand-drawn textures
   - Luxury/refined — restrained palette, generous spacing, serif elegance
   - Playful/toy-like — bouncy easing, saturated color, rounded everything
   - Editorial/magazine — grid-based, typographic hierarchy, pull quotes
   - Brutalist/raw — system fonts at massive sizes, raw borders, no polish
   - Art deco/geometric — symmetry, gold accents, decorative borders
   - Industrial/utilitarian — exposed structure, monospaced data, dark UI
   <!-- 톤 못 정하면 나머지 다 헛수고다 -->
3. **Constraints** — Framework requirements, performance budget, accessibility level, browser support
4. **Differentiator** — What single thing will someone remember 24 hours later? If you can't name it, the design isn't distinctive enough

**CRITICAL**: A clear direction executed with precision always beats a safe direction executed perfectly. Bold maximalism and refined minimalism both work — the enemy is indecision.

Then implement working code (HTML/CSS/JS, React, Vue, Svelte, etc.) that is:
- Production-grade and fully functional
- Visually striking — someone should pause and look twice
- Cohesive — every detail reinforces the aesthetic direction
- Meticulously refined — spacing, alignment, color, and type all feel intentional

---

## Typography System

<!-- 폰트 잘못 고르면 나머지를 아무리 잘해도 "그냥 그런" 결과가 나온다 -->

### Font Selection

**NEVER** default to these overused fonts: Inter, Roboto, Arial, system-ui, Open Sans, Lato, Montserrat, Poppins. These are the hallmark of AI-generated design.

Also avoid converging on the same "distinctive" fonts across generations — Space Grotesk, Clash Display, Cabinet Grotesk all became generic through overuse.

Instead, select fonts that match the specific project tone:

| Tone | Display Font Direction | Body Font Direction |
|------|----------------------|-------------------|
| Luxury | High-contrast serif (Cormorant, Playfair, Noto Serif Display) | Clean humanist sans (Source Sans, Libre Franklin) |
| Editorial | Strong serif or slab (Fraunces, Bitter, Zilla Slab) | Readable serif (Literata, Crimson Pro) |
| Tech/Modern | Geometric sans with personality (Outfit, Syne, General Sans) | Neutral but distinct (DM Sans, Plus Jakarta Sans) |
| Brutalist | Monospaced or industrial (JetBrains Mono, IBM Plex Mono, Azeret Mono) | Same family or system mono |
| Playful | Rounded or quirky (Fredoka, Comfortaa, Baloo 2) | Friendly sans (Nunito, Quicksand) |
| Organic | Humanist with warmth (Lora, Merriweather, Vollkorn) | Soft sans (Karla, Hind) |

**Pairing rule**: contrast in personality, harmony in quality. A decorative display font needs a quiet body font. Two loud fonts fight.

### Type Scale & Hierarchy

Apply a consistent ratio. Recommended: `1.25` (major third) or `1.333` (perfect fourth).

```css
/* Major third scale — 한 단계 올라갈 때마다 x1.25 */
--text-xs: 0.64rem;    /* captions, meta */
--text-sm: 0.8rem;     /* labels, small body */
--text-base: 1rem;     /* body text */
--text-lg: 1.25rem;    /* lead paragraphs */
--text-xl: 1.563rem;   /* sub-headings */
--text-2xl: 1.953rem;  /* section headings */
--text-3xl: 2.441rem;  /* page headings */
--text-4xl: 3.052rem;  /* display headings */
--text-hero: clamp(3rem, 10vw, 8rem);  /* hero — fluid */
```

### Type Details That Separate Good from Great

- **Line height**: headings 0.9–1.1, body 1.5–1.7. Never use a single line-height for both
- **Letter spacing**: large headings get negative tracking (-0.02 to -0.04em), small text gets positive (0.02–0.15em)
- **Font weight contrast**: use at minimum 3 distinct weights (e.g., 400 body, 600 sub-head, 800 heading)
- **Measure (line length)**: 45–75 characters for body text. Use `max-width` in `ch` units
- **Optical alignment**: large text often needs `padding-left` tweaks to visually align with body text below it
- **`font-variant-numeric: tabular-nums`** for any numbers that align in columns (tables, stats, prices)
- **`text-wrap: balance`** on headings to avoid orphan words

---

## Color Architecture

<!-- 색감 좋은 거 하나 고르는 게 아니라, 체계를 깔아야 한다 -->

### Token Structure

**The hex values below are structural examples only.** Every project must define its own palette from scratch based on the chosen tone and context. Do not copy these colors — design new ones.

```css
:root {
  /* Semantic tokens — reference scale tokens, used in components */
  --color-bg: var(--neutral-50);
  --color-bg-elevated: var(--neutral-0);
  --color-bg-inverse: var(--neutral-900);
  --color-text: var(--neutral-900);
  --color-text-secondary: var(--neutral-500);
  --color-text-inverse: var(--neutral-50);
  --color-accent: var(--brand-500);
  --color-accent-hover: var(--brand-600);
  --color-border: var(--neutral-200);

  /* Scale tokens — EXAMPLE VALUES, replace entirely per project */
  --neutral-0: #ffffff;
  --neutral-50: #______;   /* lightest bg — warm-tint recommended */
  --neutral-100: #______;
  --neutral-200: #______;
  --neutral-500: #______;  /* secondary text — ensure 4.5:1 contrast */
  --neutral-700: #______;
  --neutral-900: #______;  /* primary text / inverse bg */

  --brand-400: #______;    /* accent light */
  --brand-500: #______;    /* accent base */
  --brand-600: #______;    /* accent hover/active */
}
```

### Color Principles

1. **Dominant + accent** beats evenly distributed. One color should own 60%+ of the visual weight, accent under 10%
2. **Warm neutrals** (slightly tinted grays) always look more designed than pure `#000`/`#fff`/`#888`
3. **Never use pure gray for important text** — `#999` on white has insufficient contrast AND looks lifeless. Use `#666` minimum for body, `#333` for headings
4. **Dark mode is not inversion** — it needs its own palette. Dark backgrounds should be warm dark (`#1a1816`) not dead black (`#000`). Reduce text to 87% opacity equivalent, not pure white
5. **Accent scarcity** — the accent color gains power from rarity. If everything is accented, nothing is

### Color Transitions Between Sections

For scroll-driven or multi-section pages, design color zones:

```css
/* 같은 색 배경이 계속 이어지면 스크롤할 이유가 없어 보인다 */
[data-theme="light"] { --color-bg: var(--neutral-50); --color-text: var(--neutral-900); }
[data-theme="dark"]  { --color-bg: var(--neutral-900); --color-text: var(--neutral-50); }
[data-theme="accent"]{ --color-bg: var(--brand-500); --color-text: var(--neutral-0); }
```

Transitions between zones should be smooth (0.4–0.8s `cubic-bezier(0.22, 1, 0.36, 1)`), driven by JS scroll position, not CSS hover.

---

## Spatial Composition

### Layout Principles

- **Asymmetry is interesting**: perfectly centered everything is the AI default. Offset grids, uneven columns, and intentional imbalance create tension
- **Negative space is design**: generous padding communicates confidence. Cramped layouts look amateur regardless of visual quality
- **Grid-breaking elements** create hierarchy: one element that breaks the grid (oversized heading, bleeding image, rotated element) anchors the whole composition
- **Overlap creates depth**: elements that slightly overlap their neighbors (via negative margin or absolute positioning) feel layered and intentional
- **Diagonal flow**: human eyes follow diagonal lines. Staggered or slanted arrangements guide attention better than strict horizontal rows

### Spacing System

Use a consistent spatial scale. Recommended base: `0.25rem` (4px) increments:

```css
--space-1: 0.25rem;   /* 4px — tight gaps */
--space-2: 0.5rem;    /* 8px */
--space-3: 0.75rem;   /* 12px */
--space-4: 1rem;      /* 16px — default gap */
--space-6: 1.5rem;    /* 24px */
--space-8: 2rem;      /* 32px */
--space-12: 3rem;     /* 48px */
--space-16: 4rem;     /* 64px — section gap */
--space-24: 6rem;     /* 96px */
--space-32: 8rem;     /* 128px — major section gap */
```

**Rule**: component internal spacing uses small values (1–6). Section separation uses large values (16–32). The ratio between them creates visual rhythm.

### Container Strategy

```css
/* 기본은 가두되, 터뜨릴 건 터뜨릴 수 있게 */
.container      { max-width: 1200px; margin-inline: auto; padding-inline: clamp(1rem, 5vw, 3rem); }
.container-sm   { max-width: 720px; margin-inline: auto; padding-inline: clamp(1rem, 5vw, 3rem); }
.container-wide { max-width: 1440px; margin-inline: auto; padding-inline: clamp(1rem, 5vw, 3rem); }
.full-bleed     { width: 100vw; margin-left: calc(-50vw + 50%); }
```

---

## Motion & Animation

<!-- 움직임은 양념이지 메인 디쉬가 아니다. 과하면 오히려 산만해진다 -->

### Motion Principles

1. **One hero moment per page** — a well-orchestrated page load with staggered reveals creates more delight than scattered micro-interactions everywhere
2. **Stagger is choreography** — elements entering 0.06–0.12s apart feel orchestrated. Simultaneous entrance feels like a bug
3. **Exit matters as much as entrance** — abrupt disappearance breaks the illusion. Always define how things leave
4. **Easing communicates intent**:
   - `ease-out` / `power3.out` — elements arriving (decelerating into position)
   - `ease-in` / `power2.in` — elements departing (accelerating away)
   - `ease-in-out` / `power2.inOut` — elements transforming in place
   - `linear` — only for continuous motion (progress bars, marquees)
   - `elastic.out` — playful, bouncy arrival (use sparingly)
5. **Duration guidelines**: micro-interactions 0.15–0.3s, section transitions 0.6–1.2s, page transitions 0.3–0.5s. Anything over 1.5s feels sluggish
6. **`will-change` and `transform`** — animate only `transform` and `opacity` for 60fps. Reserve `will-change` for elements that actually animate, not everything

### CSS vs JS Animation Decision

| Use CSS when | Use JS (GSAP/Motion) when |
|-------------|--------------------------|
| Hover/focus states | Scroll-linked animation |
| Simple transitions (opacity, transform) | Complex choreography with stagger |
| Loading spinners, continuous loops | Sequenced timeline with callbacks |
| `@keyframes` for self-contained cycles | Dynamic values based on scroll position |
| The animation doesn't need scroll coordination | Anything that needs scrub/progress control |

### Stagger Pattern (GSAP)

```js
// 이렇게 살짝 시차를 주면 "연출했다" 느낌이 난다
gsap.from(elements, {
  y: 40, opacity: 0,
  stagger: 0.08,       // 0.06–0.12 feels choreographed
  duration: 0.7,
  ease: "power3.out",
});

// stagger 없으면 한꺼번에 "팍" 나타나서 싸구려 느낌
gsap.from(elements, { y: 40, opacity: 0, duration: 0.7 }); // no stagger
```

### Scroll-Triggered Entry Sequence

For content sections, always stagger children in this order:
1. Section label (smallest, first — primes the reader)
2. Heading (largest, draws focus)
3. Body text (content delivery)
4. CTA / interactive element (action moment)

Never reveal all children simultaneously.

---

## Backgrounds & Visual Depth

### Beyond Solid Colors

Flat solid backgrounds are the AI default. Create atmosphere:

| Technique | Implementation | Best For |
|-----------|---------------|----------|
| Subtle gradient mesh | Radial gradients layered with blend modes | Hero backgrounds, ambient mood |
| Noise/grain overlay | `background-image` with SVG noise or CSS `filter: contrast() brightness()` | Texture, analog feel |
| Geometric pattern | CSS `repeating-linear-gradient` or SVG pattern | Brutalist, art deco |
| Dot grid | `radial-gradient` with `background-size` | Tech, blueprint, structured |
| Layered transparency | Multiple `::before`/`::after` with gradients at varying opacity | Depth, parallax effect |

```css
/* 노이즈 한 꼬집이면 밋밋한 배경이 확 살아난다 */
.grain::after {
  content: "";
  position: fixed; inset: 0; z-index: 9999;
  pointer-events: none;
  opacity: 0.03;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}
```

### Shadow System

```css
/* 그림자도 체계가 있어야지, 매번 눈대중으로 넣으면 들쑥날쑥해진다 */
--shadow-sm: 0 1px 2px rgba(0,0,0,0.05);
--shadow-md: 0 4px 12px rgba(0,0,0,0.08);
--shadow-lg: 0 12px 32px rgba(0,0,0,0.12);
--shadow-xl: 0 24px 64px rgba(0,0,0,0.16);

/* 브랜드 컬러를 그림자에 섞으면 단순 검정 그림자보다 훨씬 고급스럽다 */
--shadow-accent: 0 8px 24px color-mix(in srgb, var(--color-accent) 25%, transparent);
```

Never use `box-shadow` with pure black at high opacity. Tinted shadows (using the element's own color at low opacity) look far more natural.

---

## Component Patterns

### Buttons

```css
/* 버튼 하나 보면 그 사이트 퀄리티가 보인다 */
.btn {
  display: inline-flex; align-items: center; gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border: none; border-radius: 2px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}
.btn:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}
.btn:active { transform: translateY(0); }
```

**Button anti-patterns**:
- Border-radius > 8px on rectangular buttons (looks like a toy unless that's the intent)
- Gradient fills (2015 aesthetic)
- Too many button variants on one page (pick primary + ghost, max 3 styles)

### Cards (When Appropriate)

<!-- 카드 남발 = Pinterest 짝퉁. 진짜 필요한 데만 쓸 것 -->

Cards are appropriate for: product grids, dashboard widgets, selectable items.
Cards are NOT appropriate for: scroll-driven content sections, text-heavy editorial layouts, single-feature showcases.

When using cards:
- **No glassmorphism** unless the design explicitly calls for it (frosted glass is the #1 AI aesthetic cliche)
- Prefer subtle border (`1px solid var(--color-border)`) over shadow for flat designs
- Hover effect: one property change, not three simultaneously
- Consistent internal spacing using the spacing scale

### Form Elements

```css
/* input이 못생기면 아무리 예쁜 페이지도 싸구려로 보인다 */
input, textarea, select {
  font-family: inherit; font-size: var(--text-base);
  padding: 0.75rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: 2px;
  background: var(--color-bg-elevated);
  color: var(--color-text);
  transition: border-color 0.2s;
}
input:focus, textarea:focus, select:focus {
  outline: none;
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-accent) 10%, transparent);
}
```

---

## Responsive Strategy

<!-- "모바일에서 안 깨지면 됐지" 마인드가 제일 위험하다 -->

### Breakpoint System

```css
/* Mobile-first breakpoints */
/* sm: 640px — large phones landscape */
/* md: 768px — tablets */
/* lg: 1024px — small laptops */
/* xl: 1280px — desktops */
/* 2xl: 1536px — large screens */
```

### Fluid Typography

```css
/* 미디어쿼리로 사이즈 하드코딩하면 경계에서 "뚝" 바뀐다. clamp가 답 */
.hero-heading {
  font-size: clamp(2.5rem, 8vw + 1rem, 10rem);
  /* min: 2.5rem on smallest screens */
  /* preferred: scales with viewport */
  /* max: 10rem cap on largest screens */
}
```

### Mobile Considerations

- **Touch targets**: minimum 44x44px. No exceptions
- **Thumb zone**: primary actions in bottom 60% of screen on mobile
- **Horizontal scroll**: intentional only (carousels, code blocks). Accidental horizontal scroll is a critical bug
- **Font size**: never below 16px for body text on mobile (prevents iOS zoom on input focus too)
- **Reduced motion**: respect `prefers-reduced-motion`. Complex animations should simplify or disable entirely

### Container Queries (Modern Approach)

```css
/* 뷰포트 말고 부모 기준으로 반응하니까 어디 갖다 놔도 알아서 맞는다 */
.card-grid { container-type: inline-size; }

@container (min-width: 600px) {
  .card { grid-template-columns: 200px 1fr; }
}
```

---

## Accessibility Baseline

Every interface must meet these minimums. This is not optional.

1. **Color contrast**: 4.5:1 for body text, 3:1 for large text (18px+ bold or 24px+ regular). Use browser DevTools contrast checker
2. **Focus indicators**: visible focus ring on all interactive elements. Never `outline: none` without a replacement
3. **Semantic HTML**: use `<button>` for actions, `<a>` for navigation, `<nav>`, `<main>`, `<article>`, `<aside>`. Div soup with click handlers is an accessibility failure
4. **Alt text**: every `<img>` gets descriptive alt text. Decorative images get `alt=""`
5. **Keyboard navigation**: full tab-order through all interactive elements. Skip-to-content link for content-heavy pages
6. **ARIA only when HTML can't**: native HTML semantics first. ARIA as enhancement, not replacement
7. **`prefers-reduced-motion`**: all animations must respect this. Provide a static fallback
8. **`prefers-color-scheme`**: if offering dark mode, respect system preference as default
9. **Form labels**: every input must have an associated `<label>`. Placeholder text is not a label

---

## Performance Guardrails

1. **Font loading**: `font-display: swap` always. Preconnect to font CDN. Subset if possible. Max 2 font families, 3–4 weights total
2. **Image optimization**: WebP/AVIF with `<picture>` fallback. Lazy-load below-fold images with `loading="lazy"`. Size images to actual display dimensions, not original file size
3. **CSS**: prefer `transform` and `opacity` for animations — they don't trigger layout or paint. Avoid animating `width`, `height`, `top`, `left`, `margin`, `padding`
4. **JavaScript**: defer non-critical scripts. Keep main bundle under 100KB gzipped. Avoid layout thrashing (batch DOM reads, then writes)
5. **Web fonts**: if using Google Fonts, add `&display=swap` and `<link rel="preconnect">`. For critical text, consider `font-display: optional` to avoid layout shift entirely
6. **Critical CSS**: inline above-the-fold styles if LCP matters. Rest can load async

---

## Scroll-Driven Website Design Addendum

When this skill is invoked alongside the **`cinematic-scroll-engine`** skill (which handles ffmpeg frame extraction, Canvas rendering, two-phase preload, and adaptive performance), apply these additional rules on top of everything above. Division of responsibility:

- **`frontend-design` (this skill)** — visual language: typography choice, color zones, layout alternation, motion intent, anti-patterns
- **`cinematic-scroll-engine`** — runtime: frame pipeline, scroll engine, data-attribute API, performance safeguards

The two skills are co-designed; do not implement scroll-driven video sites with only one of them.

### Typography as Architecture

- Hero headings: **6rem minimum**, tight line-height (0.9–1.0), weight 700–800
- Section headings: **3rem minimum**, weight 600–700
- Marquee text: **10–15vw**, uppercase, letter-spaced (0.05–0.1em)
- Section labels: 0.7rem, uppercase, letter-spacing 0.15em+, muted color — like "001 / Features"
- Type hierarchy replaces containers. Size, weight, and color ARE the structure

### No Cards, No Boxes

<!-- 카드 깔면 그 순간 그냥 홈페이지가 된다. 스크롤 사이트에선 텍스트가 직접 서야 한다 -->

- **NEVER** use glassmorphism cards, frosted glass, or visible containers around text on scroll sites
- Text sits directly on the background — clean, confident, editorial
- Readability comes from: font weight (600+), subtle text-shadow if needed, and ensuring video frames have clean backgrounds at text scroll points
- The only acceptable "container" is generous padding on the section itself

### Color Zone Choreography

Background color must shift between sections. Define zones:

```css
/* EXAMPLE structure only — derive actual values from project palette */
--bg-light: /* warm light tone */;
--bg-dark: /* warm dark tone, not pure #000 */;
--bg-accent: var(--brand-500);
--text-on-light: /* high-contrast dark */;
--text-on-dark: /* high-contrast light, not pure #fff */;
```

Text color inverts automatically per zone. Transitions driven by GSAP ScrollTrigger, never CSS-only.

### Layout Alternation

Every scroll-driven page needs at minimum 3 layout patterns:

1. **Left-aligned** — text left, product/canvas center-right
2. **Right-aligned** — text right, product/canvas center-left
3. **Full-width** — marquee text, stats row, or dark-overlay center text (the ONLY exception to side-alignment)

**Never** use the same layout for consecutive sections.

### Stats & Numbers

- Display at **4rem+** font size, `tabular-nums`
- Numbers MUST count up via GSAP (never static)
- Suffix element for units (x, M, %, hrs) at smaller size
- Labels below: small caps or uppercase, muted, letter-spaced

---

## Anti-Pattern Checklist

Before delivering any frontend, verify none of these are present:

| Anti-Pattern | Why It's Bad | Fix |
|-------------|-------------|-----|
| Inter/Roboto/system-ui for display text | Screams "AI generated" or "developer did the design" | Choose a distinctive display font that matches the tone |
| Purple gradient on white | The #1 most cliched AI color scheme | Pick a palette derived from context, not defaults |
| Equal padding everywhere | Looks undesigned, no rhythm | Use spacing scale with clear section vs component distinction |
| `border-radius: 9999px` on everything | Bubbly aesthetic works rarely, looks lazy usually | Match radius to tone: 0–2px sharp, 4–8px friendly, full-round only if intentional |
| Animating 5 properties simultaneously | Chaotic, janky, overwhelming | One property per interaction, two max |
| Cards for everything | Pinterest clone aesthetic | Use cards only for grids/selectable items, not content sections |
| Static numbers in stats sections | Missed opportunity for delight | GSAP count-up animation |
| Same animation repeated everywhere | Feels procedural, not designed | Vary entrance types, stagger amounts, directions |
| No hover/focus states | Interactive elements feel dead | Every clickable element needs visual feedback |
| `opacity: 0.5` for "secondary" text | Text becomes unreadable | Use proper secondary color token with adequate contrast |
| Centered layout for every section | Monotonous, no visual tension | Alternate alignments, use asymmetry |
| Multiple font sizes without scale | Arbitrary sizing looks random | Apply consistent type scale ratio |

---

## Quality Checklist

Before considering any frontend work complete:

- [ ] Font pairing is distinctive and appropriate for the tone
- [ ] Type scale is consistent (every size maps to a token)
- [ ] Color palette uses warm neutrals, not pure gray
- [ ] Accent color used sparingly (< 10% of visual weight)
- [ ] Spacing follows a consistent scale (no magic numbers)
- [ ] At least one element breaks the grid intentionally
- [ ] Staggered entrance animations on page load or scroll
- [ ] All interactive elements have hover + focus states
- [ ] `prefers-reduced-motion` respected
- [ ] Color contrast meets WCAG AA (4.5:1 body, 3:1 large)
- [ ] Touch targets ≥ 44x44px on mobile
- [ ] No horizontal scroll (unless intentional)
- [ ] Body text measure ≤ 75 characters
- [ ] Font loading uses `display: swap` with preconnect
- [ ] Animations use `transform`/`opacity` only (60fps)
- [ ] Design is memorable — there is a clear differentiator

Remember: Claude is capable of extraordinary creative work. Don't hold back. Show what can truly be created when committing fully to a distinctive vision.
