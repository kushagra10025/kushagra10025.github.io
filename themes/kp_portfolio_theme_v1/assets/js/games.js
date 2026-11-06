// Turns the Games list into 78s that roll along a semicircle as the page scrolls:
// the next game waits at the bottom right and the last one leaves at the bottom left.
const STEP = 33; // Degrees between neighbouring discs.
const FADE_FROM = 72; // Degrees from the top where a disc starts to fade out.
const FADE_TO = 100;
const EASE = 0.14;
const DOUBLE_MS = 400; // Two presses this close together recolour the site.
const DOUBLE_DRIFT = 24; // Pixels. The first press sets the record rolling, so the press after may miss it.
const NOTE_MS = 4000;

const root = document.documentElement;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function seeded(seed) {
  let state = seed * 2654435761 + 1;
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822519) ^ Math.imul(state ^ (state >>> 13), 3266489917);
    return ((state ^= state >>> 16) >>> 0) / 4294967296;
  };
}

// Smooth curve through points, using each midpoint as an anchor.
function curve(points) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const fixed = ([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  let path = `M${fixed(points[0])}`;
  for (let i = 1; i < points.length - 1; i++) {
    path += `Q${fixed(points[i])} ${fixed(mid(points[i], points[i + 1]))}`;
  }
  return path;
}

// A loose hand-drawn ring that overshoots its start, as a pencil does.
function ring(random, radius) {
  const start = random() * Math.PI * 2;
  const sweep = Math.PI * 2 * (1.04 + random() * 0.1);
  const squash = 1 + (random() - 0.5) * 0.05;
  const phase = random() * Math.PI * 2;
  const wobble = 0.5 + random() * 0.7;
  const points = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const angle = start + t * sweep;
    const r = radius + Math.sin(angle * 3 + phase) * wobble + (t - 0.5) * 2;
    points.push([Math.cos(angle) * r * squash, Math.sin(angle) * r / squash]);
  }
  return curve(points);
}

// Quick shading strokes along the lower right of the rim.
function hatching(random) {
  let path = '';
  for (let i = 0; i < 16; i++) {
    const angle = 0.1 + i * 0.09 + random() * 0.03;
    const inner = 53 + random() * 1.5;
    const outer = 58 + random() * 3;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    path += `M${(x * inner).toFixed(2)} ${(y * inner).toFixed(2)}L${(x * outer + 2.4).toFixed(2)} ${(y * outer - 1.6).toFixed(2)}`;
  }
  return path;
}

function sketch(seed) {
  const random = seeded(seed + 1);
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'disc-sketch');
  svg.setAttribute('viewBox', '-62 -62 124 124');
  svg.setAttribute('aria-hidden', 'true');
  [ring(random, 51.5), ring(random, 53), ring(random, 52), hatching(random)].forEach((d, i) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('pathLength', '1');
    path.style.setProperty('--order', i);
    svg.append(path);
  });
  return svg;
}

// Replaces the static disc with a button. Without this script it stays a plain picture.
function upgrade(disc) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'disc';
  button.setAttribute('aria-label', `Show ${disc.dataset.title}`);
  Object.assign(button.dataset, disc.dataset);
  button.style.cssText = disc.style.cssText;
  button.append(...disc.childNodes);
  disc.replaceWith(button);
  return button;
}

function init(section) {
  const stage = section.querySelector('.games-stage');
  const head = section.querySelector('.games-head');
  const info = section.querySelector('.games-info');
  const count = section.querySelector('.games-count');
  const header = document.querySelector('.site-header');
  const games = [...section.querySelectorAll('.game')];
  const discs = games.map((game) => upgrade(game.querySelector('.disc')));
  const texts = games.map((game) => game.querySelector('.game-text'));
  const spinning = discs.map((disc) => [...disc.querySelectorAll('.disc-face, .disc-print')]);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 48rem)');
  const mobile = matchMedia('(max-width: 56rem)'); // Titles stay upright here, where a turned one is hard to read.
  const note = section.querySelector('.game-note');
  const last = games.length - 1;
  let arc = null;
  let travel = 1;
  let target = 0;
  let current = 0;
  let active = -1;
  let frame = 0;
  let press = null;
  let noteTimer = 0;

  discs.forEach((disc, i) => disc.append(sketch(i)));

  // Sizes the details box to the longest game, so nothing shifts between games.
  function reserveInfo() {
    info.style.minHeight = '';
    let tallest = 0;
    texts.forEach((text) => {
      info.replaceChildren(text.cloneNode(true));
      tallest = Math.max(tallest, info.offsetHeight);
    });
    info.style.minHeight = `${tallest}px`;
    info.replaceChildren(texts[Math.max(active, 0)].cloneNode(true));
  }

  // True when no disc on the arc would sit on top of the details box.
  function clearsInfo({ rx, ry }, size, height) {
    const box = info.getBoundingClientRect();
    const top = box.top - stage.getBoundingClientRect().top;
    if (height - ry + size / 2 + 12 > top) return false;
    return [1, 2, 3].every((step) => {
      const radians = (step * STEP * Math.PI) / 180;
      const radius = (size / 2) * (1 - step * STEP * 0.0042);
      const clearOfTop = height - Math.cos(radians) * ry + radius + 8 <= top;
      return clearOfTop || Math.sin(radians) * rx - radius >= box.width / 2 + 8;
    });
  }

  // Returns the arc for a layout, or null when it doesn't fit.
  function fit(compact) {
    section.classList.toggle('is-compact', compact);
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const relaxed = narrow.matches;
    const size = relaxed ? clamp(Math.min(width * 0.56, height * 0.32), 96, 260) : clamp(Math.min(width * 0.38, height * 0.36), 96, 300);
    section.style.setProperty('--disc-size', `${size}px`);
    reserveInfo();

    const stageTop = stage.getBoundingClientRect().top;
    const room = height - (head.getBoundingClientRect().bottom - stageTop) - size / 2 - 16;
    // Phones get a wide, shallow curve: the neighbours wait at the screen edges.
    if (compact && relaxed) {
      const top = head.getBoundingClientRect().bottom - stageTop;
      const rx = width * 1.14;
      const ry = rx * 0.3;
      const y = top + (height - top) / 2 + ry;
      return height - top >= size + 24 ? { x: width / 2, y, rx, ry, roll: (2 * rx) / size } : null;
    }
    const rx = Math.min(width / 2 - size * 0.2, room * 2.4);
    const ry = Math.min(room, rx * 1.9);
    const shape = { x: width / 2, y: height, rx, ry, roll: (2 * ry) / size };
    if (compact) return room >= size ? shape : null;
    return !narrow.matches && room >= size && clearsInfo(shape, size, height) ? shape : null;
  }

  function useList() {
    section.classList.remove('is-live', 'is-compact');
    info.replaceChildren();
    info.style.minHeight = '';
    count.textContent = '';
    active = -1;
    discs.forEach((disc) => {
      disc.style.transform = disc.style.opacity = disc.style.zIndex = disc.style.pointerEvents = '';
    });
    spinning.flat().forEach((part) => { part.style.rotate = ''; });
  }

  function showCount(i) {
    count.textContent = `${String(i + 1).padStart(2, '0')} / ${String(games.length).padStart(2, '0')}`;
  }

  function measure() {
    section.classList.add('is-live');
    showCount(Math.max(active, 0)); // The heading's wrapping depends on it.
    const sticky = getComputedStyle(header).position === 'sticky';
    section.style.setProperty('--header-height', `${sticky ? header.offsetHeight : 0}px`);
    arc = fit(false) || fit(true);
    if (arc) travel = Math.max((last * stage.clientHeight) / 2, 1); // Half a screen a record, as in the CSS.
    else useList();
  }

  function readScroll() {
    target = clamp(-section.getBoundingClientRect().top / travel, 0, 1) * last;
  }

  function setActive(i) {
    if (i === active) return;
    active = i;
    discs.forEach((disc, n) => disc.classList.toggle('is-active', n === i));
    info.replaceChildren(texts[i].cloneNode(true));
    showCount(i);
  }

  function draw() {
    discs.forEach((disc, i) => {
      const angle = (i - current) * STEP;
      const off = Math.abs(angle);
      const radians = (angle * Math.PI) / 180;
      const x = arc.x + Math.sin(radians) * arc.rx;
      const y = arc.y - Math.cos(radians) * arc.ry;
      const scale = 1 - Math.min(off, 100) * 0.0042;
      disc.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
      disc.style.opacity = clamp((FADE_TO - off) / (FADE_TO - FADE_FROM), 0, 1);
      disc.style.zIndex = 200 - Math.round(off);
      const spin = `${still.matches ? 0 : angle * arc.roll}deg`;
      spinning[i].forEach((part) => {
        part.style.rotate = mobile.matches && part.matches('.disc-print') ? '0deg' : spin;
      });
      disc.style.pointerEvents = off >= FADE_TO ? 'none' : '';
    });
    setActive(Math.round(current));
  }

  function tick() {
    const gap = target - current;
    current = still.matches || Math.abs(gap) < 0.001 ? target : current + gap * EASE;
    draw();
    frame = current === target ? 0 : requestAnimationFrame(tick);
  }

  function schedule() {
    if (!arc) return;
    readScroll();
    if (target !== current) frame ||= requestAnimationFrame(tick);
  }

  function refresh() {
    measure();
    if (!arc) return;
    readScroll();
    frame ||= requestAnimationFrame(tick);
  }

  function goTo(i) {
    if (!arc) return;
    const top = section.getBoundingClientRect().top + scrollY + (travel * i) / (last || 1);
    scrollTo({ top });
  }

  function showNote(text) {
    note.textContent = text;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { note.textContent = ''; }, NOTE_MS);
  }

  function recolour(disc) {
    const game = root.dataset.game === disc.dataset.game ? null : disc.dataset.game;
    const apply = () => {
      if (game) root.dataset.game = game;
      else delete root.dataset.game;
    };
    try {
      if (game) localStorage.setItem('game', game);
      else localStorage.removeItem('game');
    } catch {}
    if (document.startViewTransition && !still.matches) document.startViewTransition(apply);
    else apply();
    showNote(game ? `${disc.dataset.title} colours on. Repeat on its record to switch back.` : 'Original colours restored.');
  }

  // By hand, not dblclick: phones rarely fire it, and neither does a record that moved away.
  stage.addEventListener('click', (event) => {
    const disc = event.target.closest('.disc');
    const keyed = event.detail === 0; // A keyboard press. Nobody should have to beat the clock on a key.
    const repeat = press && (keyed
      ? disc === press.disc
      : event.timeStamp - press.at < DOUBLE_MS
        && (disc === press.disc || Math.hypot(event.clientX - press.x, event.clientY - press.y) < DOUBLE_DRIFT));
    if (repeat) {
      recolour(press.disc);
      press = null;
    } else if (disc) {
      press = { disc, keyed, at: event.timeStamp, x: event.clientX, y: event.clientY };
      goTo(discs.indexOf(disc));
    }
  });

  discs.forEach((disc, i) => {
    disc.addEventListener('focus', () => {
      if (disc.matches(':focus-visible')) goTo(i);
    });
    disc.addEventListener('blur', () => {
      if (press?.keyed) press = null;
    });
  });

  measure();
  if (arc) {
    readScroll();
    current = target;
    draw();
  }
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', refresh);
}

const section = document.querySelector('.games');
if (section?.querySelector('.game')) init(section);
