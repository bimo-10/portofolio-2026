import * as THREE from 'three';

const PALETTE = {
  accent: 0x0b5d61,
  accent2: 0x8fd6d4,
  accent3: 0xc9e2de,
  deep: 0x0b3e3f,
  ink: 0x0b1c1b,
  paper: 0xfbf7ee,
};

interface Floater {
  mesh: THREE.Mesh;
  base: THREE.Vector3;
  speed: number;
  phase: number;
  spin: THREE.Vector3;
}

function supportsWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    return Boolean(probe.getContext('webgl2') || probe.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Mounts the interactive hero scene into the given canvas.
 * Returns a cleanup function that releases every GPU resource and listener.
 */
export function mountHeroScene(canvas: HTMLCanvasElement, hero: HTMLElement): () => void {
  if (!supportsWebGL()) {
    canvas.hidden = true;
    return () => {};
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isSmall = window.matchMedia('(max-width: 900px)').matches;
  // With a transparent cut-out portrait the cluster orbits behind the person instead of hiding behind a frame.
  const cutout = hero.querySelector<HTMLElement>('.hero-cutout');

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    canvas.hidden = true;
    return () => {};
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.25 : 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  // Lighting: warm paper ambience + a cool key light.
  scene.add(new THREE.HemisphereLight(0xfff6e6, 0x8fd6d4, 1.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(4, 6, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fd6d4, 1.6);
  rim.position.set(-6, -2, -4);
  scene.add(rim);

  // Simple procedural environment so physical materials have something to reflect.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(PALETTE.paper);
  const envLightA = new THREE.Mesh(
    new THREE.SphereGeometry(1, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  envLightA.position.set(3, 4, 3);
  envLightA.scale.setScalar(2);
  envScene.add(envLightA);
  const envLightB = new THREE.Mesh(
    new THREE.SphereGeometry(1, 16, 16),
    new THREE.MeshBasicMaterial({ color: PALETTE.accent2 }),
  );
  envLightB.position.set(-4, -2, 2);
  envLightB.scale.setScalar(2.5);
  envScene.add(envLightB);
  const envTexture = pmrem.fromScene(envScene, 0.04).texture;
  scene.environment = envTexture;
  envLightA.geometry.dispose();
  (envLightA.material as THREE.Material).dispose();
  envLightB.geometry.dispose();
  (envLightB.material as THREE.Material).dispose();

  const root = new THREE.Group();
  scene.add(root);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material>(item: T): T => {
    if (item instanceof THREE.BufferGeometry) geometries.push(item);
    else materials.push(item);
    return item;
  };

  // Hero object: a faceted glass gem with an inner core.
  const gemGeometry = track(new THREE.IcosahedronGeometry(1.75, 1));
  const gemMaterial = track(
    new THREE.MeshPhysicalMaterial({
      color: PALETTE.accent2,
      metalness: 0.05,
      roughness: 0.08,
      transmission: 0.92,
      thickness: 1.4,
      ior: 1.45,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      flatShading: true,
      attenuationColor: new THREE.Color(PALETTE.accent),
      attenuationDistance: 2.4,
    }),
  );
  const gem = new THREE.Mesh(gemGeometry, gemMaterial);
  root.add(gem);

  const coreGeometry = track(new THREE.TorusKnotGeometry(0.62, 0.2, 140, 18));
  const coreMaterial = track(
    new THREE.MeshStandardMaterial({ color: PALETTE.accent, metalness: 0.35, roughness: 0.28 }),
  );
  const core = new THREE.Mesh(coreGeometry, coreMaterial);
  gem.add(core);

  const wireGeometry = track(new THREE.IcosahedronGeometry(2.45, 1));
  const wireMaterial = track(
    new THREE.MeshBasicMaterial({ color: PALETTE.accent, wireframe: true, transparent: true, opacity: 0.16 }),
  );
  const wire = new THREE.Mesh(wireGeometry, wireMaterial);
  root.add(wire);

  // Floating satellites.
  const shapeFactories: Array<() => THREE.BufferGeometry> = [
    () => new THREE.TorusGeometry(0.42, 0.14, 20, 48),
    () => new THREE.OctahedronGeometry(0.42, 0),
    () => new THREE.SphereGeometry(0.3, 32, 32),
    () => new THREE.CapsuleGeometry(0.18, 0.5, 8, 16),
    () => new THREE.BoxGeometry(0.5, 0.5, 0.5),
    () => new THREE.TetrahedronGeometry(0.45, 0),
    () => new THREE.TorusGeometry(0.28, 0.08, 16, 40),
    () => new THREE.DodecahedronGeometry(0.34, 0),
  ];
  const shapeColors = [PALETTE.accent, PALETTE.ink, PALETTE.accent2, PALETTE.deep, PALETTE.accent3, PALETTE.accent];
  const count = isSmall ? 5 : shapeFactories.length;

  const floaters: Floater[] = [];
  for (let i = 0; i < count; i += 1) {
    const geometry = track(shapeFactories[i % shapeFactories.length]());
    const color = shapeColors[i % shapeColors.length];
    const material = track(
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: i % 3 === 0 ? 0.18 : 0.42,
        metalness: i % 2 === 0 ? 0.2 : 0.05,
        clearcoat: 0.6,
        clearcoatRoughness: 0.2,
      }),
    );
    const mesh = new THREE.Mesh(geometry, material);
    const angle = (i / count) * Math.PI * 2 + 0.4;
    // Wider orbit around a cut-out so satellites clear the silhouette.
    const radius = (3.3 + (i % 3) * 0.55) * (cutout ? 1.18 : 1);
    const base = new THREE.Vector3(
      Math.cos(angle) * radius,
      Math.sin(angle) * radius * 0.72,
      Math.sin(angle * 1.7) * 1.4 - 0.4,
    );
    mesh.position.copy(base);
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    root.add(mesh);
    floaters.push({
      mesh,
      base,
      speed: 0.35 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
      spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.9),
    });
  }

  // Dust particles.
  const dustCount = isSmall ? 60 : 140;
  const dustPositions = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i += 1) {
    dustPositions[i * 3] = (Math.random() - 0.5) * 16;
    dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
    dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 6 - 1;
  }
  const dustGeometry = track(new THREE.BufferGeometry());
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMaterial = track(
    new THREE.PointsMaterial({ color: PALETTE.accent, size: 0.045, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  const dust = new THREE.Points(dustGeometry, dustMaterial);
  scene.add(dust);

  // ---------- Layout ----------
  const resize = () => {
    const width = canvas.clientWidth || hero.clientWidth;
    const height = canvas.clientHeight || hero.clientHeight;
    if (width === 0 || height === 0) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    // Place the cluster on the right side on wide screens, centered-top on narrow ones.
    const narrow = width < 900;
    const visibleHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const visibleWidth = visibleHeight * camera.aspect;
    if (cutout && cutout.offsetWidth > 0) {
      // Centre the gem behind the head/shoulders of the cut-out portrait.
      const canvasRect = canvas.getBoundingClientRect();
      const rect = cutout.getBoundingClientRect();
      const px = rect.left + rect.width / 2 - canvasRect.left;
      const py = rect.top + rect.height * 0.34 - canvasRect.top;
      root.position.x = (px / width - 0.5) * visibleWidth;
      root.position.y = (0.5 - py / height) * visibleHeight;
      // Size the cluster to the portrait so it frames the person at any width.
      const portraitWorldWidth = (rect.width / width) * visibleWidth;
      root.scale.setScalar(THREE.MathUtils.clamp(portraitWorldWidth / 5.2, 0.5, 1.05));
      baseRootY = root.position.y;
      return;
    }
    if (narrow) {
      // Sit beside the title, ~170px below the top of the hero.
      root.position.x = visibleWidth * 0.3;
      root.position.y = (0.5 - Math.min(170 / height, 0.4)) * visibleHeight;
    } else {
      // Peek out from behind the left edge of the portrait frame.
      root.position.x = visibleWidth * 0.09;
      root.position.y = visibleHeight * 0.09;
    }
    const scale = narrow ? Math.min(0.62, visibleWidth / 16) : 0.84;
    root.scale.setScalar(scale);
    baseRootY = root.position.y;
  };
  let baseRootY = 0;

  // ---------- Interaction state ----------
  const pointer = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };
  let spinImpulse = 0;
  let spinAngle = 0;
  let scrollFactor = 0;
  let visible = true;
  let frame = 0;
  let running = false;
  let lastTime = 0;

  const onPointerMove = (event: PointerEvent) => {
    const rect = hero.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  };

  const onPointerLeave = () => {
    pointer.x = 0;
    pointer.y = 0;
  };

  const onHeroClick = (event: MouseEvent) => {
    const target = event.target as Element;
    if (target.closest('a, button, input, textarea, select, [data-tilt]')) return;
    spinImpulse = Math.min(spinImpulse + 9, 18);
    if (!running) renderOnce();
  };

  const onScroll = () => {
    const rect = hero.getBoundingClientRect();
    scrollFactor = THREE.MathUtils.clamp(-rect.top / Math.max(rect.height, 1), 0, 1);
    if (!running) renderOnce();
  };

  const onResize = () => {
    resize();
    if (!running) renderOnce();
  };

  // ---------- Render ----------
  const update = (elapsed: number, delta: number) => {
    smooth.x += (pointer.x - smooth.x) * Math.min(delta * 3.2, 1);
    smooth.y += (pointer.y - smooth.y) * Math.min(delta * 3.2, 1);

    spinAngle += spinImpulse * delta;
    spinImpulse *= Math.pow(0.12, delta);

    root.rotation.y = smooth.x * 0.45 + elapsed * 0.08 + spinAngle * 0.3;
    root.rotation.x = smooth.y * 0.3 + scrollFactor * 0.8;
    root.position.y = baseRootY + scrollFactor * 2.4;

    const breathe = 1 + Math.sin(elapsed * 1.3) * 0.035;
    gem.scale.setScalar(breathe);
    gem.rotation.x = elapsed * 0.22 + spinAngle * 0.6;
    gem.rotation.y = elapsed * 0.3 + spinAngle;
    core.rotation.x = -elapsed * 0.6;
    core.rotation.z = elapsed * 0.4;
    wire.rotation.y = -elapsed * 0.06 - spinAngle * 0.2;
    wire.rotation.z = elapsed * 0.04;

    const burst = Math.min(spinImpulse / 18, 1);
    for (const floater of floaters) {
      const t = elapsed * floater.speed + floater.phase;
      floater.mesh.position.set(
        floater.base.x * (1 + burst * 0.35) + Math.sin(t) * 0.18,
        floater.base.y * (1 + burst * 0.35) + Math.cos(t * 1.3) * 0.28,
        floater.base.z + Math.sin(t * 0.7) * 0.3,
      );
      floater.mesh.rotation.x += floater.spin.x * delta * (1 + burst * 4);
      floater.mesh.rotation.y += floater.spin.y * delta * (1 + burst * 4);
      floater.mesh.rotation.z += floater.spin.z * delta;
    }

    dust.rotation.y = elapsed * 0.015 + smooth.x * 0.1;
    dust.rotation.x = smooth.y * 0.05;

    camera.position.x = smooth.x * 0.6;
    camera.position.y = -smooth.y * 0.4;
    camera.lookAt(0, 0, 0);

    canvas.style.setProperty('--scene-fade', (1 - scrollFactor * 0.85).toFixed(3));
  };

  let elapsedTotal = 0;
  const renderOnce = () => {
    update(elapsedTotal, 0.016);
    renderer.render(scene, camera);
  };

  const loop = () => {
    if (!running) return;
    const now = performance.now();
    const delta = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsedTotal += delta;
    update(elapsedTotal, delta);
    renderer.render(scene, camera);
    frame = window.requestAnimationFrame(loop);
  };

  const start = () => {
    if (running || reducedMotion || !visible || document.hidden) return;
    running = true;
    lastTime = performance.now();
    frame = window.requestAnimationFrame(loop);
  };

  const stop = () => {
    running = false;
    window.cancelAnimationFrame(frame);
  };

  const visibilityObserver = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) start();
      else stop();
    },
    { threshold: 0 },
  );
  visibilityObserver.observe(hero);

  const onVisibilityChange = () => {
    if (document.hidden) stop();
    else start();
  };

  const resizeObserver = new ResizeObserver(onResize);
  resizeObserver.observe(canvas);
  // The cut-out's box changes once its image loads; re-anchor the cluster when it does.
  if (cutout) resizeObserver.observe(cutout);

  resize();
  elapsedTotal = 2.4;
  renderOnce();
  canvas.classList.add('is-ready');

  if (!reducedMotion) {
    hero.addEventListener('pointermove', onPointerMove);
    hero.addEventListener('pointerleave', onPointerLeave);
    hero.addEventListener('click', onHeroClick);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    start();
  }

  return () => {
    stop();
    visibilityObserver.disconnect();
    resizeObserver.disconnect();
    hero.removeEventListener('pointermove', onPointerMove);
    hero.removeEventListener('pointerleave', onPointerLeave);
    hero.removeEventListener('click', onHeroClick);
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    envTexture.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
