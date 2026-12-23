import {
  BufferAttribute,
  type BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Glossy plastic, like something from a toy shop. */
export const plastic = (color: string, more: { rough?: number; metal?: number } = {}) =>
  new MeshPhysicalMaterial({
    color: new Color(color),
    roughness: more.rough ?? 0.34,
    metalness: more.metal ?? 0,
    clearcoat: 0.7,
    clearcoatRoughness: 0.22,
  });

const DEEP = 15;

/**
 * Turns one of our drawings into a solid thing. Every filled shape is cut out of
 * thick plastic, later ones a little thicker so they stand out on both sides, and
 * every line becomes a rod. The drawing stays the only source, so the flat and
 * the solid toy can never drift apart.
 */
export function solid(svg: SVGSVGElement, size: number): Group {
  const parts: BufferGeometry[] = [];
  const { paths } = new SVGLoader().parse(svg.outerHTML);
  let deep = 0;
  const add = (made: BufferGeometry, color: string) => {
    const g = made.index ? made.toNonIndexed() : made;
    g.deleteAttribute('uv');
    // The colour goes into the points, so a whole toy is a single thing to draw.
    const { r, g: green, b } = new Color(color);
    const n = g.getAttribute('position').count;
    const paint = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) paint.set([r, green, b], i * 3);
    g.setAttribute('color', new BufferAttribute(paint, 3));
    parts.push(g);
  };
  for (const path of paths) {
    const style = path.userData?.style as {
      fill?: string;
      stroke?: string;
      strokeWidth: number;
      strokeOpacity: number;
    };
    // A line with no fill of its own counts as black here, which none of our toys use.
    const filled = style.fill && style.fill !== 'none' && style.fill !== '#000';
    if (filled) {
      deep = deep ? deep + 2.4 : DEEP;
      const g = new ExtrudeGeometry(path.toShapes(), {
        depth: deep - 3,
        bevelThickness: 1.5,
        bevelSize: 1.5,
        bevelOffset: -1.5,
        bevelSegments: 4,
        curveSegments: 20,
      });
      g.translate(0, 0, -(deep - 3) / 2);
      add(g, style.fill as string);
      continue;
    }
    if (!style.stroke || style.stroke === 'none' || style.strokeWidth < 1.7) continue;
    const r = style.strokeWidth / 2;
    // On top of a shape a line sits on both faces. Alone, it is the shape.
    const layers = deep ? [deep / 2, -deep / 2] : [0];
    for (const sub of path.subPaths) {
      const flat = sub.getPoints(10);
      for (const z of layers) {
        const points = flat.map((p) => new Vector3(p.x, p.y, z));
        if (points.length < 2) continue;
        const curve = new CatmullRomCurve3(points, false, 'catmullrom', 0);
        add(new TubeGeometry(curve, Math.max(2, points.length * 3), r, 10), style.stroke);
        for (const end of [points[0], points.at(-1)] as Vector3[]) {
          const cap = new SphereGeometry(r, 12, 10);
          cap.translate(end.x, end.y, end.z);
          add(cap, style.stroke);
        }
      }
    }
  }
  // Drawings live on a 64 by 64 sheet with y pointing down.
  const m = plastic('#ffffff');
  m.vertexColors = true;
  const inner = new Mesh(mergeGeometries(parts), m);
  for (const p of parts) p.dispose();
  inner.castShadow = true;
  inner.receiveShadow = true;
  inner.position.set(-32, 32, 0);
  inner.scale.set(1, -1, 1);
  const toy = new Group();
  toy.add(inner);
  toy.scale.setScalar(size / 64);
  return toy;
}

/** A coin, for showers of gold. */
export function coin(r: number) {
  const g = new CylinderGeometry(r, r, r * 0.34, 28);
  g.rotateX(Math.PI / 2);
  return g;
}
