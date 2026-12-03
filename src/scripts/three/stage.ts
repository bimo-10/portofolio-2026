import * as THREE from 'three';

export interface StageOptions {
  canvas: HTMLCanvasElement;
  /** Element whose visibility controls the render loop (defaults to the canvas). */
  observeEl?: HTMLElement;
  dprMax?: number;
  fov?: number;
  onFrame: (elapsed: number, delta: number) => void;
  onResize?: (width: number, height: number) => void;
}

export interface Stage {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  reducedMotion: boolean;
  /** Request a single frame (used in reduced-motion mode or while paused). */
  invalidate: () => void;
  /** Register a disposable resource to be released on destroy. */
  track: <T extends { dispose: () => void }>(item: T) => T;
  /** Register an extra cleanup callback (listeners etc.). */
  onDestroy: (fn: () => void) => void;
  destroy: () => void;
}

export function supportsWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2') || probe.getContext('webgl'));
  } catch {
    return false;
  }
}

/** Shared renderer/loop scaffolding for the section scenes. Returns null without WebGL. */
export function createStage(options: StageOptions): Stage | null {
  const { canvas, onFrame, onResize } = options;
  const observeEl = options.observeEl ?? canvas;
  if (!supportsWebGL()) return null;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return null;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, options.dprMax ?? 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(options.fov ?? 35, 1, 0.1, 100);

  const disposables: Array<{ dispose: () => void }> = [];
  const cleanups: Array<() => void> = [];

  let visible = false;
  let running = false;
  let frame = 0;
  let pending = 0;
  let lastTime = 0;
  let elapsed = 0;
  let destroyed = false;

  const resize = (notify = true) => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (notify) onResize?.(width, height);
  };

  const renderFrame = (delta: number) => {
    onFrame(elapsed, delta);
    renderer.render(scene, camera);
  };

  const loop = () => {
    if (!running) return;
    const now = performance.now();
    const delta = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += delta;
    renderFrame(delta);
    frame = window.requestAnimationFrame(loop);
  };

  const start = () => {
    if (running || destroyed || reducedMotion || !visible || document.hidden) return;
    running = true;
    lastTime = performance.now();
    frame = window.requestAnimationFrame(loop);
  };

  const stop = () => {
    running = false;
    window.cancelAnimationFrame(frame);
  };

  const invalidate = () => {
    if (running || destroyed || pending) return;
    pending = window.requestAnimationFrame(() => {
      pending = 0;
      if (!destroyed) renderFrame(0.016);
    });
  };

  const intersection = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    if (visible) {
      start();
      invalidate();
    } else {
      stop();
    }
  });
  intersection.observe(observeEl);

  const resizeObserver = new ResizeObserver(() => {
    resize();
    invalidate();
  });
  resizeObserver.observe(canvas);

  const onVisibility = () => {
    if (document.hidden) stop();
    else start();
  };
  document.addEventListener('visibilitychange', onVisibility);

  // The ResizeObserver fires once after observe(), which notifies onResize;
  // size the renderer now without calling back into a half-built scene.
  resize(false);

  return {
    renderer,
    scene,
    camera,
    reducedMotion,
    invalidate,
    track: (item) => {
      disposables.push(item);
      return item;
    },
    onDestroy: (fn) => {
      cleanups.push(fn);
    },
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      stop();
      window.cancelAnimationFrame(pending);
      intersection.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      cleanups.forEach((fn) => fn());
      disposables.forEach((item) => item.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}

/** Basic warm-paper lighting rig shared by the section scenes. */
export function addPaperLights(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight(0xfff6e6, 0x8fd6d4, 1.3));
  const key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(4, 6, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fd6d4, 1.2);
  rim.position.set(-6, -2, -4);
  scene.add(rim);
}

export const PALETTE = {
  accent: 0x0b5d61,
  accent2: 0x8fd6d4,
  accent3: 0xc9e2de,
  deep: 0x0b3e3f,
  ink: 0x0b1c1b,
  paper: 0xfbf7ee,
  line: 0xd8d2c5,
};
