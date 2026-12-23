import {
  CanvasTexture,
  Group,
  LinearFilter,
  Mesh,
  type MeshPhysicalMaterial,
  PlaneGeometry,
  ShadowMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Act, Stage } from './stage';
import { plastic } from './toys';

const W = 96;
const H = 56;

export interface TowerState {
  /** Bottom to top. A block that is gone flies off by itself. */
  blocks: { id: number; c: string; pair: string; color: string }[];
  /** Goes up by one with every wrong move. */
  slips: number;
}

/** The bracket, printed on both sides you can see. */
function print(c: string, pair: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const x = canvas.getContext('2d');
  if (x) {
    x.font = '700 118px ui-monospace, Menlo, monospace';
    x.textBaseline = 'middle';
    x.fillStyle = '#060b3a';
    x.textAlign = 'right';
    x.fillText(c, 124, 86);
    x.globalAlpha = 0.28;
    x.textAlign = 'left';
    x.fillText(pair, 132, 86);
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  t.anisotropy = 4;
  return t;
}

interface Block {
  id: number;
  mesh: Group;
  y: number;
  vy: number;
  age: number;
  squash: number;
  vs: number;
  turn: number;
  /** Set once it leaves. */
  off?: { v: Vector3; spin: Vector3; t: number };
}

/** Blocks with weight: they drop, squash the ones below, wobble and fly. */
export const tower =
  (state: { current: TowerState }) =>
  (stage: Stage): Act => {
    const { scene, size, sun } = stage;
    const all = new Group();
    scene.add(all);
    const base = new Mesh(new RoundedBoxGeometry(136, 14, 136, 5, 6), plastic('#8fb4ff'));
    base.position.y = -7;
    base.receiveShadow = true;
    base.castShadow = true;
    const ground = new Mesh(
      new PlaneGeometry(3000, 3000),
      new ShadowMaterial({ color: '#060b3a', opacity: 0.22 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -14;
    ground.receiveShadow = true;
    all.add(base, ground);

    sun.castShadow = true;
    sun.position.set(-260, 760, 420);
    Object.assign(sun.shadow.camera, {
      left: -300,
      right: 300,
      top: 420,
      bottom: -200,
      near: 1,
      far: 1800,
    });
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 6;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 1;

    const live: Block[] = [];
    let slips = state.current.slips;
    let sway = 0;
    let swaying = 0;
    const fit = () => {
      // The scene is wider than the space it is given, so blocks can fly past the edge.
      const k = size.h / 400;
      all.scale.setScalar(k);
      all.position.y = -size.h / 2 + 78 * k;
      all.rotation.set(0.34, -0.6, 0);
    };
    fit();

    function build(b: TowerState['blocks'][number], level: number): Block {
      const mesh = new Group();
      const box = new Mesh(new RoundedBoxGeometry(W, H, W, 6, 9), plastic(b.color));
      box.castShadow = true;
      box.receiveShadow = true;
      mesh.add(box);
      const map = print(b.c, b.pair);
      for (const side of [0, 1]) {
        const m = plastic('#ffffff') as MeshPhysicalMaterial;
        Object.assign(m, { map, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
        const face = new Mesh(new PlaneGeometry(74, 46), m);
        face.rotation.y = side ? Math.PI / 2 : 0;
        face.position.set(side ? W / 2 + 0.6 : 0, 0, side ? 0 : W / 2 + 0.6);
        mesh.add(face);
      }
      all.add(mesh);
      return {
        id: b.id,
        mesh,
        y: level * H + 205,
        vy: -120,
        age: 0,
        squash: 0,
        vs: 0,
        turn: (((b.id * 37) % 11) - 5) * 0.02,
      };
    }

    return {
      tick(dt) {
        const want = state.current.blocks;
        for (const b of live)
          if (!b.off && !want.some((w) => w.id === b.id)) {
            b.off = {
              v: new Vector3(300 + Math.random() * 120, 420, 160),
              spin: new Vector3(-3 - Math.random() * 3, 4, -7),
              t: 0,
            };
            // What is left springs up, now that the weight is gone.
            swaying += 0.5;
          }
        want.forEach((w, level) => {
          if (!live.some((b) => b.id === w.id)) live.push(build(w, level));
        });
        if (state.current.slips !== slips) {
          slips = state.current.slips;
          swaying += 5.5;
        }
        swaying += (-sway * 170 - swaying * 4.2) * dt;
        sway += swaying * dt;

        let busy = Math.abs(sway) + Math.abs(swaying) > 0.02;
        const stack = live.filter((b) => !b.off).sort((a, b) => a.y - b.y);
        let y = 0;
        stack.forEach((b, level) => {
          b.vs += (-b.squash * 520 - b.vs * 17) * dt;
          b.squash += b.vs * dt;
          const rest = y + H / 2;
          if (b.y > rest + 0.5 || b.vy > 0) {
            b.vy -= 2600 * dt;
            b.y += b.vy * dt;
            busy = true;
          }
          if (b.y <= rest) {
            if (b.vy < -200) {
              // The hit goes down through the whole tower.
              for (let i = level; i >= 0; i--) {
                const s = stack[i];
                if (s) s.vs += (-b.vy / 1000) * 3.4 * 0.62 ** (level - i);
              }
              swaying += 0.35;
              b.vy = -b.vy * 0.16;
            } else b.vy = 0;
            b.y = rest;
          }
          const s = Math.max(-0.3, Math.min(0.34, b.squash));
          if (Math.abs(b.vs) + Math.abs(b.squash) > 0.01) busy = true;
          // Higher blocks swing further, like a real pile.
          const swing = sway * (level + 0.6) ** 1.35;
          b.mesh.position.set(swing * 9, b.y - (s * H) / 2, 0);
          b.mesh.rotation.set(0, b.turn, -swing * 0.075);
          // It pops into being above the tower, then falls.
          b.age += dt;
          const born = Math.min(1, b.age / 0.11);
          b.mesh.scale.set(born * (1 + s * 0.42), born * (1 - s), born * (1 + s * 0.42));
          y += H * (1 - s);
        });
        for (const b of live) {
          if (!b.off) continue;
          busy = true;
          b.off.t += dt;
          b.off.v.y -= 1700 * dt;
          b.mesh.position.addScaledVector(b.off.v, dt);
          b.mesh.rotation.x += b.off.spin.x * dt;
          b.mesh.rotation.y += b.off.spin.y * dt;
          b.mesh.rotation.z += b.off.spin.z * dt;
          b.mesh.scale.setScalar(Math.max(0, Math.min(1, (0.85 - b.off.t) * 3)));
        }
        for (let i = live.length - 1; i >= 0; i--) {
          const b = live[i] as Block;
          if (!b.off || b.off.t < 0.86) continue;
          all.remove(b.mesh);
          b.mesh.traverse((o) => {
            if (o instanceof Mesh) {
              o.geometry.dispose();
              const m = o.material as MeshPhysicalMaterial;
              m.map?.dispose();
              m.dispose();
            }
          });
          live.splice(i, 1);
        }
        return busy;
      },
      resize: fit,
    };
  };
