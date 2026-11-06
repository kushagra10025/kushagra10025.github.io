// Hidden achievements from data/achievements.yaml. Each unlocks once per browser. A new trigger is
// one more function in `triggers`, named in the YAML's `when`.
const SHOW_MS = 6000;
const LEAVE_MS = 250; // As .is-leaving in the CSS.
const PUSH = 400; // Pixels of scrolling into the bottom of the page. A mouse notch is about 100.
const PUSH_RESET_MS = 500;
const PUSH_KEY = 120;
const SWIPE = 90;
const SQUEEZE = 120; // Pixels the viewport must lose at once. Browser bars and sidebars cost less, or are rarer.
const LAUNCH_MS = 1400;
const FLIGHT_MS = 3200;

const root = document.documentElement;
const toast = document.querySelector('.achievement');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

function recall(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || [];
  } catch {
    return [];
  }
}

function remember(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {}
}

const triggers = {
  overscroll(unlock) {
    let pushed = 0;
    let reset = 0;
    let swipeFrom = null;
    const atBottom = () => scrollY + innerHeight >= root.scrollHeight - 2;

    function push(pixels) {
      if (!atBottom() || document.querySelector('dialog[open]')) return;
      pushed += pixels;
      clearTimeout(reset);
      reset = setTimeout(() => { pushed = 0; }, PUSH_RESET_MS);
      if (pushed >= PUSH) unlock();
    }

    addEventListener('wheel', (event) => {
      if (event.deltaY > 0 && !event.ctrlKey) push(event.deltaY * (event.deltaMode ? 40 : 1)); // Firefox can count in lines.
    }, { passive: true });
    addEventListener('keydown', (event) => {
      if (/^(ArrowDown|PageDown|End| )$/.test(event.key) && !event.target.closest?.('input, textarea, select, [contenteditable]')) push(PUSH_KEY);
    });
    addEventListener('touchstart', (event) => {
      swipeFrom = atBottom() ? event.touches[0].clientY : null;
    }, { passive: true });
    addEventListener('touchmove', (event) => {
      if (swipeFrom !== null && swipeFrom - event.touches[0].clientY > SWIPE) unlock();
    }, { passive: true });
  },

  // No browser reports zoom, but it changes the pixel ratio. So does moving to another monitor, which
  // also changes the screen's size: in CSS pixels in Chromium, and in device pixels in Firefox.
  'zoom-out'(unlock) {
    let ratio = devicePixelRatio;
    let wide = screen.width;
    addEventListener('resize', () => {
      const sameScreen = screen.width === wide || Math.abs(screen.width * devicePixelRatio - wide * ratio) < 2;
      if (sameScreen && devicePixelRatio < ratio - 0.01) unlock();
      else if (!sameScreen) {
        ratio = devicePixelRatio;
        wide = screen.width;
      }
    });
  },

  // Docked DevTools take the viewport's room while the window itself keeps its size. Zooming does the
  // same in CSS pixels, so the pixel ratio must hold too. The shortcuts catch a separate window.
  devtools(unlock) {
    addEventListener('keydown', (event) => {
      const chord = (event.ctrlKey && event.shiftKey) || (event.metaKey && event.altKey);
      if (event.code === 'F12' || (chord && /^Key[IJC]$/.test(event.code))) unlock();
    });
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return; // Phone keyboards squeeze too.
    const size = () => ({ innerWidth, innerHeight, outerWidth, outerHeight, devicePixelRatio });
    let last = size();
    addEventListener('resize', () => {
      const now = size();
      const steady = now.outerWidth === last.outerWidth && now.outerHeight === last.outerHeight
        && now.devicePixelRatio === last.devicePixelRatio;
      if (steady && Math.max(last.innerWidth - now.innerWidth, last.innerHeight - now.innerHeight) >= SQUEEZE) unlock();
      last = now;
    });
  },

  rotate(unlock) {
    addEventListener('orientationchange', unlock);
  },

  'all-projects'(unlock) {
    const pieces = JSON.parse(toast.dataset.pieces) || [];
    const seen = new Set(recall('pieces'));
    if (toast.dataset.piece) {
      seen.add(toast.dataset.piece);
      remember('pieces', [...seen]);
    }
    if (pieces.length && pieces.every((piece) => seen.has(piece))) unlock();
  },
};

function listen(trigger, unlock) {
  const [, kind, value] = trigger.match(/^(click|event):(.+)$/) ?? [];
  if (kind === 'click') {
    document.addEventListener('click', (event) => {
      if (event.target.closest?.(value)) unlock();
    });
  } else if (kind === 'event') {
    document.addEventListener(value, unlock);
  } else if (triggers[trigger]) {
    triggers[trigger](unlock);
  } else {
    console.warn(`data/achievements.yaml: unknown trigger "${trigger}"`);
  }
}

// Embers thrown up from the bottom edge in the theme's colours. Each path is worked out from the
// clock, so a dropped frame costs nothing.
function burst() {
  const canvas = Object.assign(document.createElement('canvas'), { className: 'achievement-burst' });
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const context = canvas.getContext('2d');
  const width = canvas.width = innerWidth;
  const height = canvas.height = innerHeight;
  const colours = ['--brass', '--brass', '--patina', '--text'].map((token) => {
    canvas.style.color = `var(${token})`;
    return getComputedStyle(canvas).color;
  });
  const gravity = (8 * height) / FLIGHT_MS ** 2; // A full-height throw lands after FLIGHT_MS.
  const embers = Array.from({ length: Math.min(Math.round((width * height) / 8000), 280) }, () => ({
    x: Math.random() * width,
    drift: (Math.random() - 0.5) * 0.08,
    lift: Math.sqrt(2 * gravity * height * (0.35 + Math.random() * 0.65)),
    delay: Math.random() * LAUNCH_MS,
    size: 2 + Math.random() * 3.5,
    spin: (Math.random() - 0.5) * 0.012,
    colour: colours[Math.floor(Math.random() * colours.length)],
  }));
  const start = performance.now();

  function draw(now) {
    const elapsed = now - start;
    if (calm.matches || elapsed > LAUNCH_MS + FLIGHT_MS) {
      canvas.remove();
      return;
    }
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, width, height);
    for (const ember of embers) {
      const t = elapsed - ember.delay;
      if (t < 0) continue;
      const y = height + 8 - ember.lift * t + (gravity * t * t) / 2;
      if (y > height + 8) continue;
      const turn = Math.PI / 4 + ember.spin * t;
      context.setTransform(Math.cos(turn), Math.sin(turn), -Math.sin(turn), Math.cos(turn), ember.x + ember.drift * t, y);
      context.globalAlpha = Math.min(1, (2 * ember.lift) / gravity / t - 1 + 0.15);
      context.fillStyle = ember.colour;
      context.fillRect(-ember.size / 2, -ember.size / 2, ember.size, ember.size);
    }
    requestAnimationFrame(draw);
  }

  requestAnimationFrame(draw);
}

// Waits out the gates and any background tab, so nothing unlocks unseen.
async function announce({ title, particles }) {
  while (root.classList.contains('is-loading') || document.hidden) await wait(200);
  toast.querySelector('.achievement-title').textContent = title;
  const icon = document.querySelector(`.trophies [data-title="${CSS.escape(title)}"] svg`);
  toast.querySelector('.achievement-icon').replaceChildren(icon.cloneNode(true));
  toast.classList.toggle('is-grand', Boolean(particles));
  document.querySelector('.achievement-status').textContent = `Achievement Unlocked: ${title}`;
  toast.showPopover();
  remember('achievements', [...recall('achievements'), title]);
  if (particles && !calm.matches) burst();
  await wait(SHOW_MS);
  toast.classList.add('is-leaving');
  await wait(LEAVE_MS);
  toast.hidePopover();
  toast.classList.remove('is-leaving');
}

if (toast?.showPopover) {
  const unlocked = new Set(recall('achievements'));
  const device = matchMedia('(hover: hover) and (pointer: fine)').matches ? 'desktop' : 'mobile';
  const shelf = document.querySelector('.trophies');
  shelf.querySelectorAll(`[data-device]:not([data-device="${device}"])`).forEach((row) => row.remove());
  const rows = [...shelf.querySelectorAll('[data-title]')];
  let queue = Promise.resolve(); // One at a time, however close together they unlock.

  function stock() {
    const got = rows.filter((row) => unlocked.has(row.dataset.title));
    rows.forEach((row) => {
      row.classList.toggle('is-unlocked', got.includes(row));
      row.querySelector('.visually-hidden').textContent = got.includes(row) ? 'Unlocked' : 'Locked';
    });
    shelf.querySelector('.trophies-count').textContent = `${got.length} / ${rows.length}`;
  }

  JSON.parse(toast.dataset.achievements).forEach((achievement) => {
    if (unlocked.has(achievement.title) || (achievement.only && achievement.only !== device)) return;
    const unlock = () => {
      if (unlocked.has(achievement.title)) return;
      unlocked.add(achievement.title);
      stock();
      queue = queue.then(() => announce(achievement));
    };
    [achievement.when].flat().forEach((trigger) => listen(trigger, unlock));
  });

  // The copyright line turns into the way in. Without this script it stays plain text.
  const line = document.querySelector('[data-achievements-open]');
  const opener = Object.assign(document.createElement('button'), { type: 'button', className: 'trophies-open', textContent: line.textContent });
  opener.setAttribute('aria-label', `${line.textContent}: achievements`);
  // A pair of eyes glances about until the shelf has been opened once in this browser.
  if (!recall('peeked').length) {
    const eyes = Object.assign(document.createElement('span'), { className: 'trophies-peek', textContent: '👀' });
    eyes.setAttribute('aria-hidden', 'true');
    opener.append(' ', eyes);
  }
  line.replaceWith(opener);
  opener.addEventListener('click', () => {
    opener.querySelector('.trophies-peek')?.remove();
    remember('peeked', [true]);
    stock();
    shelf.showModal();
    document.dispatchEvent(new Event('achievements-open'));
  });
  shelf.addEventListener('click', (event) => {
    if (event.target === shelf) shelf.close();
  });
}
