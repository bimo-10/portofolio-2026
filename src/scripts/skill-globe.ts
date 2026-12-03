/**
 * DOM-based 3D tag sphere. Tags are distributed on a Fibonacci sphere and
 * projected with CSS transforms, so text stays crisp and no WebGL is needed.
 */
export function mountSkillGlobe(container: HTMLElement): () => void {
  const tags = Array.from(container.querySelectorAll<HTMLElement>('[data-globe-tag]'));
  if (tags.length === 0) return () => {};

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const points = tags.map((_, index) => {
    const n = tags.length;
    const y = 1 - (index / Math.max(n - 1, 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = Math.PI * (3 - Math.sqrt(5)) * index;
    return { x: Math.cos(theta) * r, y, z: Math.sin(theta) * r };
  });

  // Rotation as accumulated angles around the X and Y axes.
  let angleX = -0.25;
  let angleY = 0;
  let velocityX = 0;
  let velocityY = reducedMotion ? 0 : 0.0035;
  const autoSpeed = reducedMotion ? 0 : 0.0035;

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let pointerId: number | null = null;
  let radius = 0;
  let frame = 0;
  let running = false;
  let visible = false;

  const measure = () => {
    radius = container.clientWidth * 0.4;
  };

  const render = () => {
    const cosX = Math.cos(angleX);
    const sinX = Math.sin(angleX);
    const cosY = Math.cos(angleY);
    const sinY = Math.sin(angleY);

    for (let i = 0; i < tags.length; i += 1) {
      const p = points[i];
      // Rotate around Y then X.
      const x1 = p.x * cosY + p.z * sinY;
      const z1 = -p.x * sinY + p.z * cosY;
      const y2 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;

      const depth = (z2 + 1) / 2; // 0 = back, 1 = front
      const scale = 0.62 + depth * 0.55;
      const tag = tags[i];
      tag.style.transform = `translate3d(${(x1 * radius).toFixed(1)}px, ${(y2 * radius).toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      tag.style.opacity = (0.22 + depth * 0.78).toFixed(3);
      tag.style.zIndex = String(Math.round(depth * 100));
      tag.style.filter = depth < 0.35 ? `blur(${((0.35 - depth) * 3).toFixed(2)}px)` : '';
      tag.classList.toggle('is-front', depth > 0.82);
    }
  };

  const tick = () => {
    if (!running) return;
    if (!dragging) {
      velocityY += (autoSpeed - velocityY) * 0.02;
      velocityX *= 0.95;
    }
    angleY += velocityY;
    angleX = Math.max(-1.1, Math.min(1.1, angleX + velocityX));
    render();
    frame = window.requestAnimationFrame(tick);
  };

  const start = () => {
    if (running || !visible || document.hidden) return;
    running = true;
    frame = window.requestAnimationFrame(tick);
  };

  const stop = () => {
    running = false;
    window.cancelAnimationFrame(frame);
  };

  const onPointerDown = (event: PointerEvent) => {
    dragging = true;
    pointerId = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
    container.classList.add('is-dragging');
    container.setPointerCapture?.(event.pointerId);
    if (!reducedMotion) start();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!dragging || event.pointerId !== pointerId) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    velocityY = dx * 0.006;
    velocityX = -dy * 0.006;
    if (reducedMotion) {
      angleY += velocityY;
      angleX = Math.max(-1.1, Math.min(1.1, angleX + velocityX));
      render();
    }
  };

  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;
    dragging = false;
    pointerId = null;
    container.classList.remove('is-dragging');
    if (reducedMotion) {
      velocityX = 0;
      velocityY = 0;
    }
  };

  const onVisibilityChange = () => {
    if (document.hidden) stop();
    else start();
  };

  const observer = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (visible && !reducedMotion) start();
    else stop();
  });
  observer.observe(container);

  const resizeObserver = new ResizeObserver(() => {
    measure();
    render();
  });
  resizeObserver.observe(container);

  container.addEventListener('pointerdown', onPointerDown);
  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('pointerup', onPointerUp);
  container.addEventListener('pointercancel', onPointerUp);
  document.addEventListener('visibilitychange', onVisibilityChange);

  measure();
  render();
  container.classList.add('is-ready');

  return () => {
    stop();
    observer.disconnect();
    resizeObserver.disconnect();
    container.removeEventListener('pointerdown', onPointerDown);
    container.removeEventListener('pointermove', onPointerMove);
    container.removeEventListener('pointerup', onPointerUp);
    container.removeEventListener('pointercancel', onPointerUp);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
