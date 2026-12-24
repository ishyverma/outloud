import {
  AdditiveBlending,
  Color,
  type ColorRepresentation,
  DirectionalLight,
  HalfFloatType,
  HemisphereLight,
  type IUniform,
  Mesh,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  type Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const W = innerWidth;
export const H = innerHeight;
/** Each shot is framed for a square this big. Wide and tall screens see more around it. */
const SAFE = 1080;
const FOV = 28;
const HALF = Math.tan((FOV * Math.PI) / 360);
const FAR = (H >= W ? (SAFE * H) / W : SAFE) / 2 / HALF;

export interface Look {
  /** What the camera looks at, and what is sharp. */
  at: Vector3;
  /** 1 shows the whole square, 0.5 is twice as close. */
  zoom?: number;
  /** In radians: around, above, and sideways. */
  yaw?: number;
  pitch?: number;
  roll?: number;
  /** How quickly things out of focus go soft. */
  lens?: number;
}
export interface Sky {
  top: ColorRepresentation;
  low: ColorRepresentation;
  /** A soft light in the middle, and turning rays from it. */
  glow?: ColorRepresentation;
  glowAt?: [number, number];
  rays?: number;
}
export interface Shot {
  scene: Scene;
  sun: DirectionalLight;
  /** Puts everything where it is at a moment. Called several times for each picture. */
  move: (t: number) => void;
  look: (t: number) => Look;
  sky: (t: number) => Sky;
}
/** Which shots are on the screen, and the star the second one bursts through. */
export interface Cut {
  shot: Shot;
  next?: Shot;
  /** The middle of the star, from -1 to 1, and how far it has opened. */
  star?: {
    x: number;
    y: number;
    open: number;
    colors: [string, string];
    turn?: number;
    round?: boolean;
  };
}

const quad = (material: ShaderMaterial) => {
  const s = new Scene();
  s.add(new Mesh(new PlaneGeometry(2, 2), material));
  return s;
};
const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
const VERT = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';

export class Film {
  readonly renderer: WebGLRenderer;
  private readonly camera = new PerspectiveCamera(FOV, W / H, 60, 40_000);
  private readonly one: WebGLRenderTarget;
  private readonly sums: [WebGLRenderTarget, WebGLRenderTarget];
  private readonly env: Texture;
  private readonly sky: { scene: Scene; u: Record<string, IUniform> };
  private readonly add: { scene: Scene; u: Record<string, IUniform> };
  private readonly show: { scene: Scene; u: Record<string, IUniform> };

  constructor(host: HTMLElement) {
    this.renderer = new WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(W, H);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.autoClear = false;
    host.append(this.renderer.domElement);
    const light = new PMREMGenerator(this.renderer);
    this.env = light.fromScene(new RoomEnvironment(), 0.04).texture;
    const target = (depthBuffer: boolean, samples = 0) =>
      new WebGLRenderTarget(W, H, { type: HalfFloatType, depthBuffer, samples });
    this.one = target(true, 4);
    this.sums = [target(false), target(false)];

    const make = (fragmentShader: string, u: Record<string, IUniform>, more = {}) => {
      const material = new ShaderMaterial({
        vertexShader: VERT,
        fragmentShader,
        uniforms: u,
        depthTest: false,
        depthWrite: false,
        ...more,
      });
      return { scene: quad(material), u };
    };
    this.sky = make(
      `varying vec2 v; uniform vec3 top, low, glow; uniform vec2 at; uniform float aspect, rays, turn;
      void main(){
        vec2 p = (v - at) * vec2(aspect, 1.);
        vec3 c = mix(low, top, smoothstep(-.05, 1.05, v.y));
        float d = length(p);
        float a = atan(p.y, p.x) + turn;
        float beam = smoothstep(-.04, .04, sin(a * 9.));
        c = mix(c, glow, rays * beam * smoothstep(1.5, .1, d) * .5);
        c = mix(c, glow, smoothstep(.95, 0., d) * .75);
        gl_FragColor = vec4(c, 1.);
      }`,
      {
        top: { value: new Color() },
        low: { value: new Color() },
        glow: { value: new Color() },
        at: { value: new Vector2(0.5, 0.5) },
        aspect: { value: W / H },
        rays: { value: 0 },
        turn: { value: 0 },
      },
    );
    this.add = make(
      'varying vec2 v; uniform sampler2D map; uniform float k; void main(){ gl_FragColor = vec4(texture2D(map, v).rgb * k, 1.); }',
      { map: { value: null }, k: { value: 1 } },
      { blending: AdditiveBlending, transparent: true },
    );
    this.show = make(
      `varying vec2 v; uniform sampler2D a, b; uniform vec2 at; uniform float open, aspect, turn, round_; uniform vec3 one, two;
      vec3 out_(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
      void main(){
        vec3 c = texture2D(a, v).rgb;
        if (open > 0.) {
          vec2 p = (v * 2. - 1. - at) * vec2(aspect, 1.);
          float n = 15.;
          float w = atan(p.y, p.x) + turn;
          float spike = abs(fract(w / 6.2831853 * n) - .5) * 2.;
          float even = step(.5, fract(floor(w / 6.2831853 * n + .5) * .5));
          float reach = length(p) / mix(.72 + spike * (.36 + even * .16), 1., round_);
          float e = .006;
          c = mix(c, one, smoothstep(open + e, open - e, reach));
          c = mix(c, two, smoothstep(open * .86 - .05 + e, open * .86 - .05 - e, reach));
          c = mix(c, texture2D(b, v).rgb, smoothstep(open * .74 - .12 + e, open * .74 - .12 - e, reach));
        }
        // A breath of grain keeps soft skies from showing steps.
        float g = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
        gl_FragColor = vec4(out_(c) + g / 180., 1.);
      }`,
      {
        a: { value: null },
        b: { value: null },
        at: { value: new Vector2() },
        open: { value: 0 },
        aspect: { value: W / H },
        turn: { value: 0 },
        round_: { value: 0 },
        one: { value: new Color() },
        two: { value: new Color() },
      },
    );
  }

  /** An empty shot with our light in it: from the upper left, the way Pip is drawn. */
  stage(strength = 1): Pick<Shot, 'scene' | 'sun'> {
    const scene = new Scene();
    scene.environment = this.env;
    scene.environmentIntensity = 0.46 * strength;
    const sun = new DirectionalLight('#ffffff', 1.6 * strength);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -1500,
      right: 1500,
      top: 1500,
      bottom: -1500,
      near: 10,
      far: 7000,
    });
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.normalBias = 3;
    scene.add(sun, sun.target, new HemisphereLight('#ffffff', '#b9c8ff', 0.9 * strength));
    return { scene, sun };
  }

  private expose(shot: Shot, t: number, samples: number, into: WebGLRenderTarget) {
    const r = this.renderer;
    r.setRenderTarget(into);
    r.setClearColor(0, 1);
    r.clear();
    for (let i = 0; i < samples; i++) {
      // The shutter stays open for half a frame, and every sample sees through
      // another part of the lens. Added up, that is blur like a real camera's.
      const at = t + ((i + 0.5) / samples - 0.5) / 95;
      shot.move(at);
      const { at: focus, zoom = 1, yaw = 0, pitch = 0, roll = 0, lens = 1 } = shot.look(at);
      const d = FAR * zoom;
      const cam = this.camera;
      const angle = i * 2.399963;
      const wide = Math.sqrt((i + 0.5) / samples) * 15 * lens * Math.min(1.3, zoom);
      cam.position
        .set(Math.cos(angle) * wide, Math.sin(angle) * wide, d)
        .applyAxisAngle(new Vector3(1, 0, 0), -pitch)
        .applyAxisAngle(new Vector3(0, 1, 0), yaw)
        .add(focus);
      cam.up.set(Math.sin(roll), Math.cos(roll), 0);
      cam.lookAt(focus);
      cam.updateMatrixWorld();
      shot.sun.target.position.copy(focus);
      shot.sun.position.set(-900, 2100, 1500).add(focus);

      const s = shot.sky(at);
      const u = this.sky.u;
      u.top?.value.set(s.top);
      u.low?.value.set(s.low);
      u.glow?.value.set(s.glow ?? s.low);
      u.at?.value.set(...(s.glowAt ?? [0.5, 0.42]));
      if (u.rays) u.rays.value = s.rays ?? 0;
      if (u.turn) u.turn.value = at * 0.25;
      r.setRenderTarget(this.one);
      r.clear();
      r.render(this.sky.scene, flat);
      r.clearDepth();
      r.render(shot.scene, cam);
      r.setRenderTarget(into);
      if (this.add.u.map) this.add.u.map.value = this.one.texture;
      if (this.add.u.k) this.add.u.k.value = 1 / samples;
      r.render(this.add.scene, flat);
    }
  }

  draw({ shot, next, star }: Cut, t: number, samples: number) {
    this.expose(shot, t, samples, this.sums[0]);
    if (next) this.expose(next, t, samples, this.sums[1]);
    const u = this.show.u;
    if (u.a) u.a.value = this.sums[0].texture;
    if (u.b) u.b.value = this.sums[1].texture;
    if (u.open) u.open.value = star?.open ?? 0;
    if (star) {
      u.at?.value.set(star.x, star.y);
      u.one?.value.set(star.colors[0]);
      u.two?.value.set(star.colors[1]);
      if (u.turn) u.turn.value = star.turn ?? 0;
      if (u.round_) u.round_.value = star.round ? 1 : 0;
    }
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.show.scene, flat);
  }
}

/* ------------------------------------------------------------------- timing */

export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** How far something that lasts from `a` to `b` has come, shaped by an easing. */
export const seg = (t: number, a: number, b: number, ease: (n: number) => number = smooth) =>
  ease(clamp((t - a) / (b - a)));
export const linear = (n: number) => n;
export const smooth = (n: number) => n * n * n * (n * (n * 6 - 15) + 10);
export const fastOut = (n: number) => 1 - (1 - n) ** 4;
export const fastIn = (n: number) => n ** 3;
export const over = (n: number) => 1 + 2.6 * (n - 1) ** 3 + 1.6 * (n - 1) ** 2;
/** A spring that starts at `from` and settles at 1. */
export const spring = (t: number, from: number, quick = 1, loose = 6) => {
  const x = Math.max(0, t - from) * quick;
  return x === 0 ? 0 : 1 - Math.exp(-loose * x) * Math.cos(13 * x);
};
/** A knock at `from`: out and back a few times, then still. */
export const knock = (t: number, from: number, quick = 1, loose = 7) => {
  const x = (t - from) * quick;
  return x <= 0 ? 0 : Math.exp(-loose * x) * Math.sin(16 * x);
};
/** The same numbers on every computer. */
export function dice(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let x = Math.imul(s ^ (s >>> 15), 1 | s);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4_294_967_296;
  };
}
