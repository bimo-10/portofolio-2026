import * as THREE from 'three';
import { addPaperLights, createStage, PALETTE } from './three/stage';

const TUBULAR_SEGMENTS = 240;
const RADIAL_SEGMENTS = 8;
const PARTICLES = 46;

/**
 * 3D career path: a winding curve with one node per timeline item. The camera
 * travels along it as the visitor scrolls through the experience timeline.
 */
export function mountExperiencePath(canvas: HTMLCanvasElement): () => void {
  const timeline = document.querySelector<HTMLElement>('[data-timeline]');
  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-timeline-item]'));
  if (!timeline || items.length === 0) return () => {};

  const count = items.length;
  const currentIndex = items.findIndex((item) => item.classList.contains('is-current'));

  // Nodes on a descending helix.
  const nodePositions = items.map((_, i) => {
    const a = i * 1.35 + 0.4;
    return new THREE.Vector3(Math.sin(a) * 1.7, -i * 1.55, Math.cos(a) * 1.7);
  });
  const first = nodePositions[0];
  const last = nodePositions[count - 1];
  const curve = new THREE.CatmullRomCurve3(
    [
      first.clone().add(new THREE.Vector3(-0.8, 1.4, 0.6)),
      ...nodePositions,
      last.clone().add(new THREE.Vector3(0.8, -1.4, -0.6)),
    ],
    false,
    'centripetal',
  );

  let progress = 0;
  let drawn = 0;
  let activeIndex = 0;
  let hoverIndex = -1;
  const target = nodePositions[0].clone();
  const pointer = new THREE.Vector2(-10, -10);
  const raycaster = new THREE.Raycaster();

  const readScroll = () => {
    const rect = timeline.getBoundingClientRect();
    progress = THREE.MathUtils.clamp((window.innerHeight * 0.62 - rect.top) / rect.height, 0, 1);
    const inView = items.findIndex((item) => item.classList.contains('is-in-view'));
    activeIndex = inView >= 0 ? inView : 0;
  };

  const nodes: THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>[] = [];
  let ring: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  let baseTube: THREE.Mesh;
  let progressTube: THREE.Mesh<THREE.TubeGeometry, THREE.MeshStandardMaterial>;
  let particles: THREE.Points;
  const particleU = new Float32Array(PARTICLES);
  const particlePositions = new Float32Array(PARTICLES * 3);
  const tmp = new THREE.Vector3();

  const created = createStage({
    canvas,
    fov: 38,
    dprMax: 1.5,
    onFrame: (elapsed, delta) => {
      readScroll();
      const ease = stage.reducedMotion ? 1 : Math.min(delta * 3.2, 1);

      drawn += (progress - drawn) * ease;
      const segments = Math.max(1, Math.round(drawn * TUBULAR_SEGMENTS));
      progressTube.geometry.setDrawRange(0, segments * RADIAL_SEGMENTS * 6);

      target.lerp(nodePositions[activeIndex], ease);
      const orbit = stage.reducedMotion ? 0 : Math.sin(elapsed * 0.25) * 0.6;
      stage.camera.position.set(target.x + 4.5 + orbit, target.y + 1.2, target.z + 9);
      stage.camera.lookAt(target.x, target.y - 0.2, target.z);

      nodes.forEach((node, i) => {
        const material = node.material;
        const isActive = i === activeIndex;
        const isPast = i <= activeIndex;
        const isHover = i === hoverIndex;
        material.wireframe = !isPast && !isHover;
        material.color.setHex(isActive ? theme.active : isPast ? theme.past : theme.active);
        const pulse = i === currentIndex && !stage.reducedMotion ? Math.sin(elapsed * 3) * 0.5 + 0.5 : 0;
        material.emissiveIntensity = isActive ? 0.55 + pulse * 0.4 : pulse * 0.5;
        const scale = isActive ? 1.45 : isHover ? 1.25 : 1;
        node.scale.setScalar(node.scale.x + (scale - node.scale.x) * ease);
      });

      ring.position.copy(nodePositions[activeIndex]);
      ring.lookAt(stage.camera.position);
      const ringPulse = stage.reducedMotion ? 0.5 : (elapsed * 0.8) % 1;
      ring.scale.setScalar(1 + ringPulse * 1.6);
      ring.material.opacity = 0.55 * (1 - ringPulse);

      if (!stage.reducedMotion) {
        for (let i = 0; i < PARTICLES; i += 1) {
          particleU[i] = (particleU[i] + delta * 0.035) % 1;
          curve.getPointAt(particleU[i], tmp);
          particlePositions[i * 3] = tmp.x + Math.sin(elapsed + i) * 0.06;
          particlePositions[i * 3 + 1] = tmp.y + Math.cos(elapsed * 1.3 + i) * 0.06;
          particlePositions[i * 3 + 2] = tmp.z;
        }
        (particles.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
    },
  });
  if (!created) return () => {};
  const stage = created;

  const { scene, track } = stage;
  addPaperLights(scene);

  // Colours that need to read on both the light and the dark page.
  const theme = { active: PALETTE.accent, past: PALETTE.deep, base: PALETTE.accent3 };
  let baseMaterial: THREE.MeshStandardMaterial;
  let progressMaterial: THREE.MeshStandardMaterial;
  let particleMaterial: THREE.PointsMaterial;
  const applyTheme = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    theme.active = dark ? 0x5ec3c0 : PALETTE.accent;
    theme.past = dark ? PALETTE.accent2 : PALETTE.deep;
    theme.base = dark ? 0x2b4a48 : PALETTE.accent3;
    baseMaterial?.color.setHex(theme.base);
    progressMaterial?.color.setHex(theme.active);
    particleMaterial?.color.setHex(theme.active);
    stage.invalidate();
  };

  const tubeGeometry = track(new THREE.TubeGeometry(curve, TUBULAR_SEGMENTS, 0.035, RADIAL_SEGMENTS, false));
  baseTube = new THREE.Mesh(
    tubeGeometry,
    (baseMaterial = track(new THREE.MeshStandardMaterial({ color: PALETTE.accent3, roughness: 0.6, transparent: true, opacity: 0.9 }))),
  );
  scene.add(baseTube);

  progressTube = new THREE.Mesh(
    track(new THREE.TubeGeometry(curve, TUBULAR_SEGMENTS, 0.06, RADIAL_SEGMENTS, false)),
    (progressMaterial = track(
      new THREE.MeshStandardMaterial({
        color: PALETTE.accent,
        emissive: new THREE.Color(PALETTE.accent2),
        emissiveIntensity: 0.25,
        roughness: 0.35,
      }),
    )),
  );
  scene.add(progressTube);

  const nodeGeometry = track(new THREE.SphereGeometry(0.17, 28, 28));
  nodePositions.forEach((position, i) => {
    const node = new THREE.Mesh(
      nodeGeometry,
      track(
        new THREE.MeshStandardMaterial({
          color: PALETTE.accent,
          emissive: new THREE.Color(PALETTE.accent2),
          emissiveIntensity: 0,
          roughness: 0.3,
          metalness: 0.1,
        }),
      ),
    );
    node.position.copy(position);
    node.userData.index = i;
    nodes.push(node);
    scene.add(node);
  });

  ring = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.28, 0.012, 8, 64)),
    track(new THREE.MeshBasicMaterial({ color: PALETTE.accent, transparent: true, opacity: 0.5, depthWrite: false })),
  );
  scene.add(ring);

  for (let i = 0; i < PARTICLES; i += 1) {
    particleU[i] = i / PARTICLES;
    curve.getPointAt(particleU[i], tmp);
    tmp.toArray(particlePositions, i * 3);
  }
  const particleGeometry = track(new THREE.BufferGeometry());
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  particles = new THREE.Points(
    particleGeometry,
    (particleMaterial = track(new THREE.PointsMaterial({ color: PALETTE.accent, size: 0.05, transparent: true, opacity: 0.7, depthWrite: false }))),
  );
  scene.add(particles);
  applyTheme();

  // Interaction: hover highlights a node, click scrolls to its timeline entry.
  const pick = (event: PointerEvent | MouseEvent): number => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, stage.camera);
    const hit = raycaster.intersectObjects(nodes, false)[0];
    return hit ? (hit.object.userData.index as number) : -1;
  };

  const onMove = (event: PointerEvent) => {
    hoverIndex = pick(event);
    canvas.style.cursor = hoverIndex >= 0 ? 'pointer' : '';
    stage.invalidate();
  };
  const onLeave = () => {
    hoverIndex = -1;
    canvas.style.cursor = '';
    stage.invalidate();
  };
  const onClick = (event: MouseEvent) => {
    const index = pick(event);
    if (index < 0) return;
    items[index].scrollIntoView({ behavior: stage.reducedMotion ? 'auto' : 'smooth', block: 'center' });
  };
  const onScroll = () => stage.invalidate();

  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('click', onClick);
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('themechange', applyTheme);

  stage.onDestroy(() => {
    canvas.removeEventListener('pointermove', onMove);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('click', onClick);
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('themechange', applyTheme);
  });

  readScroll();
  drawn = progress;
  target.copy(nodePositions[activeIndex]);
  canvas.classList.add('is-ready');
  stage.invalidate();

  return stage.destroy;
}
