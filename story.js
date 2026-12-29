/* Section 3: "4+ years building scalable products" → clients.
   Letters rise in peach and turn grey, "scalable" is resized by its selection box,
   then the ribbon extends and leads the view across to the client cards. */
(() => {
  'use strict';

  /* All positions are in screens of scroll: 0 = the section has just pinned,
     -1 = its top edge is at the bottom of the window. */
  const CONFIG = {
    edges: [-0.12, 0.35],  // pink edges fade in
    rise: 0.26,            // how long a line of letters takes to rise
    grey: [0.24, 0.60],    // when a line turns grey, counted from it entering the window
    resize: [0.12, 0.62],  // "scalable" is stretched to full size
    ribbonIn: [0.05, 0.70],// ribbon draws into the first panel
    pan: [0.85, 1.90],     // ribbon extends, view moves to the clients
    text: [1.45, 1.90],    // client sentence appears word by word
    cards: [1.55, 2.15],   // client cards arrive
    smoothing: 110,
  };
  const PEACH = [255, 187, 148], GREY = [150, 144, 141];

  const section = document.querySelector('.story');
  if (!section) return;
  const $ = s => section.querySelector(s);
  const stage = $('.story__stage'), ribbon = $('.story__ribbon'), path = $('.story__ribbon path');
  const under = $('.story__edges--under'), over = $('.story__edges--over');
  const years = $('.story__panel--years'), clients = $('.story__panel--clients');
  const word = $('.years__word'), box = $('.years__box');
  const sentence = $('.clients__text');
  const cards = [...section.querySelectorAll('.clients li')];

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const range = (p, [a, b]) => clamp((p - a) / (b - a));
  const inOut = t => t * t * (3 - 2 * t);
  const out = t => 1 - (1 - t) ** 3;
  const outBack = t => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; // small overshoot

  /* ---- Split text ---- */
  const heading = $('.years');
  heading.setAttribute('aria-label', heading.textContent.replace(/\s+/g, ' ').trim());
  const lines = [...section.querySelectorAll('.years__line')].map(el => ({ el, letters: [], y: 0 }));
  for (const line of lines) {
    const walker = document.createTreeWalker(line.el, NodeFilter.SHOW_TEXT);
    const texts = [];
    while (walker.nextNode()) texts.push(walker.currentNode);
    for (const node of texts) {
      const keep = node.parentElement === word; // "scalable" stays peach
      const bits = [...node.data].map(char => {
        if (!char.trim()) return document.createTextNode(char);
        const mask = document.createElement('span'), inner = document.createElement('span');
        mask.className = 'ch';
        mask.setAttribute('aria-hidden', 'true');
        inner.textContent = char;
        mask.append(inner);
        line.letters.push({ el: inner, keep });
        return mask;
      });
      node.replaceWith(...bits);
    }
  }
  const words = [];
  for (const node of [...sentence.childNodes]) {
    const host = node.nodeType === 3 ? sentence : node;
    const text = node.nodeType === 3 ? node : node.firstChild;
    const bits = text.data.split(/(\s+)/).filter(Boolean).map(bit => {
      if (!bit.trim()) return document.createTextNode(bit);
      const el = document.createElement('span');
      el.textContent = bit;
      words.push(el);
      return el;
    });
    host === sentence ? node.replaceWith(...bits) : text.replaceWith(...bits);
  }

  /* ---- Ribbon geometry ----
     Centre of the drawing in each Figma frame (1322 x 865). The first frame is
     anchored to the bottom left of the window, the second to the top right, so
     the ribbon always runs off the edges. */
  const PIVOT = { x: 793.1, y: 445 }, TURN = (-11.26 * Math.PI) / 180;
  const length = path.getTotalLength();
  let W = 0, H = 0, v = 1, from, to, firstLength = 0;
  function measure() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    v = ribbon.clientWidth / 1599.03;
    from = { x: 793.25 * v, y: H + (925.1 - 865) * v };
    to = { x: W + (536.25 - 1322) * v, y: -46.84 * v };
    // Length at which the ribbon has run off the bottom of the first panel.
    firstLength = length;
    for (let l = 0; l < length; l += 12) {
      const pt = path.getPointAtLength(l), dx = pt.x - PIVOT.x, dy = pt.y - PIVOT.y;
      if (from.y + (dx * Math.sin(TURN) + dy * Math.cos(TURN)) * v > H + 90 * v) { firstLength = l; break; }
    }
    // Where each line sits in the pinned stage, 0 (top) to 1 (bottom).
    const top = years.offsetTop + heading.offsetTop;
    for (const line of lines) line.y = (top + line.el.offsetTop + line.el.offsetHeight / 2) / H;
  }

  function render(s) {
    /* Letters */
    for (const line of lines) {
      const enter = line.y - 1; // scroll position at which this line comes into the window
      const n = line.letters.length;
      line.letters.forEach(({ el, keep }, i) => {
        const lag = (i / n) * 0.16;
        const t = out(range(s, [enter + lag, enter + lag + CONFIG.rise]));
        el.style.transform = `translateY(${((1 - t) * 105).toFixed(2)}%) rotate(${((1 - t) * 14).toFixed(2)}deg)`;
        if (keep) return;
        const g = inOut(range(s, [enter + lag + CONFIG.grey[0], enter + lag + CONFIG.grey[1]]));
        el.style.color = `rgb(${PEACH.map((c, k) => Math.round(lerp(c, GREY[k], g))).join(' ')})`;
      });
    }

    /* "scalable": dragged out to full size by its selection box */
    const r = range(s, CONFIG.resize), size = lerp(0.42, 1, outBack(inOut(r)));
    word.style.transform = `scale(${size.toFixed(4)})`;
    box.style.opacity = clamp((s - CONFIG.resize[0] + 0.1) * 12);
    box.style.width = `${(size * 100).toFixed(2)}%`;
    box.style.height = `calc(${(size * 100).toFixed(2)}% + .03em)`;
    box.style.top = `calc(.1em + ${((1 - size) * 85).toFixed(2)}%)`;

    /* Ribbon and pan */
    const pan = range(s, CONFIG.pan), e = inOut(pan);
    const drawn = lerp(lerp(0, firstLength, inOut(range(s, CONFIG.ribbonIn))), length, inOut(clamp(pan * 1.12)));
    path.style.strokeDasharray = `${drawn.toFixed(1)} ${length + 200}`;
    ribbon.style.visibility = drawn > 1 ? 'visible' : 'hidden';
    const x = lerp(from.x, to.x, e) - PIVOT.x * v, y = lerp(from.y, to.y, e) - PIVOT.y * v;
    ribbon.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(-11.26deg)`;
    // The pink edges cover the ribbon in the first frame and sit behind it in the second.
    // They only fade in as the section settles, so no line shows between the sections.
    const edges = inOut(range(s, CONFIG.edges));
    over.style.opacity = (1 - e) * edges;
    under.style.opacity = e * edges;
    years.style.transform = `translateY(${(-e * H).toFixed(2)}px)`;
    clients.style.transform = `translateY(${((1 - e) * H).toFixed(2)}px)`;
    years.style.visibility = e < 1 ? 'visible' : 'hidden';
    clients.style.visibility = e > 0 ? 'visible' : 'hidden';

    /* Clients */
    const tw = range(s, CONFIG.text) * 1.4;
    words.forEach((el, i) => { el.style.opacity = lerp(0.1, 1, clamp((tw - i / words.length) / 0.4)).toFixed(3); });
    const tc = range(s, CONFIG.cards);
    cards.forEach((el, i) => {
      const t = out(clamp((tc - i * 0.14) / 0.58));
      el.style.opacity = clamp(t * 1.6);
      el.style.transform = `translateY(${((1 - t) * 90 * v).toFixed(2)}px) rotate(${((1 - t) * (i % 2 ? 5 : -5)).toFixed(2)}deg) scale(${lerp(0.86, 1, t).toFixed(4)})`;
    });
  }

  /* ---- Loop: only runs while the section is on screen ---- */
  let raf = 0, current = null, last = 0;
  const target = () => -section.getBoundingClientRect().top / H;
  function tick(now) {
    const dt = Math.min(64, now - last || 16);
    last = now;
    const goal = target();
    current = current === null ? goal : lerp(current, goal, CONFIG.smoothing ? 1 - Math.exp(-dt / CONFIG.smoothing) : 1);
    if (Math.abs(goal - current) < 0.0004) current = goal;
    render(current);
    raf = requestAnimationFrame(tick);
  }
  const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; current = null; };
  const watcher = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function apply() {
    const live = !reduced.matches;
    section.classList.toggle('is-live', live);
    if (live) {
      measure();
      render(target());
      watcher.observe(section);
    } else {
      watcher.disconnect();
      stop();
      for (const el of [ribbon, path, under, over, years, clients, word, box, ...words, ...cards,
        ...lines.flatMap(l => l.letters.map(x => x.el))]) el.removeAttribute('style');
    }
  }
  apply();
  reduced.addEventListener('change', apply);
  addEventListener('resize', () => { if (!reduced.matches) measure(); });
  document.fonts?.ready.then(() => { if (!reduced.matches) measure(); });
})();
