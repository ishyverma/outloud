import { renderToStaticMarkup } from 'react-dom/server';
import {
  CanvasTexture,
  Color,
  type ColorRepresentation,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  PlaneGeometry,
  RGBADepthPacking,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { PipArt } from '../../components/pip-art';
import type { Face } from '../../lib/moods';
import { pose, type STILL } from '../../lib/pip';
import { clamp, fastIn, knock, linear, mix, seg } from './engine';
import { spot } from './props';

const PIXELS = 900;

/** One drawing of Pip on a see-through sheet. Everyone who plays Pip shares it. */
export class Drawing {
  readonly map: CanvasTexture;
  private readonly page: CanvasRenderingContext2D;
  private readonly tint: string;

  constructor(tint = '') {
    const c = document.createElement('canvas');
    c.width = c.height = PIXELS;
    this.page = c.getContext('2d') as CanvasRenderingContext2D;
    this.map = new CanvasTexture(c);
    this.map.colorSpace = SRGBColorSpace;
    this.map.anisotropy = 8;
    this.tint = tint;
  }
  async draw(face: Face, extra: typeof STILL, props: { mic?: boolean; glasses?: boolean } = {}) {
    const at = { ...pose(face, extra), shadow: 0 };
    const svg = renderToStaticMarkup(<PipArt id="p" at={at} {...props} />).replace(
      '<svg ',
      `<svg width="${PIXELS}" height="${PIXELS}" `,
    );
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await img.decode();
    this.page.clearRect(0, 0, PIXELS, PIXELS);
    this.page.filter = this.tint || 'none';
    this.page.drawImage(img, 0, 0, PIXELS, PIXELS);
    this.map.needsUpdate = true;
  }
}

export interface Stand {
  /** Where the feet are. */
  at: Vector3;
  /** Below zero is flat and wide, above is tall and thin. */
  squash?: number;
  /** Turning over, in radians, around the middle of the body. */
  spin?: number;
  /** The way the camera is turned, so Pip always faces it. */
  yaw?: number;
  pitch?: number;
  size?: number;
  /** How high above the ground, for the shadow. Leave it out for none. */
  above?: number;
}

/** Pip in one shot: a paper figure in a solid world, with a real shadow. */
export class Pip {
  readonly all = new Group();
  readonly shadow: Mesh;
  private readonly turn = new Group();
  private readonly body: Mesh<PlaneGeometry, MeshBasicMaterial>;

  constructor(drawing: Drawing) {
    const g = new PlaneGeometry(1, 1);
    // The feet stand an eighth of the way up the sheet.
    g.translate(0, 0.375, 0);
    this.body = new Mesh(
      g,
      new MeshBasicMaterial({ map: drawing.map, transparent: true, alphaTest: 0.02 }),
    );
    this.body.castShadow = true;
    this.body.customDepthMaterial = new MeshDepthMaterial({
      depthPacking: RGBADepthPacking,
      map: drawing.map,
      alphaTest: 0.5,
    });
    this.body.renderOrder = 5;
    this.turn.add(this.body);
    this.all.add(this.turn);
    this.shadow = spot(1);
    this.all.add(this.shadow);
  }
  light(c: ColorRepresentation) {
    this.body.material.color = new Color(c);
  }
  stand({ at, squash = 0, spin = 0, yaw = 0, pitch = 0, size = 380, above }: Stand) {
    const s = Math.max(-0.6, Math.min(0.6, squash));
    this.all.position.copy(at);
    this.turn.rotation.set(-pitch, yaw, 0, 'YXZ');
    this.body.scale.set(size * (1 - s * 0.62), size * (1 + s), 1);
    // Somersaults go around the belly, not around the feet.
    const belly = size * 0.38 * (1 + s);
    this.body.rotation.z = spin;
    this.body.position.set(Math.sin(spin) * belly, belly - Math.cos(spin) * belly, 0);
    this.shadow.visible = above !== undefined;
    if (above !== undefined) {
      const near = clamp(1 - above / 420);
      this.shadow.position.y = -above + 7;
      this.shadow.scale.setScalar(size * (0.2 + near * 0.13));
      (this.shadow.material as MeshBasicMaterial).opacity = near;
    }
  }
}

export interface Hop {
  /** When and where the feet touch down. */
  land: number;
  to: Vector3;
  /** Seconds in the air, and how high. */
  air?: number;
  high?: number;
  /** Turns in the air. */
  turns?: number;
}

/**
 * Where someone is who hops from place to place. Before each hop they crouch, in
 * the air they stretch, and on landing they squash and wobble back.
 */
export function hopper(from: Vector3, hops: Hop[]) {
  const where = place(from, hops);
  return (t: number) => ({ ...where(t), squash: soft((x) => where(x).squash, t) });
}
/** Bodies don't change shape from one instant to the next. */
export const soft = (f: (t: number) => number, t: number) => {
  let sum = 0;
  for (let i = -3; i <= 3; i++) sum += f(t + i * 0.011);
  return sum / 7;
};
function place(from: Vector3, hops: Hop[]) {
  return (t: number) => {
    const next = hops.findIndex((h) => t < h.land);
    const last = hops[(next < 0 ? hops.length : next) - 1];
    const now = next < 0 ? undefined : hops[next];
    const start = last?.to ?? from;
    const down = last ? t - last.land : 0;
    // From stretched to flat takes a few frames, or it would look like two bodies.
    let squash = last
      ? mix(0.2, -0.44 * Math.exp(-7 * down) * Math.cos(19 * down), clamp(down / 0.055))
      : 0;
    const at = start.clone();
    if (!now) return { at, squash, spin: 0, above: 0, flying: 0, ground: at.clone() };
    const air = now.air ?? 0.36;
    const off = now.land - air;
    if (t < off) {
      squash += -0.26 * seg(t, off - 0.12, off, fastIn);
      return { at, squash, spin: 0, above: 0, flying: 0, ground: at.clone() };
    }
    const k = seg(t, off, now.land, linear);
    const high = now.high ?? 170;
    at.lerp(now.to, k);
    const ground = at.clone();
    const up = 4 * high * k * (1 - k);
    at.y += up;
    squash = Math.abs(1 - 2 * k) ** 1.4 * 0.24 - 0.03;
    const spin = -(now.turns ?? 0) * Math.PI * 2 * seg(k, 0.08, 0.9);
    return { at, squash, spin, above: up, flying: Math.sin(k * Math.PI), ground };
  };
}

/** The average of the last moments and the next ones: a camera operator's idea of following. */
export function follow(where: (t: number) => Vector3, t: number, wide = 0.34) {
  const sum = new Vector3();
  let all = 0;
  for (let i = -5; i <= 5; i++) {
    const k = 1 - (i / 6) ** 2;
    sum.addScaledVector(where(t + (i / 5) * wide), k);
    all += k;
  }
  return sum.divideScalar(all);
}
/** How far down something is pushed after a landing. */
export const press = (t: number, at: number, deep = 26) =>
  t < at ? 0 : -deep * clamp((t - at) / 0.05) * Math.exp(-6 * (t - at)) * Math.cos(15 * (t - at));
export const wobble = (t: number, at: number, k = 1) => knock(t, at) * k;
export const v = (x: number, y: number, z = 0) => new Vector3(x, y, z);
export const between = (a: Vector3, b: Vector3, k: number) =>
  v(mix(a.x, b.x, k), mix(a.y, b.y, k), mix(a.z, b.z, k));
