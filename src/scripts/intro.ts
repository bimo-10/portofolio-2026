/**
 * Space intro with handwritten multilingual greetings.
 * Plays only when the inline head script set <html data-intro="play">
 * (home page, first visit this session, no reduced motion).
 */

interface Star {
  x: number; // world units, about ±1.6 around the camera axis
  y: number;
  z: number; // depth: NEAR (at the camera) .. FAR
  px: number; // last projected screen position, for motion trails
  py: number;
  size: number;
  tint: string; // "r, g, b"
}

interface Nebula {
  x: number; // world position, drawn with light parallax
  y: number;
  radius: number; // relative to the shorter screen side
  sprite: HTMLCanvasElement;
  alpha: number;
}

const NEAR = 0.04;
const FAR = 1;
const CRUISE_SPEED = 0.16; // depth units per second
const WARP_FACTOR = 30;
const STAR_TINTS = ['232, 244, 243', '232, 244, 243', '232, 244, 243', '190, 232, 230', '255, 236, 214'];

// Keep in sync with the .intro-word animation durations in global.css.
const WRITE_MS = 480;
const HOLD_MS = 200;
const OUT_MS = 180;
const FIRST_HOLD_MS = 600;
const LAST_HOLD_MS = 700;
const WARP_MS = 750;
const SAFETY_MS = 10000;

let running = false;

export function playIntro() {
  const root = document.documentElement;
  const overlay = document.querySelector<HTMLElement>('[data-intro-overlay]');
  if (!overlay) return;

  if (root.dataset.intro !== 'play' || running) {
    if (root.dataset.intro !== 'play') overlay.remove();
    return;
  }
  running = true;

  try {
    sessionStorage.setItem('introSeen', '1');
  } catch {
    /* storage blocked: the head script already treats that as seen next time */
  }

  const canvas = overlay.querySelector<HTMLCanvasElement>('[data-intro-stars]');
  const wordEl = overlay.querySelector<HTMLElement>('[data-intro-word]');
  const skip = overlay.querySelector<HTMLButtonElement>('[data-intro-skip]');
  const ctx = canvas?.getContext('2d') ?? null;

  let words: string[] = [];
  try {
    words = JSON.parse(wordEl?.dataset.words ?? '[]');
  } catch {
    words = ['Halo'];
  }

  const timers: number[] = [];
  const later = (fn: () => void, ms: number) => {
    timers.push(window.setTimeout(fn, ms));
  };

  // ---------- 3D star field ----------
  const isSmall = window.matchMedia('(max-width: 700px)').matches;
  const count = isSmall ? 220 : 420;

  const spawn = (star: Star, z: number) => {
    star.x = (Math.random() * 2 - 1) * 1.6;
    star.y = (Math.random() * 2 - 1) * 1.6;
    star.z = z;
    star.px = Number.NaN; // no trail until it has been projected once
    star.py = Number.NaN;
    star.size = 0.5 + Math.random() * 1.1;
    star.tint = STAR_TINTS[Math.floor(Math.random() * STAR_TINTS.length)];
  };

  const stars: Star[] = Array.from({ length: count }, () => {
    const star = {} as Star;
    spawn(star, NEAR + Math.random() * (FAR - NEAR));
    return star;
  });

  // Soft nebula clouds, pre-rendered once so each frame is a cheap drawImage.
  const makeSprite = (rgb: string) => {
    const size = 256;
    const sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const g = sprite.getContext('2d');
    if (g) {
      const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      gradient.addColorStop(0, `rgba(${rgb}, 1)`);
      gradient.addColorStop(0.35, `rgba(${rgb}, 0.45)`);
      gradient.addColorStop(1, `rgba(${rgb}, 0)`);
      g.fillStyle = gradient;
      g.fillRect(0, 0, size, size);
    }
    return sprite;
  };

  const nebulae: Nebula[] = [
    { x: -0.55, y: -0.25, radius: 1.1, sprite: makeSprite('11, 93, 97'), alpha: 0.55 },
    { x: 0.6, y: 0.3, radius: 0.9, sprite: makeSprite('143, 214, 212'), alpha: 0.16 },
    { x: 0.15, y: -0.6, radius: 0.8, sprite: makeSprite('58, 45, 107'), alpha: 0.35 },
  ];

  let width = 0;
  let height = 0;
  let dpr = 1;
  const resize = () => {
    if (!canvas || !ctx) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();

  // Camera steering: pointer on desktop, a slow automatic drift otherwise.
  let pointerX = 0;
  let pointerY = 0;
  let hasPointer = false;
  let steerX = 0;
  let steerY = 0;
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    hasPointer = true;
    pointerX = event.clientX / width - 0.5;
    pointerY = event.clientY / height - 0.5;
  };

  let warpStart = 0;
  let frame = 0;
  let paused = false;
  let lastTime = 0;
  let travelled = 0; // total depth flown, drives the nebula approach

  const draw = (time: number) => {
    frame = 0;
    if (!ctx || paused) return;

    const dt = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    const seconds = time / 1000;

    const warp = warpStart ? Math.min((time - warpStart) / WARP_MS, 1) : 0;
    const speed = CRUISE_SPEED * (1 + (WARP_FACTOR - 1) * warp * warp);
    travelled += speed * dt;

    // Steering: the vanishing point leans toward the pointer (or drifts on its own).
    const targetX = hasPointer ? pointerX : Math.sin(seconds * 0.35) * 0.35;
    const targetY = hasPointer ? pointerY : Math.cos(seconds * 0.27) * 0.25;
    steerX += (targetX - steerX) * Math.min(dt * 2.5, 1);
    steerY += (targetY - steerY) * Math.min(dt * 2.5, 1);

    const short = Math.min(width, height);
    const focal = short * 0.55;
    const cx = width / 2 - steerX * width * 0.16;
    const cy = height / 2 - steerY * height * 0.16;

    // Gentle camera roll.
    const roll = Math.sin(seconds * 0.4) * 0.1 + steerX * 0.12;
    const cos = Math.cos(roll);
    const sin = Math.sin(roll);

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, width, height);

    // Nebulae: far away, slowly growing as we approach, flaring out during the warp.
    ctx.globalCompositeOperation = 'lighter';
    const approach = 1 + Math.min(travelled, 3) * 0.08 + warp * warp * 1.5;
    for (const cloud of nebulae) {
      const nx = cloud.x * cos - cloud.y * sin;
      const ny = cloud.x * sin + cloud.y * cos;
      const size = cloud.radius * short * 2 * approach;
      ctx.globalAlpha = cloud.alpha * (1 - warp * 0.7);
      ctx.drawImage(
        cloud.sprite,
        cx + nx * short * 0.6 * approach - size / 2,
        cy + ny * short * 0.6 * approach - size / 2,
        size,
        size,
      );
    }
    ctx.globalAlpha = 1;

    // Stars: perspective projection with motion trails.
    ctx.lineCap = 'round';
    for (const star of stars) {
      star.z -= speed * dt;
      if (star.z <= NEAR) {
        spawn(star, FAR);
        continue;
      }

      const rx = star.x * cos - star.y * sin;
      const ry = star.x * sin + star.y * cos;
      const sx = cx + (rx / star.z) * focal;
      const sy = cy + (ry / star.z) * focal;

      if (sx < -80 || sx > width + 80 || sy < -80 || sy > height + 80) {
        spawn(star, FAR);
        continue;
      }

      const nearness = 1 - (star.z - NEAR) / (FAR - NEAR); // 0 far .. 1 at the camera
      const fadeIn = Math.min(nearness * 4, 1);
      const alpha = Math.min(1, (0.25 + nearness * 0.9) * fadeIn + warp * 0.3);
      const radius = star.size * (0.35 + nearness * nearness * 2.2);

      if (!Number.isNaN(star.px)) {
        ctx.strokeStyle = `rgba(${star.tint}, ${alpha})`;
        ctx.lineWidth = radius * 2;
        ctx.beginPath();
        ctx.moveTo(star.px, star.py);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${star.tint}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      star.px = sx;
      star.py = sy;
    }
    ctx.globalCompositeOperation = 'source-over';

    frame = window.requestAnimationFrame(draw);
  };

  const startLoop = () => {
    if (!frame && ctx) frame = window.requestAnimationFrame(draw);
  };

  const onVisibility = () => {
    paused = document.hidden;
    if (!paused) startLoop();
  };

  // ---------- Greetings ----------
  const showWord = (index: number) => {
    if (!wordEl || index >= words.length) {
      finish();
      return;
    }
    wordEl.textContent = words[index];
    wordEl.classList.remove('is-out', 'is-writing');
    void wordEl.offsetWidth; // restart the CSS animation
    wordEl.classList.add('is-writing');

    const isFirst = index === 0;
    const isLast = index === words.length - 1;
    const hold = isFirst ? FIRST_HOLD_MS : isLast ? LAST_HOLD_MS : HOLD_MS;

    if (isLast) {
      later(finish, WRITE_MS + hold);
      return;
    }
    later(() => wordEl.classList.add('is-out'), WRITE_MS + hold);
    later(() => showWord(index + 1), WRITE_MS + hold + OUT_MS);
  };

  // ---------- Exit ----------
  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    timers.forEach((id) => window.clearTimeout(id));
    timers.length = 0;

    warpStart = performance.now();
    overlay!.classList.add('is-leaving');
    wordEl?.classList.add('is-out');

    window.setTimeout(() => {
      window.cancelAnimationFrame(frame);
      frame = 0;
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('astro:before-swap', abort);
      overlay!.remove();
      delete root.dataset.intro;
      running = false;
      window.dispatchEvent(new CustomEvent('aji:intro-done'));
    }, WARP_MS);
  }

  function onKey(event: KeyboardEvent) {
    if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      finish();
    }
  }

  // Navigating away mid-intro: tear down immediately.
  function abort() {
    finished = true;
    timers.forEach((id) => window.clearTimeout(id));
    window.cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVisibility);
    delete root.dataset.intro;
    running = false;
  }

  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVisibility);
  document.addEventListener('astro:before-swap', abort, { once: true });
  overlay.addEventListener('click', finish);
  skip?.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });

  startLoop();
  later(() => showWord(0), 350);
  later(finish, SAFETY_MS);
}
