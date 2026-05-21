(function () {
  "use strict";

  /* ═══════════════════════════════════════════════════════
     LEE JIEUN BEAUTY — Scene Overlay Engine
     Ink Cartography Aesthetic
     Vanilla JS, ~300 lines, no external libs required
     ═══════════════════════════════════════════════════════ */

  const CONFIG = {
    framePathFn: (i) =>
      `assets/frames/scene-10-frameflow-beauty/frame_${String(i).padStart(4, "0")}.webp`,
    frameCount:    450,   // 0 – 449 (15s × 30fps)
    videoDuration: 15.0,  // seconds
    fps:           30,
    priorityCount: 12,    // frames to load before hiding loader
  };

  /* ─── DOM refs ─── */
  const $ = (s) => document.querySelector(s);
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
  const endingMicro = $("#ending-micro");

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile      = window.matchMedia("(max-width: 768px)").matches;


  /* ═══════════════════════════════════════════════════════
     FRAME PRELOADER — two-phase (priority + rest)
     ═══════════════════════════════════════════════════════ */

  const frames = new Array(CONFIG.frameCount);
  let currentFrame = -1;
  let bgColor = "#1a1310"; // fallback: deep warm dark

  function loadImage(i) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload  = () => { frames[i] = img; resolve(); };
      img.onerror = () => resolve(); // graceful fail
      img.src = CONFIG.framePathFn(i);
    });
  }

  let loadedCount = 0;
  function onOneLoaded() {
    loadedCount++;
    const pct = Math.round((loadedCount / CONFIG.frameCount) * 100);
    loaderBar.style.width = pct + "%";
    loaderPct.textContent = pct + "%";
  }

  async function preloadFrames() {
    const total = CONFIG.frameCount;

    // Phase 1: priority frames — fast first paint
    const priorityWork = [];
    for (let i = 0; i < CONFIG.priorityCount; i++) {
      priorityWork.push(loadImage(i).then(onOneLoaded));
    }
    await Promise.all(priorityWork);

    // First paint
    resizeCanvas();
    if (frames[0]) {
      bgColor = sampleBgColor(frames[0]);
      drawFrame(0);
    }

    // Phase 2: rest of frames in background
    const restWork = [];
    for (let i = CONFIG.priorityCount; i < total; i++) {
      restWork.push(loadImage(i).then(onOneLoaded));
    }
    await Promise.all(restWork);

    // Fade out loader
    loader.style.opacity = "0";
    loader.style.transition = "opacity 0.8s cubic-bezier(0.22, 1, 0.36, 1)";
    setTimeout(() => { loader.style.display = "none"; }, 850);

    bootEngine();
  }


  /* ═══════════════════════════════════════════════════════
     CANVAS RENDERER — cover-fit (full bleed)
     ═══════════════════════════════════════════════════════ */

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width  = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width  = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawFrame(i) {
    const img = frames[i];
    if (!img) return;
    const cw = window.innerWidth;
    const ch = window.innerHeight;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    // Cover: fill viewport, no padding
    const scale = Math.max(cw / iw, ch / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
  }

  function sampleBgColor(img) {
    try {
      const sc   = document.createElement("canvas");
      const sCtx = sc.getContext("2d");
      sc.width  = img.naturalWidth;
      sc.height = img.naturalHeight;
      sCtx.drawImage(img, 0, 0);
      const w = img.naturalWidth, h = img.naturalHeight;
      const corners = [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]];
      let r = 0, g = 0, b = 0;
      corners.forEach(([x, y]) => {
        const d = sCtx.getImageData(x, y, 1, 1).data;
        r += d[0]; g += d[1]; b += d[2];
      });
      return `rgb(${Math.round(r/4)},${Math.round(g/4)},${Math.round(b/4)})`;
    } catch (_) {
      return "#1a1310";
    }
  }


  /* ═══════════════════════════════════════════════════════
     SECTION PROGRESS → VIDEO TIME
     ═══════════════════════════════════════════════════════ */

  function getSectionProgress() {
    const sectionTop  = section.offsetTop;
    const totalScroll = section.offsetHeight - window.innerHeight;
    if (totalScroll <= 0) return 0;
    const scrolled = Math.max(0, window.scrollY - sectionTop);
    return Math.max(0, Math.min(1, scrolled / totalScroll));
  }


  /* ═══════════════════════════════════════════════════════
     PHASE LABEL CUE LIST
     ═══════════════════════════════════════════════════════ */

  const PHASES = [
    { until: 0.8,       text: "ATELIER",         emphasis: false },
    { until: 1.5,       text: "OPENING",          emphasis: false },
    { until: 3.0,       text: "ALIGNMENT",        emphasis: true  },
    { until: 5.0,       text: "EYEBROW",          emphasis: true  },
    { until: 7.0,       text: "HAIRLINE",         emphasis: true  },
    { until: 9.0,       text: "MAPPING",          emphasis: false },
    { until: 11.0,      text: "PRIVATE CARE",     emphasis: true  },
    { until: 13.0,      text: "PHILOSOPHY",       emphasis: false },
    { until: Infinity,  text: "RESERVATION",      emphasis: true  },
  ];

  let lastPhaseText = "";

  function updatePhaseLabel(t) {
    let phase = PHASES[PHASES.length - 1];
    for (const p of PHASES) {
      if (t < p.until) { phase = p; break; }
    }
    if (phase.text !== lastPhaseText) {
      lastPhaseText = phase.text;
      phaseText.style.opacity = "0";
      phaseText.style.transform = "translateY(4px)";
      setTimeout(() => {
        phaseText.textContent = phase.text;
        phaseText.style.opacity = "";
        phaseText.style.transform = "";
        phaseText.style.transition = "opacity 0.5s, transform 0.5s";
      }, 200);
    }
    phaseLabel.classList.toggle("is-emphasis", phase.emphasis);
  }


  /* ═══════════════════════════════════════════════════════
     OVERLAY SCHEDULE
     Each item: { id, in, out, apply, fadeIn, fadeOut }
     in / out = videoTime in seconds
     ═══════════════════════════════════════════════════════ */

  const SCHEDULE_DESKTOP = [
    // [0.0–1.5] Brand intro
    { id: "card-brand",    in: 0.0,  out: 1.5,  apply: "brand",        fadeIn: 0.6,  fadeOut: 0.5 },

    // [1.5–3.0] Target marker
    { id: "card-target",   in: 1.5,  out: 3.0,  apply: "target",       fadeIn: 0.7,  fadeOut: 0.6 },

    // [3.0–5.0] Eyebrow card
    { id: "card-eyebrow",  in: 3.0,  out: 5.0,  apply: "card-left",    fadeIn: 0.7,  fadeOut: 0.5 },

    // [5.0–7.0] Hairline card
    { id: "card-hairline", in: 5.0,  out: 7.0,  apply: "card-right",   fadeIn: 0.7,  fadeOut: 0.5 },

    // [7.0–9.0] Golden ratio mapping SVG
    { id: "card-mapping",  in: 7.0,  out: 9.0,  apply: "mapping",      fadeIn: 0.8,  fadeOut: 0.7 },

    // [9.0–11.0] Private care card
    { id: "card-private",  in: 9.0,  out: 11.0, apply: "card-left",    fadeIn: 0.7,  fadeOut: 0.5 },

    // [11.0–13.0] Manifesto + pins
    { id: "card-manifesto",in: 11.0, out: 13.0, apply: "manifesto",    fadeIn: 0.8,  fadeOut: 0.7 },

    // [13.0–15.0] CTA (persist to end, fadeOut 0)
    { id: "card-cta",      in: 13.0, out: 15.0, apply: "cta",          fadeIn: 0.9,  fadeOut: 0.0 },
  ];

  // Mobile: same schedule but one at a time (already handled by CSS bottom-anchor)
  const SCHEDULE = SCHEDULE_DESKTOP;


  /* ═══════════════════════════════════════════════════════
     STYLE APPLIER FUNCTIONS
     Each fn(el, p) where p ∈ [0,1] is the cross-fade progress
     Include BASE positioning transform inside the transform string
     ═══════════════════════════════════════════════════════ */

  const ease3 = (t) => 1 - Math.pow(1 - t, 3);  // power3.out
  const ease2 = (t) => t * t;                     // power2.in (exit)

  const APPLY = {
    // Brand intro: rises from below
    "brand": (el, p) => {
      el.style.opacity   = p;
      el.style.transform = `translateY(${(1 - p) * 18}px)`;
      el.style.filter    = `blur(${(1 - p) * 4}px)`;
    },

    // Target: scales in from center, stays centered
    "target": (el, p) => {
      el.style.opacity   = p;
      const yOff = (1 - p) * 10;
      el.style.transform = `translate(-50%, calc(-60% - ${yOff}px)) scale(${0.92 + 0.08 * p})`;
      el.style.filter    = `blur(${(1 - p) * 6}px)`;
    },

    // Left-side card: slides in from left with base translateY(-50%)
    "card-left": (el, p) => {
      el.style.opacity   = p;
      if (isMobile) {
        el.style.transform = `translateY(${(1 - p) * 20}px)`;
      } else {
        const yOff = (1 - p) * 28;
        el.style.transform = `translateY(calc(-50% + ${yOff}px)) scale(${0.96 + 0.04 * p})`;
      }
      el.style.filter    = `blur(${(1 - p) * 6}px)`;
    },

    // Right-side card: slides in from right with base translateY(-50%)
    "card-right": (el, p) => {
      el.style.opacity   = p;
      if (isMobile) {
        el.style.transform = `translateY(${(1 - p) * 20}px)`;
      } else {
        const yOff = (1 - p) * 28;
        el.style.transform = `translateY(calc(-50% + ${yOff}px)) rotate(${(1 - p) * 1.5}deg) scale(${0.96 + 0.04 * p})`;
      }
      el.style.filter    = `blur(${(1 - p) * 6}px)`;
    },

    // Mapping SVG: fades in with slight scale
    "mapping": (el, p) => {
      el.style.opacity = p;
      // Drive individual SVG elements with staggered opacity
      driveMappingLines(p);
    },

    // Manifesto: fades in from slight scale-up
    "manifesto": (el, p) => {
      el.style.opacity   = p;
      el.style.transform = `scale(${0.98 + 0.02 * p})`;
      // Drive pins with stagger
      drivePins(p);
    },

    // CTA: centered rise with progressive blur collapse
    "cta": (el, p) => {
      el.style.opacity   = p;
      const inner = el.querySelector(".cta-inner");
      if (inner) {
        inner.style.transform = `translateY(${(1 - p) * 24}px) scale(${0.96 + 0.04 * p})`;
        inner.style.filter    = `blur(${(1 - p) * 8}px)`;
      }
    },
  };


  /* ─── Mapping SVG line driver ─── */
  const mappingLineIds = [
    ".map-line.map-cyan",
    ".map-line.map-gold",
    ".map-arc.map-cyan",
    ".map-arc.map-gold",
    ".map-line.map-white",
    ".map-dot",
    ".map-ticks",
    ".map-label-text",
  ];

  let mappingEl = null;

  function driveMappingLines(p) {
    if (!mappingEl) mappingEl = $("#card-mapping");
    const svg = mappingEl.querySelector(".mapping-svg");
    if (!svg) return;

    const group = svg.querySelector(".mapping-group");
    if (group) group.style.opacity = p;

    // Staggered reveal of individual elements
    const staggerItems = svg.querySelectorAll(".map-line, .map-arc, .map-dot, .map-ticks, .map-label-text");
    staggerItems.forEach((el, i) => {
      const delay = i / staggerItems.length * 0.5;
      const elP = Math.max(0, Math.min(1, (p - delay) / (1 - delay)));
      el.style.opacity = elP * (parseFloat(el.getAttribute("opacity") || "1"));
    });
  }


  /* ─── Pin driver ─── */
  function drivePins(p) {
    const pins = document.querySelectorAll(".map-pin");
    pins.forEach((pin, i) => {
      const delay = i * 0.15;
      const pinP = Math.max(0, Math.min(1, (p - delay) / (1 - delay * 0.5)));
      pin.style.opacity = pinP;
      if (pinP > 0 && !pin.classList.contains("is-active")) {
        pin.classList.add("is-active");
      } else if (pinP === 0) {
        pin.classList.remove("is-active");
      }
    });
  }


  /* ═══════════════════════════════════════════════════════
     OVERLAY VISIBILITY RESOLVER
     ═══════════════════════════════════════════════════════ */

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function overlayProgress(t, item) {
    const { in: inT, out: outT } = item;
    if (t < inT || t > outT) return null;

    const fIn  = item.fadeIn  ?? 0.5;
    const fOut = item.fadeOut ?? 0.5;
    const enterEnd  = inT + fIn;
    const exitStart = outT - fOut;

    if (t <= enterEnd) {
      return { phase: "enter", p: ease3(clamp((t - inT) / fIn, 0, 1)) };
    }
    if (fOut > 0 && t >= exitStart) {
      return { phase: "exit",  p: 1 - ease3(clamp((t - exitStart) / fOut, 0, 1)) };
    }
    return { phase: "hold", p: 1 };
  }

  // Pre-resolve element refs, hide everything initially
  const items = SCHEDULE.map((s) => {
    const el = document.getElementById(s.id);
    if (el) {
      el.style.opacity    = "0";
      el.style.visibility = "hidden";
    }
    return { ...s, el, applyFn: APPLY[s.apply] };
  });

  function updateOverlays(t) {
    for (const item of items) {
      const el = item.el;
      if (!el || !item.applyFn) continue;

      const status = overlayProgress(t, item);

      if (!status) {
        if (el.style.visibility !== "hidden") {
          el.style.visibility = "hidden";
          el.style.opacity    = "0";
          el.classList.remove("is-active");
        }
        continue;
      }

      if (el.style.visibility !== "visible") {
        el.style.visibility = "visible";
      }
      if ((status.phase === "enter" || status.phase === "hold") && !el.classList.contains("is-active")) {
        el.classList.add("is-active");
      }

      item.applyFn(el, status.p);
    }
  }


  /* ═══════════════════════════════════════════════════════
     ENDING MICRO — fades in at the end
     ═══════════════════════════════════════════════════════ */

  function updateEndingMicro(t) {
    if (t >= 13.5) {
      endingMicro.classList.add("is-visible");
    } else {
      endingMicro.classList.remove("is-visible");
    }
  }


  /* ═══════════════════════════════════════════════════════
     MAIN TICK — scroll-driven rAF
     ═══════════════════════════════════════════════════════ */

  let lastFrameIdx = -1;
  let lastBgSampleAt = -1;
  let scheduled = false;

  function tick() {
    const sp = getSectionProgress();
    const t  = sp * CONFIG.videoDuration;

    // Frame draw
    const idx = Math.min(CONFIG.frameCount - 1, Math.round(sp * (CONFIG.frameCount - 1)));
    if (idx !== lastFrameIdx) {
      lastFrameIdx = idx;
      currentFrame = idx;
      drawFrame(idx);

      // Re-sample bg color every ~30 frames
      if (Math.abs(idx - lastBgSampleAt) >= 30 && frames[idx]) {
        bgColor = sampleBgColor(frames[idx]);
        lastBgSampleAt = idx;
      }
    }

    // Scrub + time readout
    scrubFill.style.width      = (sp * 100) + "%";
    timeCurrent.textContent    = t.toFixed(1).padStart(4, "0");

    // Phase label
    updatePhaseLabel(t);

    // Overlay schedule
    updateOverlays(t);

    // Ending micro
    updateEndingMicro(t);
  }

  function scheduleTick() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => { scheduled = false; tick(); });
  }


  /* ═══════════════════════════════════════════════════════
     BOOT
     ═══════════════════════════════════════════════════════ */

  function bootEngine() {
    if (reducedMotion) {
      // Show all overlays statically at full visibility
      items.forEach((item) => {
        if (!item.el || !item.applyFn) return;
        item.el.style.visibility = "visible";
        item.applyFn(item.el, 1);
        item.el.classList.add("is-active");
      });
      endingMicro.classList.add("is-visible");
    }

    window.addEventListener("scroll", scheduleTick, { passive: true });
    window.addEventListener("resize", () => {
      resizeCanvas();
      if (currentFrame >= 0) drawFrame(currentFrame);
      scheduleTick();
    });

    // Initial tick
    tick();
    requestAnimationFrame(tick);
  }

  // Kick off preload
  preloadFrames();

})();
