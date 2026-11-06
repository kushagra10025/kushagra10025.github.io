// Highlights the nav link for the section being read on the home page.
const links = [...document.querySelectorAll('.site-header a[href*="#"], .tabbar a[href*="#"]')]
  .filter((link) => document.querySelector(link.hash)); // A menu entry can name a section that has no content yet.
const targets = links.map((link) => document.querySelector(link.hash));
let pending = false;

function update() {
  pending = false;
  const line = window.innerHeight * 0.25;
  // The reached section nearest the line, by position: the tab bar lists links out of page order.
  const reached = targets.filter((target) => target.getBoundingClientRect().top <= line);
  const active = reached.reduce((best, target) => (
    target.getBoundingClientRect().top > best.getBoundingClientRect().top ? target : best
  ), reached[0]);
  links.forEach((link, i) => {
    if (targets[i] === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function schedule() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(update);
}

addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', schedule);
update();

// Soothing movement between sections: links and keys glide there, and a wheel or swipe that
// comes to rest very near a section settles onto it. Touch screens scroll freely. Any new input
// hands control straight back.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const header = document.querySelector('.site-header');
const games = document.querySelector('.games');
const stops = [...document.querySelectorAll('.hero, main > .section')];
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const snap = (t) => 1 - (1 - t) ** 3;
const KEY_GLIDE = 250;
let flight = 0;
let idle = 0;
let felt = false;

function landing(stop) {
  if (stop.matches('.hero')) return 0;
  const clearance = stop.matches('.is-live') ? 0 : header.offsetHeight;
  return Math.max(stop.getBoundingClientRect().top + scrollY - clearance, 0);
}

function glide(top, duration, curve = ease) {
  cancelAnimationFrame(flight);
  if (calm.matches) {
    scrollTo({ top, behavior: 'instant' });
    return;
  }
  const from = scrollY;
  const start = performance.now();
  function step(now) {
    const t = Math.min((now - start) / duration, 1);
    scrollTo({ top: from + (top - from) * curve(t), behavior: 'instant' });
    if (t < 1) flight = requestAnimationFrame(step);
  }
  flight = requestAnimationFrame(step);
}

function glideTo(stop, byKey) {
  if (byKey) {
    glide(landing(stop), KEY_GLIDE, snap);
    return;
  }
  const distance = Math.abs(landing(stop) - scrollY);
  glide(landing(stop), Math.min(600 + distance * 0.12, 1100));
}

// Short hops resolve quickly, so the page never creeps after the reader has stopped.
function settleOn(top) {
  glide(top, Math.min(240 + Math.abs(top - scrollY) * 0.6, 450));
}

function settle() {
  felt = false;
  if (calm.matches || document.querySelector('dialog[open]')) return;
  const box = games?.getBoundingClientRect();
  if (box && games.matches('.is-live') && box.top < -2 && box.bottom > innerHeight + 2) {
    // Inside the track, come to rest on the nearest record.
    // Early in the hold past the last record it eases back; further on it lets the visitor through.
    const step = innerHeight / 2;
    const last = games.querySelectorAll('.game').length - 1;
    if (-box.top / step < last + 0.6) settleOn(scrollY + box.top + Math.min(Math.round(-box.top / step), last) * step);
    return;
  }
  const reach = innerHeight * 0.09;
  const near = stops.find((stop) => Math.abs(landing(stop) - scrollY) < reach);
  if (near && Math.abs(landing(near) - scrollY) > 2) settleOn(landing(near));
}

function release() {
  cancelAnimationFrame(flight);
  felt = false;
}

addEventListener('wheel', () => {
  cancelAnimationFrame(flight);
  felt = true;
}, { passive: true });
addEventListener('touchstart', release, { passive: true });
addEventListener('mousedown', release);
addEventListener('keydown', (event) => {
  if (/^(Arrow|Page|Home|End| )/.test(event.key)) release();
});
addEventListener('scroll', () => {
  clearTimeout(idle);
  if (felt) idle = setTimeout(settle, 280);
}, { passive: true });

document.addEventListener('click', (event) => {
  const link = event.target.closest?.('a[href*="#"]');
  if (!link || event.defaultPrevented || link.pathname !== location.pathname) return;
  const stop = document.querySelector(link.hash);
  if (!stop?.matches('.hero, .section')) return;
  event.preventDefault();
  history.pushState(null, '', link.hash);
  glideTo(stop, event.detail === 0); // Zero means the click came from the keyboard.
  stop.setAttribute('tabindex', '-1');
  stop.focus({ preventScroll: true });
});

document.addEventListener('glide-top', () => glideTo(stops[0], true));

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ((key !== 'j' && key !== 'k') || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  if (document.documentElement.hasAttribute('data-keys-off')) return;
  if (event.target.closest?.('input, textarea, [contenteditable]') || document.querySelector('dialog[open]')) return;
  const here = stops.findLastIndex((stop) => landing(stop) <= scrollY + 4);
  const next = stops[Math.min(Math.max(here + (key === 'j' ? 1 : -1), 0), stops.length - 1)];
  glideTo(next, true);
});
