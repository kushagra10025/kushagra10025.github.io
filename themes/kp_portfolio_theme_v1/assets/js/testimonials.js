// Testimonials: the arrows step one quote at a time and wrap at the ends, and the track moves on
// by itself after a pause. It holds while hovered, focused by keyboard, off screen or behind a
// dialog, and reduced motion starts it paused. Without this script the track scrolls by hand.
const track = document.querySelector('.quotes');

if (track) {
  const DELAY = 7000;
  const section = track.closest('.testimonials');
  const nav = section.querySelector('[data-quotes-nav]');
  const pause = nav.querySelector('[data-quotes-pause]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const hovers = matchMedia('(hover: hover)');
  let playing = !calm.matches;
  let timer = 0;

  function step(by) {
    const width = track.children[1]?.offsetLeft - track.children[0].offsetLeft;
    const end = track.scrollWidth - track.clientWidth;
    const here = track.scrollLeft;
    let top = here + by * width;
    if (here >= end - 2 && by > 0) top = 0;
    else if (here <= 2 && by < 0) top = end;
    track.scrollTo({ left: top, behavior: calm.matches ? 'instant' : 'smooth' });
  }

  function clear() {
    const box = section.getBoundingClientRect();
    return playing && !document.hidden && box.bottom > 0 && box.top < innerHeight
      && !(hovers.matches && section.matches(':hover'))
      && !section.querySelector(':focus-visible')
      && !document.querySelector('dialog[open]');
  }

  function arm() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (clear()) step(1);
      arm();
    }, DELAY);
  }

  function show() {
    pause.setAttribute('aria-pressed', !playing);
    pause.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} testimonials`);
  }

  // Quotes that all fit have nowhere to go.
  function fit() {
    nav.hidden = track.scrollWidth <= track.clientWidth + 2;
    if (nav.hidden) clearTimeout(timer);
    else arm();
  }

  nav.addEventListener('click', (event) => {
    const button = event.target.closest('[data-quotes-step]');
    if (button) step(Number(button.dataset.quotesStep));
  });
  pause.addEventListener('click', () => {
    playing = !playing;
    show();
    arm();
  });
  track.addEventListener('scroll', () => {
    if (!nav.hidden) arm(); // A full pause after any move, by hand or not.
  }, { passive: true });

  section.classList.add('is-live');
  show();
  fit();
  new ResizeObserver(fit).observe(track);
}
