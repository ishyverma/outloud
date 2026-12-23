import {
  Color,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PointLight,
  Quaternion,
  ShadowMaterial,
  Shape,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Act, Stage } from './stage';
import { coin, plastic, solid } from './toys';

const W = 170;
const H = 84;
const D = 118;
const WALL = 11;

/** The lid seen from the side: flat below, round on top. */
function lidShape(r: number, tall: number) {
  const s = new Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, tall * 0.35);
  s.bezierCurveTo(-r, tall * 0.95, -r * 0.6, tall, 0, tall);
  s.bezierCurveTo(r * 0.6, tall, r, tall * 0.95, r, tall * 0.35);
  s.lineTo(r, 0);
  s.closePath();
  return s;
}
const slab = (shape: Shape, width: number) => {
  const g = new ExtrudeGeometry(shape, {
    depth: width - 6,
    bevelSize: 3,
    bevelThickness: 3,
    bevelOffset: -3,
    bevelSegments: 5,
    curveSegments: 24,
  });
  g.translate(0, 0, -(width - 6) / 2);
  // Built looking along the chest, so turn it to lie across.
  g.rotateY(Math.PI / 2);
  return g;
};

export interface ChestState {
  /** Shut and waiting, or open. */
  open: boolean;
  /** Fidgets, to ask for attention. */
  eager: boolean;
}

/** A treasure chest with a hinge, a glow inside and a toy that comes out. */
export const chest =
  (state: { current: ChestState }, prize?: SVGSVGElement) =>
  (stage: Stage): Act => {
    const { scene, size, sun } = stage;
    const blue = plastic('#2f62ff');
    const light = plastic('#4d7dff');
    const gold = plastic('#ffb92e', { rough: 0.22, metal: 0.45 });
    const dark = plastic('#0b1140', { rough: 0.8 });
    const all = new Group();
    const body = new Group();
    all.add(body);
    scene.add(all);
    const put = (
      to: Group,
      m: Mesh['material'],
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      round = 5,
    ) => {
      const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 5, round), m);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      to.add(mesh);
      return mesh;
    };
    // Four walls and a floor, so there is an inside to look into.
    put(body, blue, W, H, WALL, 0, H / 2, D / 2 - WALL / 2);
    put(body, blue, W, H, WALL, 0, H / 2, -D / 2 + WALL / 2);
    put(body, blue, WALL, H, D, -W / 2 + WALL / 2, H / 2, 0);
    put(body, blue, WALL, H, D, W / 2 - WALL / 2, H / 2, 0);
    put(body, dark, W - 6, 10, D - 6, 0, 6, 0);
    for (const x of [-W / 2 + 18, W / 2 - 18]) {
      put(body, gold, 18, H + 4, 6, x, H / 2, D / 2 + 1, 2.5);
      put(body, gold, 18, H + 4, 6, x, H / 2, -D / 2 - 1, 2.5);
    }
    put(body, gold, W + 6, 9, D + 6, 0, 5, 0, 4);

    const lid = new Group();
    lid.position.set(0, H, -D / 2);
    body.add(lid);
    const top = new Group();
    top.position.set(0, 0, D / 2);
    lid.add(top);
    const cover = new Mesh(slab(lidShape(D / 2 + 3, 52), W + 6), light);
    cover.castShadow = true;
    cover.receiveShadow = true;
    top.add(cover);
    for (const x of [-W / 2 + 18, W / 2 - 18]) {
      const band = new Mesh(slab(lidShape(D / 2 + 6, 56), 18), gold);
      band.position.x = x;
      band.castShadow = true;
      top.add(band);
    }
    const lock = put(top, gold, 34, 40, 12, 0, -2, D / 2 + 6, 6);
    put(top, dark, 7, 15, 4, 0, -4, D / 2 + 12, 2);

    const glow = new PointLight('#ffd76a', 0, 420, 1.4);
    glow.position.set(0, H * 0.7, 0);
    body.add(glow);
    const shine = new Mesh(
      new PlaneGeometry(W - 20, D - 20),
      new MeshBasicMaterial({ color: '#ffcf4d', transparent: true, opacity: 0 }),
    );
    shine.rotation.x = -Math.PI / 2;
    shine.position.y = H * 0.55;
    body.add(shine);

    const ground = new Mesh(
      new PlaneGeometry(3000, 3000),
      new ShadowMaterial({ color: '#060b3a', opacity: 0.28 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    all.add(ground);

    // Coins that burst out with the lid.
    const COINS = 26;
    const coins = new InstancedMesh(coin(8), gold, COINS);
    coins.castShadow = true;
    coins.visible = false;
    coins.frustumCulled = false;
    all.add(coins);
    const flying = Array.from({ length: COINS }, () => ({
      at: new Vector3(),
      go: new Vector3(),
      q: new Quaternion(),
      spin: new Quaternion(),
    }));
    const toy = prize && solid(prize, 104);
    if (toy) {
      toy.visible = false;
      all.add(toy);
    }

    sun.castShadow = true;
    sun.position.set(-220, 620, 420);
    Object.assign(sun.shadow.camera, {
      left: -260,
      right: 260,
      top: 300,
      bottom: -260,
      near: 1,
      far: 1600,
    });
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 7;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 1;

    const fit = () => {
      // Drawn for a box 340 wide and 400 tall, resting near its bottom.
      const k = Math.min(size.w / 300, size.h / (prize ? 430 : 215));
      all.scale.setScalar(k);
      all.position.y = -size.h / 2 + 66 * k;
      all.rotation.set(0.3, -0.42, 0);
    };
    fit();

    let angle = state.current.open ? -1.95 : 0;
    let speed = 0;
    let rise = 0;
    let risen = 0;
    let since = state.current.open && !prize ? 9 : -1;
    let bump = 0;
    const m = new Matrix4();
    const one = new Vector3(1, 1, 1);
    const tint = new Color();
    return {
      tick(dt, t) {
        const { open, eager } = state.current;
        if (open && since < 0) {
          since = 0;
          speed = -13;
          bump = 1;
          coins.visible = true;
          for (const f of flying) {
            f.at.set((Math.random() - 0.5) * W * 0.6, H * 0.8, (Math.random() - 0.5) * D * 0.5);
            f.go.set(
              (Math.random() - 0.5) * 420,
              480 + Math.random() * 420,
              (Math.random() - 0.35) * 320,
            );
            f.spin.setFromAxisAngle(
              new Vector3(
                Math.random() - 0.5,
                Math.random() - 0.5,
                Math.random() - 0.5,
              ).normalize(),
              0.12 + Math.random() * 0.16,
            );
          }
        }
        if (since >= 0) since += dt;
        // The lid is on a spring, and the hinge stops it.
        speed += ((open ? -1.95 - angle : -angle) * 130 - speed * 11) * dt;
        angle = Math.min(0, angle + speed * dt);
        lid.rotation.x = angle;
        bump *= Math.exp(-7 * dt);
        body.scale.set(1 + bump * 0.09, 1 - bump * 0.13, 1 + bump * 0.09);
        const lit = open ? Math.min(1, Math.max(0, since) * 3) : 0;
        glow.intensity = lit * (15_000 + Math.sin(t * 5) * 1800);
        shine.material.opacity = lit * 0.92;
        shine.material.color.copy(tint.set('#ffcf4d'));
        if (eager && !open) {
          // Every couple of seconds something inside wants out.
          const beat = (t % 2.1) / 0.62;
          const kick = beat < 1 ? Math.sin(beat * Math.PI * 5) * (1 - beat) : 0;
          body.rotation.z = kick * 0.075;
          body.position.y = Math.max(0, Math.sin(Math.min(1, beat) * Math.PI)) * 9;
          lid.rotation.x = Math.min(0, -Math.abs(kick) * 0.16);
        } else {
          body.rotation.z *= 0.8;
          body.position.y *= 0.8;
        }
        if (coins.visible) {
          flying.forEach((f, i) => {
            f.go.y -= 1500 * dt;
            f.at.addScaledVector(f.go, dt);
            if (f.at.y < 5) {
              f.at.y = 5;
              f.go.y = f.go.y < -120 ? -f.go.y * 0.36 : 0;
              f.go.x *= 0.72;
              f.go.z *= 0.72;
            }
            if (f.go.lengthSq() > 600) f.q.multiply(f.spin);
            const small = Math.max(0, Math.min(1, (3.4 - since) * 2));
            m.compose(f.at, f.q, one.setScalar(small));
            coins.setMatrixAt(i, m);
          });
          coins.instanceMatrix.needsUpdate = true;
          if (since > 3.5) coins.visible = false;
        }
        if (toy && open && since > 0.16) {
          toy.visible = true;
          risen += ((1 - rise) * 60 - risen * 9) * dt;
          rise += risen * dt;
          toy.position.set(0, H * 0.4 + rise * 172 + Math.sin(t * 2) * 4 * Math.min(1, rise), 12);
          toy.scale.setScalar((104 / 64) * Math.max(0.05, Math.min(1.1, rise)));
          toy.rotation.set(-0.3, since * 1.5 + 6 * Math.exp(-since * 1.6), 0);
        }
        lock.position.y = -2;
        return eager || Boolean(prize && open) || Math.abs(speed) > 0.01 || coins.visible;
      },
      resize: fit,
    };
  };
