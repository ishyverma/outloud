import {
  DirectionalLight,
  HemisphereLight,
  type Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  VSMShadowMap,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface Stage {
  host: HTMLElement;
  scene: Scene;
  camera: PerspectiveCamera;
  sun: DirectionalLight;
  /** Size in CSS pixels. */
  size: { w: number; h: number };
  /** Draw again, after something outside changed. */
  wake: () => void;
}
export interface Act {
  /** Returns false when nothing moves any more, and drawing stops until `wake`. */
  tick: (dt: number, t: number) => boolean;
  resize?: () => void;
  end?: () => void;
}

const FOV = 24;

/**
 * Runs one WebGL scene inside an element. One unit is one CSS pixel at depth zero,
 * so a scene can line up with the page around it. It draws only while it is on the
 * screen and something moves, and gives everything back when it ends.
 */
export function play(
  host: HTMLElement,
  make: (stage: Stage) => Act,
  on: { ready: () => void; lost: () => void },
): () => void {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, stencil: false });
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  // Phones have three pixels to a point. Two are plenty for toys.
  let sharp = Math.min(2, devicePixelRatio);

  const scene = new Scene();
  const light = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = light.fromScene(room, 0.04);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.42;
  light.dispose();
  const camera = new PerspectiveCamera(FOV, 1, 10, 20_000);
  // From the upper left, the way Pip is drawn.
  const sun = new DirectionalLight('#ffffff', 1.55);
  sun.position.set(-300, 520, 1100);
  scene.add(sun, sun.target, new HemisphereLight('#ffffff', '#c9d6ff', 0.9));

  const size = { w: 1, h: 1 };
  let frame = 0;
  let last = 0;
  let clock = 0;
  let shown = false;
  let drawn = false;
  let slow = 0;
  const wake = () => {
    if (frame || !shown || document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  };
  const stage: Stage = { host, scene, camera, sun, size, wake };

  const measure = () => {
    size.w = Math.max(1, host.clientWidth);
    size.h = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(sharp);
    renderer.setSize(size.w, size.h, false);
    camera.aspect = size.w / size.h;
    camera.position.set(0, 0, size.h / 2 / Math.tan((FOV * Math.PI) / 360));
    camera.updateProjectionMatrix();
  };
  measure();
  const act = make(stage);

  function draw(now: number) {
    frame = 0;
    const real = (now - last) / 1000;
    const dt = Math.min(0.05, real);
    last = now;
    clock += dt;
    const moving = act.tick(dt, clock);
    renderer.render(scene, camera);
    if (!drawn) {
      drawn = true;
      on.ready();
    }
    // A machine that can't keep up gets fewer pixels, not fewer frames.
    slow = real > 0.028 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 24 && sharp > 1) {
      sharp = Math.max(1, sharp * 0.7);
      slow = 0;
      measure();
      act.resize?.();
    }
    if (moving && shown && !document.hidden) frame = requestAnimationFrame(draw);
  }

  const resized = new ResizeObserver(() => {
    if (host.clientWidth === size.w && host.clientHeight === size.h) return;
    measure();
    act.resize?.();
    wake();
  });
  resized.observe(host);
  const seen = new IntersectionObserver(([e]) => {
    shown = Boolean(e?.isIntersecting);
    wake();
  });
  seen.observe(host);
  document.addEventListener('visibilitychange', wake);
  // How the page says that something it owns has changed.
  host.addEventListener('gl:wake', wake);
  const lost = (e: Event) => {
    e.preventDefault();
    on.lost();
  };
  canvas.addEventListener('webglcontextlost', lost);
  host.append(canvas);

  return () => {
    cancelAnimationFrame(frame);
    resized.disconnect();
    seen.disconnect();
    document.removeEventListener('visibilitychange', wake);
    host.removeEventListener('gl:wake', wake);
    canvas.removeEventListener('webglcontextlost', lost);
    act.end?.();
    clear(scene);
    env.dispose();
    clear(room);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
}

/** Frees everything the graphics card holds for a scene. */
function clear(root: Object3D) {
  root.traverse((o) => {
    const m = o as Object3D & {
      geometry?: { dispose: () => void };
      material?: { dispose: () => void } | { dispose: () => void }[];
    };
    m.geometry?.dispose();
    for (const x of [m.material ?? []].flat()) x.dispose();
  });
}
