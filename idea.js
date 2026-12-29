/* Section 2: "possibilities" → "turned into products".
   Scrolling through the pinned section moves a camera forward. The illustration
   breaks into rectangular frames at different depths, the camera flies through
   them, a dark frame from behind the bulb zooms in until it fills the screen, and
   the circles grow and swing out of the vanishing point.
   The dark frame is optional: light.html leaves out .idea__dark. */
(() => {
  'use strict';

  /* ---- Tuning. Ranges are [start, end] of the section's scroll, 0 to 1. ---- */
  const CONFIG = {
    shatter: [0.03, 0.46],  // frames drift apart into space
    fly:     [0.09, 0.94],  // camera travels through the frames
    letters: [0.04, 0.48],  // "possibilities" spreads out and leaves
    dark:    [0.05, 0.50],  // dark frame zooms in to fill the screen
    core:    [0.26, 0.72],  // small yellow circle appears in the centre
    circles: [0.37, 0.96],  // the two big circles swing out from behind it
    title:   [0.44, 0.96],  // "turned into products" scales out of the centre
    exit: 0.6,              // screens of scroll the circles take to leave (1 = plain scrolling speed)
    revolve: 90,            // degrees the circles travel while they leave
    morph: [0.02, 0.58],    // part of that exit in which the background goes from dark to white
    orbit: 100,             // degrees the circles swing through on the way out
    enlarge: 1.7,           // frames grow by this much as they drift apart
    travel: 3100,           // how far the camera moves
    depth: [-1950, 480],    // furthest / nearest frame depth
    smoothing: 110,         // ms of easing on the scroll; 0 = locked to scroll
    parallax: 26,           // px the scene shifts with the pointer
    seed: 11,               // change for a different set of frames
  };
  const PERSPECTIVE = 1000;     // must match .idea__frames in styles.css
  const RES = 3;                // frames are laid out 3x so they stay sharp up close
  const ART = { w: 481, h: 268, cx: 240.5, cy: 148 }; // texture size and band centre
  // Regions of the texture that contain artwork: [x, y, w, h, smallest piece]
  const REGIONS = [
    [139, 16, 164, 52, 26],   // top of the bulb, above the band
    [0, 68, 245, 160, 26],    // band, left
    [245, 68, 74, 88, 26],    // filament
    [245, 156, 74, 96, 60],   // bulb cap, reaching below the band
    [319, 68, 162, 160, 26],  // band, right
  ];

  const section = document.querySelector('.idea');
  if (!section) return;
  const pin = section.querySelector('.idea__pin');
  const illustration = section.querySelector('.idea__illustration');
  const framesEl = section.querySelector('.idea__frames');
  const dark = section.querySelector('.idea__dark'); // null in the light variation
  const final = section.querySelector('.idea__final');
  const [halo, coral, blush, core, ring, title] = final.children;
  const word = section.querySelector('.idea__title--possibilities');

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const range = (p, [a, b]) => clamp((p - a) / (b - a));
  const inOut = t => t * t * (3 - 2 * t);
  const outCubic = t => 1 - (1 - t) ** 3;
  // Interpolating the log of the scale feels like a steady camera move.
  const zoom = (from, t) => Math.exp(lerp(Math.log(from), 0, t));
  const settle = t => outCubic(t) * 0.55 + inOut(t) * 0.45;

  let seed = CONFIG.seed;
  const random = () => { // mulberry32, so the composition is the same on every visit
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* Cut a rectangle into smaller ones of uneven size. */
  function split(x, y, w, h, min, out) {
    const canX = w >= min * 2, canY = h >= min * 2;
    const area = w * h; // big pieces may survive, so sizes stay uneven
    if ((!canX && !canY) || (area < 11000 && random() < (area < 3500 ? 0.62 : 0.3))) {
      out.push({ x, y, w, h });
      return out;
    }
    const vertical = canX && (!canY || w / h > 0.8 + random() * 0.7);
    const size = vertical ? w : h;
    const cut = Math.round(clamp(size * (0.28 + random() * 0.44), min, size - min));
    if (vertical) {
      split(x, y, cut, h, min, out);
      split(x + cut, y, w - cut, h, min, out);
    } else {
      split(x, y, w, cut, min, out);
      split(x, y + cut, w, h - cut, min, out);
    }
    return out;
  }

  let frames = [];
  function buildFrames() {
    frames = REGIONS.flatMap(([x, y, w, h, min]) => split(x, y, w, h, min, []));
    // Spread depths evenly, then shuffle, so there is always something at every distance.
    const slots = frames.map((_, i) => (i + 0.15 + random() * 0.7) / frames.length);
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    frames.forEach((f, i) => {
      f.rx = f.x + f.w / 2 - ART.cx;
      f.ry = f.y + f.h / 2 - ART.cy;
      f.z = lerp(CONFIG.depth[0], CONFIG.depth[1], slots[i]);
      f.angle = Math.atan2(f.ry * 2.2 + (random() - 0.5) * 90, f.rx + (random() - 0.5) * 90);
      f.reach = 0.1 + random() * 0.72;
      f.tiltX = (random() - 0.5) * 34;
      f.tiltY = (random() - 0.5) * 46;
      f.tiltZ = (random() - 0.5) * 12;
      f.phase = random() * Math.PI * 2;
      f.delay = random() * 0.22;

      const el = f.el = document.createElement('div');
      el.className = 'frame';
      const art = document.createElement('div');
      art.className = 'frame__art';
      el.append(art);
      f.art = art;
    });
    // Far frames first, so nearer ones paint on top.
    frames.sort((a, b) => a.z - b.z);
    framesEl.replaceChildren(...frames.map(f => f.el));
  }

  /* The word is drawn twice: dark ink, and a white copy that is only visible
     inside the dark frame, so letters change colour exactly at its edge. */
  let letters = [];
  const lightWord = document.createElement('div');
  function buildLetters() {
    const text = word.textContent.trim();
    const mid = (text.length - 1) / 2;
    const copy = word.cloneNode();
    lightWord.className = 'idea__word-light';
    lightWord.setAttribute('aria-hidden', 'true');
    lightWord.append(copy);
    word.setAttribute('aria-label', text);
    for (const target of dark ? [word, copy] : [word]) {
      target.replaceChildren(...[...text].map((char, i) => {
        const el = document.createElement('span');
        el.textContent = char;
        el.setAttribute('aria-hidden', 'true');
        const offset = i - mid || 0.4; // the middle letter has to leave too
        letters.push({ el, offset, side: Math.sign(offset) });
        return el;
      }));
    }
  }

  let W = 0, H = 0, unit = 1;
  function measure() {
    W = pin.clientWidth;
    H = pin.clientHeight;
    unit = clamp(Math.min(W / 1440, H / 860), 0.62, 1.5);
    section.style.setProperty('--u', unit + 'px');
    measureFinal();
    const k = unit * RES;
    for (const f of frames) {
      const w = f.w * k, h = f.h * k;
      Object.assign(f.el.style, { width: w + 'px', height: h + 'px', left: -w / 2 + 'px', top: -h / 2 + 'px' });
      f.art.style.backgroundSize = `${ART.w * k}px ${ART.h * k}px`;
      f.art.style.backgroundPosition = `${-f.x * k}px ${-f.y * k}px`;
      // Where the frame floats: an oval around the centre that keeps the middle clear.
      const cos = Math.cos(f.angle), sin = Math.sin(f.angle);
      f.tx = cos * (W * 0.5 * f.reach + 95 * unit);
      f.ty = sin * (H * 0.5 * f.reach + 95 * unit);
    }
  }

  /* Final centre of each end-frame item, in px from the middle of the screen. */
  let v = 1;
  const home = new Map();
  function measureFinal() {
    v = coral.offsetWidth / 724.5;
    for (const el of final.children) {
      const css = getComputedStyle(el);
      home.set(el, { x: css.getPropertyValue('--x') * v, y: css.getPropertyValue('--y') * v });
    }
  }

  /* Move an item to (x, y) from the middle of the screen. */
  function place(el, x, y, scale, opacity, turn = 0) {
    const h = home.get(el);
    el.style.visibility = opacity > 0 ? 'visible' : 'hidden';
    el.style.opacity = opacity;
    el.style.transform =
      `translate3d(${(x - h.x).toFixed(2)}px,${(y - h.y).toFixed(2)}px,0) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
  }

  /* Once the dark frame fills the screen the page itself takes over its colour,
     then warms through rose to white while the section scrolls away. */
  const MORPH = [[10, 11, 27], [92, 58, 70], [222, 172, 163], [255, 255, 255]];
  let pageColor = '';
  function setPage(color) {
    if (color !== pageColor) document.body.style.backgroundColor = pageColor = color;
  }
  function renderDark(p, out) {
    if (!dark) return;
    const t = range(p, CONFIG.dark);
    const e = Math.pow(t, 1.25);
    // Starts smaller than the red band, so it is fully hidden behind it.
    const sx = zoom((300 * unit) / W, e), sy = zoom((100 * unit) / H, e);
    dark.style.visibility = p > CONFIG.shatter[0] && t < 1 ? 'visible' : 'hidden';
    if (t < 1) setPage('');
    else {
      const m = range(out, CONFIG.morph) * (MORPH.length - 1), k = Math.min(MORPH.length - 2, Math.floor(m));
      setPage(`rgb(${MORPH[k].map((c, n) => Math.round(lerp(c, MORPH[k + 1][n], m - k))).join(' ')})`);
    }
    dark.style.transform = `scale(${sx.toFixed(4)},${sy.toFixed(4)})`;
    const ix = (W * (1 - sx)) / 2, iy = (H * (1 - sy)) / 2;
    lightWord.style.clipPath = `inset(${iy.toFixed(1)}px ${ix.toFixed(1)}px)`;
  }

  function renderFinal(p, out, time) {
    // Strictly linear with the vertical scroll, so the circles roll out with the section.
    const turned = CONFIG.revolve * out;
    // Lift the circles a little faster than the page, so they are gone after CONFIG.exit screens.
    final.style.transform = `translateY(${(-(1.2 - CONFIG.exit) * H * Math.pow(out, 1.4)).toFixed(2)}px)`;
    const c = range(p, CONFIG.core), ce = settle(c);
    const base = home.get(core);
    const cx = pointer.cx * 0.2 * c, cy = base.y * ce + pointer.cy * 0.2 * c;
    place(core, cx, cy, zoom(0.04, ce), clamp(c * 8));
    place(ring, cx, cy, zoom(0.04, ce), clamp(c * 8));

    // Both circles start behind the core and swing outwards around it.
    [[coral, 0, 0.5], [blush, 0.1, -0.35]].forEach(([el, delay, depth], i) => {
      const t = clamp((range(p, CONFIG.circles) - delay) / (1 - delay));
      const e = settle(t), h = home.get(el);
      const angle = -CONFIG.orbit * (1 - e) + turned, rad = (angle * Math.PI) / 180;
      const dx = h.x - base.x, dy = h.y - base.y;
      const breathe = Math.sin(time / 1700 + i * 2.2) * 5 * v * e * (1 - clamp(out * 6));
      place(el,
        cx + (dx * Math.cos(rad) - dy * Math.sin(rad)) * e + pointer.cx * depth * e,
        cy + (dx * Math.sin(rad) + dy * Math.cos(rad)) * e + pointer.cy * depth * e + breathe,
        zoom(0.06, e), clamp(t * 6), angle);
    });

    const g = range(p, CONFIG.circles), ge = settle(g);
    place(halo, home.get(halo).x * ge, home.get(halo).y * ge, zoom(0.15, ge), inOut(g) * (1 - inOut(range(out, [0.45, 1]))));

    const t = range(p, CONFIG.title), te = settle(t), scale = zoom(0.05, te);
    place(title, 0, home.get(title).y * scale, scale, clamp(t * 4));
  }

  const pointer = { x: 0, y: 0, cx: 0, cy: 0 };

  function render(p, out, time) {
    const fly = range(p, CONFIG.fly);
    const camera = CONFIG.travel * Math.pow(fly, 1.7);
    const shatter = range(p, CONFIG.shatter);
    const broken = shatter > 0;

    illustration.style.visibility = broken ? 'hidden' : 'visible';
    framesEl.style.visibility = broken ? 'visible' : 'hidden';

    if (broken) {
      for (const f of frames) {
        const t = inOut(clamp((shatter - f.delay * 0.5) / (1 - f.delay * 0.5)));
        const z = f.z * t + camera;
        // Fade just before a frame reaches the lens; haze over the distant ones.
        const near = clamp((PERSPECTIVE * 0.9 - z) / 170);
        if (near <= 0) { f.el.style.visibility = 'hidden'; continue; }
        const haze = 1 - 0.5 * clamp(-z / 1500);
        const drift = 9 * t;
        const x = lerp(f.rx * unit, f.tx, t) + Math.sin(time / 1900 + f.phase) * drift + pointer.cx * t;
        const y = lerp(f.ry * unit, f.ty, t) + Math.cos(time / 2300 + f.phase) * drift + pointer.cy * t;
        f.el.style.visibility = 'inherit';
        f.el.style.opacity = near * haze;
        // Depth of field: soften frames that are about to pass the lens.
        const blur = Math.round(clamp((z - 480) / 420) * 9);
        if (blur !== f.blur) { f.blur = blur; f.el.style.filter = blur ? `blur(${blur}px)` : ''; }
        f.el.style.setProperty('--sheet', clamp(t * 5).toFixed(2));
        f.el.style.transform =
          `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) ` +
          `rotateX(${(f.tiltX * t).toFixed(2)}deg) rotateY(${(f.tiltY * t).toFixed(2)}deg) ` +
          `rotateZ(${(f.tiltZ * t).toFixed(2)}deg) scale(${(lerp(1, CONFIG.enlarge, t) / RES).toFixed(4)})`;
      }
    }

    // Outer letters get away first; the final push clears every letter off screen.
    const spread = range(p, CONFIG.letters);
    const stretch = spread * spread;
    for (const l of letters) {
      const x = l.offset * 150 * unit * stretch * 1.6 + l.side * W * 0.62 * Math.pow(spread, 3);
      l.el.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    }
    word.style.visibility = lightWord.style.visibility = spread >= 1 ? 'hidden' : 'visible';

    renderDark(p, out);
    renderFinal(p, out, time);
  }

  /* ---- Loop: only runs while the section is on screen ---- */
  let raf = 0, current = -1, last = 0;
  const target = () => Math.max(0, -section.getBoundingClientRect().top / H); // screens scrolled
  function draw(screens, time) {
    const scene = section.offsetHeight / H - 1; // screens the section stays pinned
    // The exit uses the real scroll position, not the eased one: no scroll, no rotation.
    render(clamp(screens / scene), clamp((target() - scene) / CONFIG.exit), time);
  }
  function tick(now) {
    const dt = Math.min(64, now - last || 16);
    last = now;
    const goal = target();
    const ease = CONFIG.smoothing ? 1 - Math.exp(-dt / CONFIG.smoothing) : 1;
    current = current < 0 ? goal : lerp(current, goal, ease);
    if (Math.abs(goal - current) < 0.0002) current = goal;
    pointer.cx = lerp(pointer.cx, pointer.x, 1 - Math.exp(-dt / 260));
    pointer.cy = lerp(pointer.cy, pointer.y, 1 - Math.exp(-dt / 260));
    draw(current, now);
    raf = requestAnimationFrame(tick);
  }
  const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; current = -1; };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const watcher = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) return start();
    stop();
    if (!reduced.matches) draw(target(), 0); // leave the page in its finished state
  });

  function apply() {
    const live = !reduced.matches;
    section.classList.toggle('is-live', live);
    if (live) {
      if (dark) word.after(lightWord);
      measure();
      draw(target(), 0);
      watcher.observe(section);
    } else {
      watcher.disconnect();
      stop();
      lightWord.remove();
      setPage('');
      for (const el of [illustration, framesEl, word, dark, final, ...final.children, ...letters.map(l => l.el)]) el?.removeAttribute('style');
    }
  }

  buildFrames();
  buildLetters();
  apply();
  reduced.addEventListener('change', apply);
  addEventListener('resize', () => { if (!reduced.matches) measure(); });
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = (0.5 - e.clientX / innerWidth) * 2 * CONFIG.parallax;
    pointer.y = (0.5 - e.clientY / innerHeight) * 2 * CONFIG.parallax;
  }, { passive: true });
})();
