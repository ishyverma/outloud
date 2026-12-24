import { renderToStaticMarkup } from 'react-dom/server';
import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  type ColorRepresentation,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Piece, type PieceName } from '../../components/pieces';
import { plastic, solid } from '../../lib/gl/toys';
import { clamp, dice } from './engine';

export const C = {
  pip: '#2f62ff',
  deep: '#1a3dc4',
  sky: '#8fb4ff',
  ink: '#0b1140',
  gold: '#ffc02a',
  amber: '#ff9a0a',
  pink: '#ff7db1',
  mint: '#35cf9b',
  violet: '#8a63ff',
  coral: '#ff6f61',
  white: '#ffffff',
};

const shade = <T extends Mesh>(m: T, cast = true) => {
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
};

/** One of our drawings, cut out of thick plastic. */
export function toy(name: PieceName, size: number) {
  const outerHTML = renderToStaticMarkup(<Piece name={name} />);
  const g = solid({ outerHTML } as SVGSVGElement, size);
  // The drawing hangs from its corner, so centre it for spinning.
  return g;
}

/** A flat shape from a path on a 24 by 24 sheet, made thick. */
export function cutout(d: string, size: number, deep: number, color: ColorRepresentation) {
  const { paths } = new SVGLoader().parse(
    `<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`,
  );
  const shapes = paths.flatMap((p) => p.toShapes());
  const g = new ExtrudeGeometry(shapes, {
    depth: deep,
    bevelSize: 0.35,
    bevelThickness: 0.35,
    bevelOffset: -0.35,
    bevelSegments: 3,
    curveSegments: 16,
  });
  g.translate(-12, -12, 0);
  // Drawings have y pointing down. Turning it over keeps the front in front.
  g.rotateX(Math.PI);
  g.scale(size / 24, size / 24, 1);
  return shade(new Mesh(g, plastic(String(color))));
}
export const STAR =
  'M12 2.6l2.9 5.9 6.500.95-4.700 4.600 1.100 6.450L12 17.450 6.200 20.500l1.100-6.450-4.700-4.600 6.500-.95z';
export const CHECK = 'M4.200 12.600l2.600-2.600 3.300 3.300L17.300 6l2.600 2.600-9.800 9.900z';

/** A chunky round button, the size of a stage. */
export function stone(r: number, color: string, side: string) {
  const all = new Group();
  const top = new Group();
  all.add(top);
  const profile = (radius: number, low: number, high: number, round: number) => {
    const p = [new Vector2(0, low), new Vector2(radius - round, low)];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI * 0.5;
      p.push(new Vector2(radius - round + Math.sin(a) * round, high - round + Math.cos(a) * round));
    }
    // From the edge to the middle, along the top.
    const edge = p.splice(2).reverse();
    return new LatheGeometry([...p, ...edge, new Vector2(0, high)], 72);
  };
  const face = plastic(color);
  const rim = plastic(side);
  top.add(shade(new Mesh(profile(r, -54, 0, 14), face)));
  const low = shade(new Mesh(profile(r * 1.02, -96, -44, 10), rim));
  all.add(low);
  // The lighter dish in the middle that every button on the site has.
  const dish = new Mesh(profile(r * 0.8, -2, 5, 5), plastic(color));
  top.add(shade(dish, false));
  const inner = dish.material as MeshStandardMaterial;
  const paint = (c: ColorRepresentation, edge: ColorRepresentation) => {
    face.color.set(c);
    inner.color.set(c).lerp(new Color('#ffffff'), 0.16);
    rim.color.set(edge);
  };
  paint(color, side);
  return { all, top, paint };
}

/** A block with a bracket on it. */
export function block(w: number, h: number, d: number, color: string, glyph?: string) {
  const g = new Group();
  g.add(
    shade(new Mesh(new RoundedBoxGeometry(w, h, d, 6, Math.min(w, h, d) * 0.16), plastic(color))),
  );
  if (glyph) {
    const map = writing(glyph, 512, 256);
    const face = new Mesh(
      new BoxGeometry(w * 0.86, h * 0.86, 0.1),
      new MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    );
    face.position.z = d / 2 + 1.5;
    g.add(face);
  }
  return g;
}

/** Words on a see-through sheet, in the site's own type. */
export function writing(text: string, w: number, h: number, color = '#ffffff', size = h * 0.86) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  x.font = `800 ${size}px Bricolage`;
  x.fillStyle = color;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, w / 2, h * 0.53);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** A cloud: a few round puffs with a flat bottom. */
export function cloud(
  seed: number,
  size: number,
  color: ColorRepresentation = '#ffffff',
  lit = 0.2,
) {
  const roll = dice(seed);
  const parts: BufferGeometry[] = [];
  const n = 6 + Math.floor(roll() * 3);
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const hump = Math.sin(k * Math.PI);
    const r = size * (0.13 + hump * 0.17 + roll() * 0.05);
    const s = new SphereGeometry(r, 30, 22);
    s.translate((k - 0.5) * size * 0.95, r * 0.55, (roll() - 0.5) * size * 0.2);
    parts.push(s);
  }
  const g = mergeGeometries(parts);
  const at = g.getAttribute('position');
  for (let i = 0; i < at.count; i++) if (at.getY(i) < 0) at.setY(i, at.getY(i) * 0.12);
  const m = new MeshStandardMaterial({
    color,
    roughness: 1,
    emissive: new Color(color),
    emissiveIntensity: lit,
  });
  const c = new Mesh(g, m);
  c.receiveShadow = false;
  return c;
}

/** Many clouds at once. Each one has its own place, size and slow drift. */
export function clouds(
  list: [x: number, y: number, z: number, size: number][],
  color: ColorRepresentation = '#ffffff',
  lit = 0.2,
) {
  const all = new Group();
  const each = list.map(([x, y, z, size], i) => {
    const c = cloud(i * 71 + Math.round(size) + 3, size, color, lit);
    c.position.set(x, y, z);
    all.add(c);
    return c;
  });
  return {
    all,
    move: (t: number, speed = 14) => {
      each.forEach((c, i) => {
        const from = list[i] as [number, number, number, number];
        c.position.x = from[0] + t * speed * (0.6 + (i % 3) * 0.4);
        c.position.y = from[1] + Math.sin(t * 0.7 + i * 2.1) * 9;
      });
    },
    tint: (c: ColorRepresentation, light: number) => {
      for (const m of each) {
        const s = m.material as MeshStandardMaterial;
        s.color.set(c);
        s.emissive.set(c);
        s.emissiveIntensity = light;
      }
    },
  };
}

/** Bits of paper and coins thrown from one point. Where each one is depends only on the time. */
export function confetti(
  seed: number,
  count: number,
  {
    up = 1500,
    out = 1100,
    size = 26,
    colors = [C.gold, C.pip, C.pink, C.mint, C.white, C.violet],
  } = {},
) {
  const roll = dice(seed);
  const mesh = new InstancedMesh(
    new RoundedBoxGeometry(size, size * 0.62, size * 0.16, 2, 2),
    plastic('#ffffff'),
    count,
  );
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  const bits = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, new Color(colors[Math.floor(roll() * colors.length)]));
    const a = roll() * Math.PI * 2;
    const far = 0.25 + roll() * 0.75;
    return {
      go: new Vector3(
        Math.cos(a) * out * far,
        up * (0.45 + roll() * 0.75),
        Math.sin(a) * out * far,
      ),
      axis: new Vector3(roll() - 0.5, roll() - 0.5, roll() - 0.5).normalize(),
      spin: 5 + roll() * 12,
      sway: roll() * 9,
      k: 0.6 + roll() * 0.8,
    };
  });
  const m = new Matrix4();
  const q = new Quaternion();
  const p = new Vector3();
  const s = new Vector3();
  return {
    mesh,
    move(age: number, fall = 1700, life = 3) {
      mesh.visible = age > 0 && age < life;
      if (!mesh.visible) return;
      bits.forEach((b, i) => {
        // Paper is thrown hard and then the air catches it.
        const slow = (1 - Math.exp(-2.4 * age)) / 2.4;
        p.copy(b.go).multiplyScalar(slow);
        p.y -= fall * (age / 2.4 - slow / 2.4);
        p.x += Math.sin(age * 5 + b.sway) * 26;
        q.setFromAxisAngle(b.axis, age * b.spin + b.sway);
        m.compose(p, q, s.setScalar(b.k * clamp(age * 12) * clamp((life - age) * 3)));
        mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** The soft dark spot under someone's feet. */
export function spot(r: number) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(6,11,58,.55)');
  g.addColorStop(1, 'rgba(6,11,58,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  const m = new Mesh(
    new CircleGeometry(r, 32),
    new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}
