import * as THREE from 'three';
import { createStage } from './three/stage';

export interface WorkGallery {
  setItems: (images: string[]) => void;
  setActive: (index: number) => void;
  destroy: () => void;
}

const RADIUS = 6;
const PANEL_W = 3.4;
const PANEL_H = PANEL_W / 1.6;
const STEP = 0.6; // radians between panels
const FRAME_FILL = 0.8; // share of canvas width the active panel occupies

const vertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uVelocity;
  uniform float uFocus;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 p = position;
    float wave = sin(uv.y * 9.0 + uTime * 3.2) * 0.06 + sin(uv.x * 3.14159) * 0.18;
    p += normal * wave * uVelocity;
    p += normal * uFocus * 0.12;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uHasTexture;
  uniform float uVelocity;
  uniform float uOpacity;
  uniform float uFocus;
  uniform vec3 uPaper;
  varying vec2 vUv;

  void main() {
    float shift = uVelocity * 0.012;
    vec3 color = uPaper;
    if (uHasTexture > 0.5) {
      float r = texture2D(uTexture, vUv + vec2(shift, 0.0)).r;
      float g = texture2D(uTexture, vUv).g;
      float b = texture2D(uTexture, vUv - vec2(shift, 0.0)).b;
      color = vec3(r, g, b);
    }
    // Dim panels that are not in focus toward the paper tone.
    color = mix(uPaper, color, 0.38 + 0.62 * uFocus);
    // Soft vignette at the edges.
    vec2 edge = smoothstep(vec2(0.0), vec2(0.025), vUv) * smoothstep(vec2(0.0), vec2(0.025), 1.0 - vUv);
    float alpha = uOpacity * edge.x * edge.y;
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
  }
`;

function bentPlane(): THREE.BufferGeometry {
  const geometry = new THREE.PlaneGeometry(PANEL_W, PANEL_H, 32, 1);
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const angle = x / RADIUS;
    pos.setX(i, Math.sin(angle) * RADIUS);
    pos.setZ(i, Math.cos(angle) * RADIUS);
  }
  geometry.computeVertexNormals();
  return geometry;
}

interface Panel {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  angle: number;
  focus: number;
}

export function mountWorkGallery(
  canvas: HTMLCanvasElement,
  pointerArea: HTMLElement,
  onReady: () => void,
): WorkGallery | null {
  // Panels fade toward the page tone, which follows the light/dark theme.
  const paperTone = () => (document.documentElement.dataset.theme === 'dark' ? 0x1a2826 : 0xf0ebe1);
  const paper = new THREE.Color(paperTone());
  const textures = new Map<string, THREE.Texture>();
  const loader = new THREE.TextureLoader();
  const geometry = bentPlane();

  const carousel = new THREE.Group();
  let panels: Panel[] = [];
  let currentKey = '';
  let activeIndex = 0;
  let rotation = 0;
  let targetRotation = 0;
  let velocity = 0;
  let readyFired = false;
  const pointer = { x: 0, y: 0 };
  const smooth = { x: 0, y: 0 };

  const fitCamera = (width: number, height: number) => {
    const aspect = width / height;
    const halfFov = THREE.MathUtils.degToRad(stage.camera.fov / 2);
    const distance = PANEL_W / (FRAME_FILL * 2 * Math.tan(halfFov) * aspect);
    stage.camera.position.set(0, 0, RADIUS + distance);
    stage.camera.lookAt(0, 0, RADIUS);
  };

  const created = createStage({
    canvas,
    fov: 30,
    dprMax: 1.5,
    onResize: (width, height) => fitCamera(width, height),
    onFrame: (elapsed, delta) => {
      const ease = stage.reducedMotion ? 1 : Math.min(delta * 4.5, 1);
      const previous = rotation;
      rotation += (targetRotation - rotation) * ease;
      velocity += ((rotation - previous) / Math.max(delta, 0.001) - velocity) * Math.min(delta * 8, 1);
      carousel.rotation.y = rotation;

      smooth.x += (pointer.x - smooth.x) * Math.min(delta * 3, 1);
      smooth.y += (pointer.y - smooth.y) * Math.min(delta * 3, 1);
      carousel.rotation.x = smooth.y * 0.06;
      carousel.position.x = smooth.x * 0.15;

      const speed = Math.min(Math.abs(velocity) * 0.9, 1.4);
      panels.forEach((panel, index) => {
        const targetFocus = index === activeIndex ? 1 : 0;
        panel.focus += (targetFocus - panel.focus) * ease;
        const uniforms = panel.mesh.material.uniforms;
        uniforms.uTime.value = elapsed;
        uniforms.uVelocity.value = speed;
        uniforms.uFocus.value = panel.focus;
        uniforms.uOpacity.value += (1 - uniforms.uOpacity.value) * Math.min(delta * 3, 1);
      });
    },
  });
  if (!created) return null;
  const stage = created;

  stage.scene.add(carousel);
  stage.track(geometry);
  fitCamera(canvas.clientWidth || 1, canvas.clientHeight || 1);

  const textureFor = (src: string): THREE.Texture => {
    const cached = textures.get(src);
    if (cached) return cached;
    const texture = loader.load(src, () => {
      panels.forEach((panel) => {
        if (panel.mesh.material.uniforms.uTexture.value === texture) {
          panel.mesh.material.uniforms.uHasTexture.value = 1;
        }
      });
      if (!readyFired) {
        readyFired = true;
        canvas.classList.add('is-ready');
        onReady();
      }
      stage.invalidate();
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(4, stage.renderer.capabilities.getMaxAnisotropy());
    textures.set(src, texture);
    return texture;
  };

  const clearPanels = () => {
    panels.forEach((panel) => {
      carousel.remove(panel.mesh);
      panel.mesh.material.dispose();
    });
    panels = [];
  };

  const angleFor = (index: number, count: number) => (index - (count - 1) / 2) * STEP;

  const setItems = (images: string[]) => {
    const key = images.join('|');
    if (key === currentKey) return;
    currentKey = key;
    clearPanels();

    images.forEach((src, index) => {
      const texture = textureFor(src);
      const material = new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        side: THREE.DoubleSide,
        toneMapped: false,
        uniforms: {
          uTexture: { value: texture },
          uHasTexture: { value: texture.image ? 1 : 0 },
          uTime: { value: 0 },
          uVelocity: { value: 0 },
          uOpacity: { value: stage.reducedMotion ? 1 : 0 },
          uFocus: { value: 0 },
          uPaper: { value: paper },
        },
      });
      const mesh = new THREE.Mesh(geometry, material);
      const angle = angleFor(index, images.length);
      mesh.rotation.y = angle;
      carousel.add(mesh);
      panels.push({ mesh, angle, focus: 0 });
    });

    activeIndex = Math.min(activeIndex, Math.max(panels.length - 1, 0));
    targetRotation = -(panels[activeIndex]?.angle ?? 0);
    stage.invalidate();
  };

  const setActive = (index: number) => {
    if (index < 0 || index >= panels.length) return;
    activeIndex = index;
    targetRotation = -panels[index].angle;
    stage.invalidate();
  };

  const onPointerMove = (event: PointerEvent) => {
    const rect = pointerArea.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  };
  const onPointerLeave = () => {
    pointer.x = 0;
    pointer.y = 0;
  };
  if (!stage.reducedMotion) {
    pointerArea.addEventListener('pointermove', onPointerMove);
    pointerArea.addEventListener('pointerleave', onPointerLeave);
  }

  const onThemeChange = () => {
    paper.setHex(paperTone());
    stage.invalidate();
  };
  document.addEventListener('themechange', onThemeChange);

  stage.onDestroy(() => {
    document.removeEventListener('themechange', onThemeChange);
    pointerArea.removeEventListener('pointermove', onPointerMove);
    pointerArea.removeEventListener('pointerleave', onPointerLeave);
    clearPanels();
    textures.forEach((texture) => texture.dispose());
    textures.clear();
  });

  return { setItems, setActive, destroy: stage.destroy };
}
