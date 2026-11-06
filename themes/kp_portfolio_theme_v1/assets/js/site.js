// Theme toggle and site search, on every page. Both buttons stay hidden without JavaScript.
const root = document.documentElement;

function save(theme) {
  try {
    localStorage.setItem('theme', theme);
  } catch {}
}

function saved() {
  try {
    return localStorage.getItem('theme');
  } catch {
    return null;
  }
}

// The gates open as soon as the page is ready, after one short beat for the soul to fill.
if (root.classList.contains('is-loading')) {
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const loaded = new Promise((done) => {
    if (document.readyState === 'complete') done();
    else addEventListener('load', done, { once: true });
  });
  Promise.all([wait(550), Promise.race([loaded, wait(1100)])]).then(async () => {
    root.classList.add('is-open');
    await wait(600);
    root.classList.remove('is-loading', 'is-open');
  });
}

// Hero tagline: a line too long for its row shrinks until it fits, then wraps if it would get too small.
// Phones wrap it at full size, and so does the page without this script.
const tagline = document.querySelector('.hero-tagline');

function fitTagline() {
  tagline.style.removeProperty('--fit');
  tagline.style.whiteSpace = 'nowrap';
  const text = document.createRange();
  text.selectNodeContents(tagline);
  // Real widths and a little slack: rounded ones call a line that overflows by a fraction a fit.
  const fit = (tagline.getBoundingClientRect().width / text.getBoundingClientRect().width) * 0.99;
  tagline.style.whiteSpace = '';
  tagline.style.setProperty('--fit', Math.min(Math.max(fit, 0.5), 1));
}

if (tagline) {
  fitTagline();
  document.fonts.ready.then(fitTagline);
  addEventListener('resize', fitTagline);
}

// The tab bar's More sheet closes behind a link, which may only glide along this page.
document.querySelector('.tabbar-sheet')?.addEventListener('click', (event) => {
  if (event.target.closest('a')) event.currentTarget.hidePopover();
});

// Experience: one role's panel at a time. Without this script they all stay open.
const stops = [...document.querySelectorAll('[data-role]')];

function showRole(stop) {
  stops.forEach((other) => {
    const open = other === stop;
    other.setAttribute('aria-expanded', open);
    document.querySelector(other.hash).hidden = !open;
  });
}

stops.forEach((stop) => {
  stop.setAttribute('aria-controls', stop.hash.slice(1));
  stop.addEventListener('click', (event) => {
    event.preventDefault();
    showRole(stop);
    document.querySelector(stop.hash).scrollIntoView({ block: 'nearest' }); // The lane can push a panel off a phone's screen.
  });
});
if (stops.length) {
  showRole(stops[0]);
  // Cues that the other stops open too; without this script there is nothing to switch.
  stops[0].closest('.lane').classList.add('is-live');
  const hint = document.querySelector('.lane-hint');
  if (hint) hint.hidden = false;
}

const toggle = document.querySelector('[data-theme-toggle]');

function labelToggle() {
  const label = `Switch to ${root.dataset.theme === 'dark' ? 'light' : 'dark'} mode`;
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
}

toggle.hidden = false;
labelToggle();
toggle.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  save(root.dataset.theme);
  labelToggle();
});

// Animated covers start as stills. Hover or focus previews them unless reduced motion
// is set; the button plays them for anyone, on any input.
const calm = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelectorAll('.cover-toggle').forEach((button) => {
  const img = button.parentElement.querySelector('img');
  const card = button.closest('.card');
  const still = img.getAttribute('src');
  let previewing = false;

  function sync() {
    const playing = button.getAttribute('aria-pressed') === 'true' || (previewing && !calm.matches);
    const src = playing ? img.dataset.motion : still;
    if (img.getAttribute('src') !== src) img.src = src;
  }

  function preview(on) {
    previewing = on;
    sync();
  }

  button.hidden = false;
  button.addEventListener('click', () => {
    button.setAttribute('aria-pressed', button.getAttribute('aria-pressed') !== 'true');
    sync();
  });
  card?.addEventListener('mouseenter', () => preview(true));
  card?.addEventListener('mouseleave', () => preview(false));
  card?.addEventListener('focusin', () => preview(true));
  card?.addEventListener('focusout', () => preview(false));
});

const dialog = document.querySelector('.search');
const input = dialog.querySelector('input');
const list = dialog.querySelector('.search-results');
const status = dialog.querySelector('.search-status');
const opener = document.querySelector('[data-search-open]');
let index = null;

const FAILED = 'Search couldn’t load. Check your connection and try again.';

async function load() {
  index ??= fetch(dialog.dataset.index).then((response) => {
    if (!response.ok) throw new Error(response.statusText);
    return response.json();
  }).then((items) =>
    items.map((item) => ({
      ...item,
      lowerTitle: item.title.toLowerCase(),
      lowerTags: item.tags.toLowerCase(),
      lowerText: item.text.toLowerCase(),
    })));
  return index;
}

function open() {
  if (dialog.open) return;
  dialog.showModal();
  input.select();
  load().catch(() => {
    index = null;
    status.textContent = FAILED;
  });
}

function score(item, terms) {
  let total = 0;
  for (const term of terms) {
    let best = 0;
    if (item.lowerTitle.startsWith(term)) best = 12;
    else if (item.lowerTitle.includes(term)) best = 8;
    else if (item.lowerTags.includes(term)) best = 4;
    else if (item.lowerText.includes(term)) best = 1;
    if (!best) return 0;
    total += best;
  }
  return total;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Appends text with each match wrapped in <mark>. Built from nodes, so index text stays text.
function highlight(parent, text, terms) {
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  text.split(pattern).forEach((part, i) => {
    if (i % 2) parent.append(Object.assign(document.createElement('mark'), { textContent: part }));
    else parent.append(part);
  });
}

function snippet(item, terms) {
  const at = Math.min(...terms.map((term) => item.lowerText.indexOf(term)).filter((i) => i >= 0));
  if (!Number.isFinite(at) || at < 60) return item.text.slice(0, 140);
  return `…${item.text.slice(at - 50, at + 90)}`;
}

function row(item, terms) {
  const li = document.createElement('li');
  const link = Object.assign(document.createElement('a'), { href: item.url });
  const where = Object.assign(document.createElement('span'), { className: 'where', textContent: item.where });
  const title = Object.assign(document.createElement('span'), { className: 'title' });
  const text = Object.assign(document.createElement('span'), { className: 'snippet' });
  highlight(title, item.title, terms);
  highlight(text, snippet(item, terms), terms);
  link.append(where, title, text);
  li.append(link);
  return li;
}

async function search() {
  const query = input.value.trim().toLowerCase();
  const terms = query.split(/\s+/).filter(Boolean);
  if (!terms.length) {
    list.replaceChildren();
    status.textContent = '';
    return;
  }
  const items = await load();
  if (input.value.trim().toLowerCase() !== query) return; // A newer keystroke took over.
  const matches = items
    .map((item) => ({ item, points: score(item, terms) }))
    .filter((match) => match.points)
    .sort((a, b) => b.points - a.points);
  const found = matches.slice(0, 12);
  list.replaceChildren(...found.map((match) => row(match.item, terms)));
  if (!found.length) status.textContent = `Nothing found for “${input.value.trim()}”. Try a project, skill or game name.`;
  else if (found.length < matches.length) status.textContent = `${found.length} of ${matches.length} results`;
  else status.textContent = found.length === 1 ? '1 result' : `${found.length} results`;
}

opener.hidden = false;
opener.addEventListener('click', open);
input.addEventListener('input', () => search().catch(() => {
  index = null;
  status.textContent = FAILED;
}));

// The dialog fills its own box, so a click landing on the dialog itself is the backdrop.
dialog.addEventListener('click', (event) => {
  if (event.target === dialog || event.target.closest('a')) dialog.close();
});

dialog.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  event.preventDefault();
  const stops = [input, ...list.querySelectorAll('a')];
  const at = stops.indexOf(document.activeElement);
  const step = event.key === 'ArrowDown' ? 1 : -1;
  stops[(at + step + stops.length) % stops.length].focus();
});

const legend = document.querySelector('.shortcuts');
const legendOpener = document.querySelector('[data-shortcuts-open]');
const menu = [...document.querySelectorAll('.site-header nav a')];

const coloursRow = legend.querySelector('[data-colours]');
const keysSwitch = legend.querySelector('[data-keys]');

// The row only exists for someone who has already found a game's colours.
function showLegend() {
  coloursRow.hidden = !root.dataset.game;
  legend.showModal();
}

function originalColours() {
  delete root.dataset.game;
  try {
    localStorage.removeItem('game');
  } catch {}
  legend.close();
}

// Single keys can be turned off, for speech input and slips. Ctrl K always works.
function setKeys(on) {
  root.toggleAttribute('data-keys-off', !on);
  keysSwitch.checked = on;
}

try {
  setKeys(localStorage.getItem('keys') !== 'off');
} catch {}

keysSwitch.addEventListener('change', () => {
  setKeys(keysSwitch.checked);
  try {
    localStorage.setItem('keys', keysSwitch.checked ? 'on' : 'off');
  } catch {}
});

coloursRow.querySelector('button').addEventListener('click', originalColours);
legendOpener.hidden = false;
legendOpener.addEventListener('click', showLegend);
legend.addEventListener('click', (event) => {
  if (event.target === legend) legend.close();
});

function press(key) {
  if (key === '?') showLegend();
  else if (key === 'g') originalColours();
  else if (key === 't') toggle.click();
  else if (key === 'r') window.open(legend.dataset.resume, '_blank', 'noopener');
  else if (key === '0') document.dispatchEvent(new CustomEvent('glide-top'));
  else menu[key - 1]?.click();
}

addEventListener('keydown', (event) => {
  const typing = event.target.closest?.('input:not([type="radio"]), textarea, [contenteditable]');
  const modified = event.ctrlKey || event.metaKey;
  const keysOff = root.hasAttribute('data-keys-off');
  if ((modified && event.key.toLowerCase() === 'k') || (event.key === '/' && !typing && !keysOff)) {
    event.preventDefault();
    if (legend.open) legend.close();
    open();
    return;
  }
  if (keysOff || typing || modified || event.altKey || event.repeat || document.querySelector('dialog[open]')) return;
  const key = event.key.toLowerCase();
  if (!/^[?trg0-9]$/.test(key) || (key === 'r' && !legend.dataset.resume) || (key === 'g' && !root.dataset.game)) return;
  event.preventDefault();
  press(key);
});

// Pages without the home script still go back to the top.
if (!document.querySelector('.hero')) {
  document.addEventListener('glide-top', () => scrollTo({ top: 0 }));
}
