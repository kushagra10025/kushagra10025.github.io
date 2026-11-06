// Souls drifting up behind the hero name. Static sky without this script or with reduced motion.
const canvas = document.querySelector('.souls');
const still = matchMedia('(prefers-reduced-motion: reduce)');

if (canvas) {
  const context = canvas.getContext('2d');
  const souls = [];
  let width = 0;
  let height = 0;
  let frame = 0;
  let onScreen = false;

  function spawn(soul, anywhere) {
    soul.x = Math.random() * width;
    soul.y = anywhere ? Math.random() * height : height + 10;
    soul.size = 0.8 + Math.random() * 2.2;
    soul.speed = 0.15 + Math.random() * 0.45;
    soul.phase = Math.random() * Math.PI * 2;
    return soul;
  }

  function resize() {
    width = canvas.width = canvas.offsetWidth;
    height = canvas.height = canvas.offsetHeight;
    const count = Math.round(width / 26);
    while (souls.length < count) souls.push(spawn({}, true));
    souls.length = count;
  }

  function draw() {
    context.clearRect(0, 0, width, height);
    context.fillStyle = getComputedStyle(canvas).color;
    for (const soul of souls) {
      soul.y -= soul.speed;
      soul.phase += 0.012;
      if (soul.y < -10) spawn(soul, false);
      context.globalAlpha = Math.min(1, soul.y / height + 0.1) * (0.5 + Math.sin(soul.phase * 3) * 0.35);
      context.beginPath();
      context.arc(soul.x + Math.sin(soul.phase) * 14, soul.y, soul.size, 0, Math.PI * 2);
      context.fill();
    }
    frame = requestAnimationFrame(draw);
  }

  // Only runs while the hero is on screen, and stops at once if reduced motion is turned on.
  function run() {
    cancelAnimationFrame(frame);
    context.clearRect(0, 0, width, height);
    if (onScreen && !still.matches) draw();
  }

  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    run();
  }).observe(canvas);
  still.addEventListener('change', run);

  resize();
  addEventListener('resize', resize);
}
