import * as THREE from 'three';
import { addPaperLights, createStage, PALETTE } from './three/stage';

const RADIUS = 2;
const DOTS = 1800;
const ARC_SEGMENTS = 64;
const ARC_RADIAL = 6;
const HOME = { lat: -7.45, lon: 112.72 }; // Sidoarjo
const CITIES = [
  { lat: -6.2, lon: 106.82 }, // Jakarta
  { lat: 1.35, lon: 103.82 }, // Singapore
  { lat: 35.68, lon: 139.69 }, // Tokyo
  { lat: -33.87, lon: 151.21 }, // Sydney
  { lat: 52.37, lon: 4.9 }, // Amsterdam
  { lat: 37.77, lon: -122.42 }, // San Francisco
];

function latLonToVector(lat: number, lon: number, radius = RADIUS): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function paperPlaneGeometry(): THREE.BufferGeometry {
  const nose = [0, 0, 0.32];
  const left = [-0.2, 0.02, -0.16];
  const right = [0.2, 0.02, -0.16];
  const center = [0, 0, -0.12];
  const keel = [0, -0.09, -0.14];
  const vertices = new Float32Array([
    ...nose, ...left, ...center,
    ...nose, ...center, ...right,
    ...nose, ...keel, ...center,
  ]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return geometry;
}

interface Arc {
  mesh: THREE.Mesh<THREE.TubeGeometry, THREE.MeshBasicMaterial>;
  offset: number;
}

/**
 * Dotted globe with a pulsing Sidoarjo marker, outbound arcs to other cities and
 * an orbiting paper plane. Reacts to the pointer, form focus and a successful send.
 */
export function mountContactGlobe(canvas: HTMLCanvasElement, section: HTMLElement): () => void {
  const globe = new THREE.Group();
  const arcs: Arc[] = [];
  const pointer = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };
  let energy = 0;
  let energyTarget = 0;
  let burst = 0;
  let orbitAngle = 0;
  let flyT = -1; // -1 = not flying, 0..1 = flying away
  let ring: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>;
  let plane: THREE.Mesh;
  let planeMaterial: THREE.MeshStandardMaterial;

  const home = latLonToVector(HOME.lat, HOME.lon);
  // Rotate the globe so Sidoarjo faces the camera, slightly tilted.
  const baseY = -Math.atan2(home.x, home.z) - 0.4;
  const baseX = -0.18;

  const created = createStage({
    canvas,
    observeEl: section,
    fov: 35,
    dprMax: 1.5,
    onFrame: (elapsed, delta) => {
      const ease = stage.reducedMotion ? 1 : Math.min(delta * 3, 1);
      smooth.x += (pointer.x - smooth.x) * ease;
      smooth.y += (pointer.y - smooth.y) * ease;
      energy += (energyTarget - energy) * Math.min(delta * 2.5, 1);
      burst *= Math.pow(0.35, delta);

      globe.rotation.y = baseY + elapsed * 0.06 + smooth.x * 0.45;
      globe.rotation.x = baseX + smooth.y * 0.22;

      // Home marker pulse.
      const pulse = stage.reducedMotion ? 0.5 : (elapsed * 0.7) % 1;
      ring.scale.setScalar(1 + pulse * 2.2);
      ring.material.opacity = 0.8 * (1 - pulse);

      // Arcs: a travelling dash from Sidoarjo outward.
      const glow = Math.min(0.45 + energy * 0.4 + burst, 1);
      arcs.forEach((arc) => {
        const phase = stage.reducedMotion ? 0.7 : (elapsed * (0.28 + energy * 0.25) + arc.offset) % 1.25;
        const head = THREE.MathUtils.clamp(phase / 0.75, 0, 1) * ARC_SEGMENTS;
        const tail = THREE.MathUtils.clamp((phase - 0.4) / 0.75, 0, 1) * ARC_SEGMENTS;
        const showAll = burst > 0.3;
        const start = showAll ? 0 : Math.floor(tail);
        const end = showAll ? ARC_SEGMENTS : Math.ceil(head);
        arc.mesh.geometry.setDrawRange(start * ARC_RADIAL * 6, Math.max(0, end - start) * ARC_RADIAL * 6);
        arc.mesh.material.opacity = glow;
      });

      // Paper plane orbit (or the "message sent" fly-away).
      orbitAngle += delta * (0.45 + energy * 0.9);
      const orbitRadius = RADIUS * 1.25; // stays inside the ~2.9-unit half-view
      const orbitPos = new THREE.Vector3(
        Math.cos(orbitAngle) * orbitRadius,
        Math.sin(orbitAngle) * orbitRadius * 0.32 + 0.35,
        Math.sin(orbitAngle) * orbitRadius,
      );
      const tangent = new THREE.Vector3(
        -Math.sin(orbitAngle),
        Math.cos(orbitAngle) * 0.32,
        Math.cos(orbitAngle),
      ).normalize();

      if (flyT >= 0) {
        flyT += delta / 2.2;
        const t = Math.min(flyT, 1);
        const away = t * t * 9;
        orbitPos.addScaledVector(tangent, away).add(new THREE.Vector3(0, t * t * 3, 0));
        planeMaterial.opacity = 1 - Math.max(0, (t - 0.7) / 0.3);
        if (flyT >= 1) {
          flyT = -1;
          planeMaterial.opacity = 0;
        }
      } else if (planeMaterial.opacity < 1) {
        planeMaterial.opacity = Math.min(1, planeMaterial.opacity + delta * 1.2);
      }

      plane.position.copy(orbitPos);
      plane.lookAt(orbitPos.clone().add(tangent));
      plane.rotateZ(-0.35 - energy * 0.25);
    },
  });
  if (!created) return () => {};
  const stage = created;
  const { scene, camera, track } = stage;

  addPaperLights(scene);
  camera.position.set(0, 0, 9.2);
  camera.lookAt(0, 0, 0);
  scene.add(globe);

  // Dark core hides dots on the far side.
  const core = new THREE.Mesh(
    track(new THREE.SphereGeometry(RADIUS * 0.985, 48, 48)),
    track(new THREE.MeshBasicMaterial({ color: 0x072c2d })),
  );
  globe.add(core);

  // Dotted surface.
  const dotPositions = new Float32Array(DOTS * 3);
  for (let i = 0; i < DOTS; i += 1) {
    const y = 1 - (i / (DOTS - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = Math.PI * (3 - Math.sqrt(5)) * i;
    dotPositions[i * 3] = Math.cos(theta) * r * RADIUS;
    dotPositions[i * 3 + 1] = y * RADIUS;
    dotPositions[i * 3 + 2] = Math.sin(theta) * r * RADIUS;
  }
  const dotGeometry = track(new THREE.BufferGeometry());
  dotGeometry.setAttribute('position', new THREE.BufferAttribute(dotPositions, 3));
  globe.add(
    new THREE.Points(
      dotGeometry,
      track(new THREE.PointsMaterial({ color: PALETTE.accent2, size: 0.042, transparent: true, opacity: 0.9 })),
    ),
  );

  // Home marker.
  const markerGeometry = track(new THREE.SphereGeometry(0.05, 16, 16));
  const homeMarker = new THREE.Mesh(markerGeometry, track(new THREE.MeshBasicMaterial({ color: PALETTE.paper })));
  homeMarker.position.copy(home);
  globe.add(homeMarker);

  ring = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.07, 0.008, 8, 48)),
    track(new THREE.MeshBasicMaterial({ color: PALETTE.paper, transparent: true, opacity: 0.8, depthWrite: false })),
  );
  ring.position.copy(home).multiplyScalar(1.01);
  ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), home.clone().normalize());
  globe.add(ring);

  // Arcs to other cities.
  const cityMaterial = track(new THREE.MeshBasicMaterial({ color: PALETTE.accent2 }));
  CITIES.forEach((city, i) => {
    const target = latLonToVector(city.lat, city.lon);
    const distance = home.distanceTo(target);
    const mid = home.clone().add(target).multiplyScalar(0.5).normalize().multiplyScalar(RADIUS + distance * 0.32);
    const curve = new THREE.QuadraticBezierCurve3(home, mid, target);
    const mesh = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, ARC_SEGMENTS, 0.012, ARC_RADIAL, false)),
      track(new THREE.MeshBasicMaterial({ color: PALETTE.accent2, transparent: true, opacity: 0.5, depthWrite: false })),
    );
    globe.add(mesh);
    arcs.push({ mesh, offset: i / CITIES.length });

    const dot = new THREE.Mesh(markerGeometry, cityMaterial);
    dot.scale.setScalar(0.6);
    dot.position.copy(target);
    globe.add(dot);
  });

  // Paper plane.
  planeMaterial = track(
    new THREE.MeshStandardMaterial({
      color: PALETTE.paper,
      side: THREE.DoubleSide,
      flatShading: true,
      roughness: 0.7,
      transparent: true,
      opacity: 1,
    }),
  );
  plane = new THREE.Mesh(track(paperPlaneGeometry()), planeMaterial);
  plane.scale.setScalar(1.8);
  scene.add(plane);

  // Thin silhouette ring so the globe reads against the dark section.
  const outline = new THREE.Mesh(
    track(new THREE.TorusGeometry(RADIUS * 1.03, 0.008, 8, 128)),
    track(new THREE.MeshBasicMaterial({ color: PALETTE.accent2, transparent: true, opacity: 0.35 })),
  );
  scene.add(outline);

  // ---------- Interaction ----------
  const onPointerMove = (event: PointerEvent) => {
    const rect = section.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    stage.invalidate();
  };
  const onPointerLeave = () => {
    pointer.x = 0;
    pointer.y = 0;
    stage.invalidate();
  };
  const onFocusIn = (event: FocusEvent) => {
    if ((event.target as Element).closest('input, textarea')) energyTarget = 1;
  };
  const onFocusOut = () => {
    energyTarget = 0;
  };

  const status = section.querySelector<HTMLElement>('[data-form-status]');
  const statusObserver = new MutationObserver(() => {
    if (status?.classList.contains('is-success') && flyT < 0) {
      flyT = 0;
      burst = 1;
      stage.invalidate();
    }
  });
  if (status) statusObserver.observe(status, { attributes: true, attributeFilter: ['class'] });

  section.addEventListener('pointermove', onPointerMove);
  section.addEventListener('pointerleave', onPointerLeave);
  section.addEventListener('focusin', onFocusIn);
  section.addEventListener('focusout', onFocusOut);

  stage.onDestroy(() => {
    statusObserver.disconnect();
    section.removeEventListener('pointermove', onPointerMove);
    section.removeEventListener('pointerleave', onPointerLeave);
    section.removeEventListener('focusin', onFocusIn);
    section.removeEventListener('focusout', onFocusOut);
  });

  canvas.classList.add('is-ready');
  stage.invalidate();
  return stage.destroy;
}
