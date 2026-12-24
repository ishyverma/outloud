import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  Points,
  PointsMaterial,
  SphereGeometry,
  TorusGeometry,
  type Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { PieceName } from '../../components/pieces';
import { coin, plastic } from '../../lib/gl/toys';
import { type Drawing, follow, hopper, Pip, press, soft, v } from './actor';
import {
  clamp,
  dice,
  type Film,
  fastIn,
  fastOut,
  knock,
  type Look,
  linear,
  mix,
  type Shot,
  seg,
  smooth,
  spring,
} from './engine';
import { block, C, CHECK, clouds, confetti, cutout, STAR, stone, toy, writing } from './props';
import { AT } from './timeline.mjs';

/** Toys that hang in the sky and turn slowly. */
export function floaters(list: [PieceName, x: number, y: number, z: number, size: number][]) {
  const all = new Group();
  const each = list.map(([name, x, y, z, size]) => {
    const g = toy(name, size);
    g.position.set(x, y, z);
    all.add(g);
    return g;
  });
  return {
    all,
    each,
    move: (t: number) => {
      each.forEach((g, i) => {
        const y = list[i]?.[2] ?? 0;
        g.position.y = y + Math.sin(t * 1.3 + i * 1.9) * 16;
        g.rotation.set(
          Math.sin(t * 0.8 + i) * 0.3,
          t * (i % 2 ? 0.9 : -0.8) + i,
          Math.sin(t + i) * 0.16,
        );
      });
    },
  };
}

/** A round hill under someone's feet. */
export const hill = (r: number, color: string) => {
  const skin = plastic(color, { rough: 1 });
  skin.clearcoat = 0;
  const m = new Mesh(new SphereGeometry(r, 96, 64), skin);
  m.position.y = -r;
  m.receiveShadow = true;
  return m;
};

/* -------------------------------------------------------------- night, and day */

const home = v(0, 0, 0);
const HOPS = AT.hops.map((land: number, i: number) => {
  const n = i + 1;
  const last = i === AT.hops.length - 1;
  return {
    land,
    to: v(n * 330, 30 + n * 86, (n % 2 ? -1 : 1) * 95 - n * 26),
    air: last ? 0.42 : 0.36,
    high: last ? 260 : 175,
    turns: i === 3 ? 1 : 0,
  };
});
const path = hopper(home, HOPS);
/** The springboard throws Pip through the clouds. */
const away = (t: number) => {
  const x = Math.max(0, t - (AT.hops.at(-1) as number) - 0.16);
  return x * x * 5200 + x * 1700;
};

/** Both the night and the day are seen by this camera, so the star can open between them. */
function opening(t: number): Look {
  const last = AT.hops.at(-1) as number;
  const back = seg(t, 0.9, 2.35);
  const close = seg(t, AT.slow, AT.shout - 0.06);
  const burst = spring(t, AT.shout, 0.62, 5);
  let zoom = mix(0.36, 1.18, back);
  zoom = mix(zoom, 0.46, close);
  zoom = mix(zoom, 0.98, burst);
  const at = v(mix(20, 90, back), mix(120, 470, back), 0);
  at.lerp(v(0, 128, 0), close);
  at.lerp(v(0, 170, 0), clamp(burst));
  const shake = t > AT.shout ? Math.exp(-5 * (t - AT.shout)) : 0;
  at.x += Math.sin(t * 73) * 16 * shake;
  at.y += Math.cos(t * 61) * 16 * shake;
  const go = seg(t, 4.7, 5.7);
  if (go > 0) {
    const f = follow((x) => path(x).ground, t).add(v(60, 165, 0));
    at.lerp(f, go);
  }
  const up = t > last + 0.16 ? away(t) * 0.93 : 0;
  at.y += up;
  return {
    at,
    zoom: zoom * mix(1, 0.8, go),
    yaw: mix(mix(0.1, -0.06, back), -0.42, go) + seg(t, 6, 8.5) * 0.3,
    pitch: mix(mix(0.02, -0.07, back) * (1 - close), 0.27, go),
    roll: mix(0, -0.05, back) * (1 - close) + Math.sin(t * 57) * 0.02 * shake,
    lens: mix(1.2, 0.9, go),
  };
}

export function night(film: Film, drawing: Drawing): Shot {
  const { scene, sun } = film.stage(0.5);
  sun.color.set('#9fb0ff');
  scene.add(hill(1000, '#2b2f7d'));
  const roll = dice(5);
  const stars = new BufferGeometry();
  const at: number[] = [];
  for (let i = 0; i < 420; i++)
    at.push((roll() - 0.5) * 7600, (roll() - 0.25) * 4600, -2600 - roll() * 700);
  stars.setAttribute('position', new Float32BufferAttribute(at, 3));
  scene.add(new Points(stars, new PointsMaterial({ color: '#cdd8ff', size: 13 })));
  const far = clouds(
    [
      [-1500, 420, -1300, 900],
      [1450, 760, -1500, 1100],
      [-1250, 1150, -1700, 900],
      [1200, -60, -900, 800],
      [-900, -160, 260, 620],
      [980, -210, 420, 700],
    ],
    '#4b3f9e',
    0.12,
  );
  scene.add(far.all);

  // The tower. Every board is one more problem.
  const N = 34;
  const W = 440;
  const T = 40;
  const boards = Array.from({ length: N }, (_, i) => {
    const g = new Group();
    const m = new Mesh(
      new RoundedBoxGeometry(W, T - 4, 300, 4, 9),
      plastic(['#9aa3c4', '#8791b6', '#a7afcd'][i % 3] as string, { rough: 0.7 }),
    );
    m.castShadow = true;
    m.receiveShadow = true;
    const face = new Mesh(
      new RoundedBoxGeometry(W * 0.8, T * 0.6, 1, 1, 0.4),
      new MeshBasicMaterial({
        map: writing(`☐  Problem ${214 + i}`, 640, 48, '#474f7c', 34),
        transparent: true,
        depthWrite: false,
      }),
    );
    face.position.z = 151;
    g.add(m, face);
    scene.add(g);
    return {
      g,
      x: (roll() - 0.5) * 54,
      turn: (roll() - 0.5) * 0.24,
      fly: v((roll() - 0.5) * 2.2, 0.35 + roll() * 1.1, 0.5 + roll() * 1.3).normalize(),
      spin: v(roll() - 0.5, roll() - 0.5, roll() - 0.5).multiplyScalar(16),
      fast: 0.8 + roll() * 0.7,
    };
  });
  const pip = new Pip(drawing);
  scene.add(pip.all);
  const rings = [0, 1, 2].map(() => {
    const m = new Mesh(
      new TorusGeometry(1, 0.035, 10, 90),
      new MeshBasicMaterial({ color: '#ffffff', transparent: true }),
    );
    scene.add(m);
    return m;
  });

  return {
    scene,
    sun,
    sky: (t) => {
      const lit = seg(t, AT.slow, AT.shout);
      return {
        top: '#0a0d3a',
        low: '#4a3aa6',
        glow: '#6b54d8',
        glowAt: [0.5, 0.3],
        rays: lit * 0.5,
      };
    },
    look: opening,
    move: (t) => {
      far.move(t);
      // While Pip breathes in, the world holds its breath too.
      const slow = Math.max(0, Math.min(t, AT.shout) - AT.slow);
      const x = Math.min(t, AT.slow) + slow * 0.13;
      const sway = Math.sin(x * 2.4) * 0.018 * seg(x, 0.8, 2);
      const fall = Math.max(0, x - AT.fall);
      const blast = Math.max(0, t - AT.shout);
      boards.forEach((b, i) => {
        // The last few drop onto the top while we look up.
        const late = i - (N - 7);
        const lands = 1.45 + late * 0.13;
        const drop = late >= 0 ? (1 - seg(t, lands - 0.3, lands, fastIn)) * 1500 : 0;
        const k = i / N;
        const lean = Math.min(sway * k * 1.6 + fall * fall * (2.1 + k * 2.4), 0.12 + k * 1.5);
        const y = 24 + i * T;
        const base = v(300, 0, -330);
        const p = v(
          b.x + Math.sin(-lean) * y * 0.75,
          Math.cos(lean) * y + drop,
          Math.sin(lean) * y * 0.8,
        ).add(base);
        b.g.position.copy(p);
        b.g.rotation.set(lean * 0.9 + fall * b.turn * 3, b.turn, lean * 0.62);
        if (blast > 0) {
          const far = (1 - Math.exp(-3.4 * blast)) * 3600 * b.fast;
          b.g.position.addScaledVector(b.fly, far);
          b.g.rotation.x += b.spin.x * blast;
          b.g.rotation.y += b.spin.y * blast;
          b.g.rotation.z += b.spin.z * blast;
        }
      });
      const breath = seg(t, AT.slow + 0.1, AT.shout - 0.1);
      const out =
        t > AT.shout ? 0.34 * Math.exp(-4 * (t - AT.shout)) * Math.cos(15 * (t - AT.shout)) : 0;
      const { yaw = 0, pitch = 0 } = opening(t);
      const thud = [0, 1, 2, 3, 4, 5, 6].reduce((s, i) => s + press(t, 1.45 + i * 0.13, 0.05), 0);
      pip.stand({
        at: home,
        squash: thud - 0.24 * breath * (t < AT.shout ? 1 : 0) + out,
        yaw,
        pitch,
        above: 0,
      });
      pip.light(t < AT.slow ? '#aab4ee' : '#ffffff');
      rings.forEach((r, i) => {
        const age = t - AT.shout - i * 0.09;
        r.visible = age > 0 && age < 0.8;
        r.position.set(0, 130, 30);
        r.scale.setScalar(60 + fastOut(clamp(age / 0.8)) * 1500);
        (r.material as MeshBasicMaterial).opacity = 1 - clamp(age / 0.8);
      });
    },
  };
}

export function day(film: Film, drawing: Drawing): Shot {
  const { scene, sun } = film.stage();
  scene.add(hill(1000, '#ffae3d'));
  const sky = clouds([
    [-1300, 300, -1500, 1000],
    [700, 900, -2100, 1300],
    [2100, 200, -1700, 1200],
    [3300, 1200, -1900, 1300],
    [-700, -420, 200, 800],
    [900, -320, -500, 900],
    [1500, -240, 480, 620],
    [2300, 60, -700, 900],
    [2700, 160, 520, 560],
    [3300, 420, -500, 900],
    [600, 1500, -1500, 900],
    [1900, 1500, -1300, 1000],
  ]);
  scene.add(sky.all);
  // Right above the springboard, thick enough to hide the cut to the next world.
  const veil = clouds([
    [2000, 2350, 260, 1500],
    [2700, 2550, 420, 1600],
    [2300, 2900, 200, 1900],
    [2600, 3500, 300, 2200],
  ]);
  scene.add(veil.all);
  const toys = floaters([
    ['hash', -560, 420, -420, 190],
    ['braces', 620, 560, -520, 210],
    ['tree', 1180, 120, 420, 170],
    ['flame', 1540, 860, -620, 220],
    ['stack', 2180, 520, 380, 190],
    ['star', 2560, 1080, -520, 210],
    ['bug', 420, -10, 520, 170],
    ['coin', -420, 90, 380, 150],
  ]);
  scene.add(toys.all);
  const steps = HOPS.map((h, i) => {
    const last = i === HOPS.length - 1;
    const s = stone(last ? 175 : 132, last ? C.pink : C.pip, last ? '#d94f8a' : C.deep);
    const star = cutout(STAR, 118, 5, C.white);
    const check = cutout(CHECK, 126, 5, C.white);
    for (const m of [star, check]) {
      m.rotation.x = -Math.PI / 2;
      m.position.y = 6;
      s.top.add(m);
    }
    scene.add(s.all);
    const money = new Mesh(coin(44), plastic(C.gold, { rough: 0.24, metal: 0.4 }));
    money.castShadow = true;
    scene.add(money);
    return { ...s, star, check, money, h, last };
  });
  const pip = new Pip(drawing);
  scene.add(pip.all);
  const paper = confetti(7, 120, { up: 1700, out: 1300 });
  paper.mesh.position.set(0, 140, 40);
  scene.add(paper.mesh);

  return {
    scene,
    sun,
    sky: () => ({
      top: '#54b3ff',
      low: '#ffe7cf',
      glow: '#fff6df',
      glowAt: [0.5, 0.3],
      rays: 0.35,
    }),
    look: opening,
    move: (t) => {
      sky.move(t);
      veil.move(t, 0);
      toys.move(t);
      paper.move(t - AT.shout);
      steps.forEach((s, i) => {
        const up = spring(t, 4.15 + i * 0.09, 0.9);
        const y = s.h.to.y - (1 - up) * 1500;
        const hit = s.h.land;
        s.all.position.set(s.h.to.x, y + Math.sin(t * 1.6 + i) * 5 * (t < hit ? 1 : 0), s.h.to.z);
        s.top.position.y = press(t, hit, s.last ? 44 : 30);
        const won = t >= hit && !s.last;
        s.paint(
          won ? C.gold : s.last ? C.pink : C.pip,
          won ? '#e08a00' : s.last ? '#d94f8a' : C.deep,
        );
        s.star.visible = !won;
        s.check.visible = won;
        s.check.scale.setScalar(0.4 + 0.6 * spring(t, hit, 1.2));
        // The ring of the button swells for a moment.
        s.all.scale.setScalar(1 + knock(t, hit, 1.2) * 0.07);
        const age = t - hit;
        s.money.visible = won && age < 0.75;
        s.money.position.set(
          s.h.to.x,
          s.h.to.y + 380 + fastOut(clamp(age / 0.6)) * 190,
          s.h.to.z + 10,
        );
        s.money.rotation.y = age * 11;
        s.money.scale.setScalar(spring(t, hit, 1.6) * (1 - seg(age, 0.5, 0.75, fastIn)));
      });
      const p = path(t);
      const last = AT.hops.at(-1) as number;
      const cam = opening(t);
      const fly = t > last + 0.16;
      if (fly) {
        p.at.y += away(t);
        p.squash = 0.5 * clamp((t - last - 0.16) * 9);
      } else if (t > last) p.squash = -0.5 * seg(t, last, last + 0.15, fastOut);
      else if (t < last) {
        // Rides on the button while it gives way.
        const on = steps.findLast((s) => t >= s.h.land);
        if (on && p.above === 0) p.at.y += on.top.position.y;
      }
      const shout =
        t < 5 ? 0.34 * Math.exp(-4 * Math.max(0, t - AT.shout)) * Math.cos(15 * (t - AT.shout)) : 0;
      pip.stand({
        ...p,
        squash: p.squash + shout,
        yaw: cam.yaw,
        pitch: (cam.pitch ?? 0) * 0.8,
        above: fly ? undefined : p.above,
      });
    },
  };
}

/* ------------------------------------------------------------------- the stack */

const TALL = 118;
const WIDE = 330;
const KIND: [color: string, glyph: string][] = [
  [C.pip, '{'],
  [C.pink, '['],
  [C.mint, '('],
  [C.violet, '{'],
];
/** How many blocks are under Pip, counting the ones on their way in or out. */
const floorAt = (t: number) =>
  AT.push.filter((p: number) => t >= p).length - AT.pop.filter((p: number) => t >= p).length;

export function stack(film: Film, drawing: Drawing): Shot {
  const { scene, sun } = film.stage();
  const sky = clouds(
    [
      [-1300, 260, -1300, 1000],
      [1350, 620, -1500, 1200],
      [-1000, 1050, -1700, 1000],
      [1000, -520, -500, 900],
      [-950, -620, 0, 760],
      [1250, -460, 100, 640],
      [100, -900, 0, 1100],
      [-1500, 1500, -1500, 1000],
      [1300, 1400, -1700, 1000],
    ],
    '#fff3ec',
  );
  const veil = clouds(
    [
      [-300, -2100, 260, 1700],
      [420, -1800, 420, 1700],
      [0, -1350, 200, 1500],
      [-200, 2500, 260, 1700],
      [420, 2850, 420, 1800],
      [0, 3300, 200, 2000],
    ],
    '#fff3ec',
  );
  scene.add(sky.all, veil.all);
  const toys = floaters([
    ['braces', -620, 480, -420, 230],
    ['window', 640, 760, -480, 230],
    ['star', 560, 60, 380, 160],
    ['shield', -600, 930, -300, 210],
    ['hash', -520, -60, 420, 150],
  ]);
  scene.add(toys.all);
  const base = stone(270, '#f1ecff', '#ff8fbd');
  scene.add(base.all);
  const blocks = KIND.map(([color, glyph]) => {
    const b = block(WIDE, TALL - 4, 230, color, glyph);
    scene.add(b);
    return b;
  });
  const pip = new Pip(drawing);
  scene.add(pip.all);
  const puff = AT.pop.map((_: number, i: number) => {
    const c = confetti(40 + i, 22, { up: 700, out: 900, size: 22 });
    scene.add(c.mesh);
    return c;
  });

  const roll = dice(9);
  const outSpin = KIND.map(() => v(roll() - 0.5, roll() - 0.5, roll() - 0.5).multiplyScalar(18));
  const jump = (t: number) => {
    // In from below, a somersault at the top, and down on the white button.
    if (t < AT.stack) {
      const k = seg(t, AT.stack - 0.62, AT.stack, linear);
      return {
        y:
          mix(-1500, 0, seg(k, 0, 0.55, fastOut)) +
          (k > 0.55 ? 0 : 0) +
          Math.sin(clamp((k - 0.15) / 0.85) * Math.PI) * 420,
        s: 0.2 * (1 - k),
        spin: -Math.PI * 2 * seg(k, 0.3, 0.92),
        up: 400,
      };
    }
    let y = floorAt(t) * TALL;
    let s = -0.4 * Math.exp(-7 * (t - AT.stack)) * Math.cos(19 * (t - AT.stack));
    let spin = 0;
    for (const p of AT.push as number[]) {
      // Up, a block shoots in underneath, and down onto it.
      const k = seg(t, p - 0.2, p + 0.14, linear);
      if (k > 0 && k < 1) {
        const under = (AT.push.indexOf(p) + (t >= p ? 1 : 1)) * TALL;
        y = mix(under - TALL, under, k) + Math.sin(k * Math.PI) * 130;
        s = Math.abs(1 - 2 * k) * 0.2;
      }
      if (t >= p + 0.14) s = -0.34 * Math.exp(-8 * (t - p - 0.14)) * Math.cos(21 * (t - p - 0.14));
      if (t > p - 0.32 && t <= p - 0.2) s -= 0.22 * seg(t, p - 0.32, p - 0.2);
    }
    for (const p of AT.pop as number[]) {
      const age = t - p;
      if (age >= 0) {
        // The floor is gone, and for a blink nobody has told Pip.
        const down = Math.min(1, (age / 0.2) ** 2);
        y = (floorAt(t) + 1 - down) * TALL;
        s =
          age < 0.2
            ? 0.3 * (age / 0.2)
            : -0.3 * Math.exp(-9 * (age - 0.2)) * Math.cos(20 * (age - 0.2));
        spin = Math.sin(age * 24) * 0.12 * Math.exp(-6 * age);
      }
    }
    const x = t - AT.flip;
    if (x > 0) {
      y = x * x * 5200 + x * 1900;
      s = 0.45 * clamp(x * 9);
      spin = -x * 9;
    } else if (t > AT.flip - 0.14) s = -0.45 * seg(t, AT.flip - 0.14, AT.flip);
    return { y, s, spin, up: 0 };
  };
  const high = (t: number) => {
    let sum = 0;
    for (let i = -4; i <= 4; i++) sum += clamp(floorAt(t + i * 0.07)) * floorAt(t + i * 0.07);
    return (sum / 9) * TALL;
  };
  const look = (t: number): Look => {
    const inn = 1 - seg(t, AT.stack - 0.62, AT.stack + 0.1, fastOut);
    const x = Math.max(0, t - AT.flip);
    const hits = [...AT.push.map((p: number) => p + 0.14), ...AT.pop] as number[];
    const shake = hits.reduce((s, h) => s + knock(t, h, 1.6) * 9, 0);
    return {
      at: v(0, 150 + high(t) * 0.72 - inn * 2300 + (x * x * 5200 + x * 1900) * 0.93 + shake, 0),
      zoom: mix(0.74, 0.98, seg(t, 9.6, 11.3)) - 0.2 * seg(t, 11.7, 12.6),
      yaw: mix(0.5, -0.38, seg(t, AT.stack - 0.3, AT.flip, smooth)),
      pitch: mix(0.2, 0.06, seg(t, 9.6, 11.2)),
      roll: Math.sin(t * 1.4) * 0.02,
    };
  };
  return {
    scene,
    sun,
    look,
    sky: () => ({ top: '#ff9ec4', low: '#ffe6c9', glow: '#fff4e0', rays: 0.35 }),
    move: (t) => {
      sky.move(t);
      veil.move(t, 0);
      toys.move(t);
      base.top.position.y = press(t, AT.stack, 34);
      const cam = look(t);
      blocks.forEach((b, i) => {
        const from = i % 2 ? 1 : -1;
        const on = AT.push[i] as number;
        const off = AT.pop[KIND.length - 1 - i] as number;
        const k = seg(t, on - 0.2, on + 0.02, fastOut);
        b.visible = t > on - 0.22;
        const y = i * TALL + TALL / 2 + 2 + base.top.position.y * 0.5;
        b.position.set(from * (1 - k) * 1700, y, 0);
        b.rotation.set(0, 0, from * -knock(t, on, 1.1) * 0.07);
        // The tower gives a little each time something lands on it.
        const above = AT.push.filter((p: number, n: number) => n >= i && t >= p + 0.14).at(-1);
        const squeeze = above ? knock(t, above + 0.14, 1.3) * 0.1 : 0;
        b.scale.set(1 + squeeze * 0.6, 1 - squeeze, 1 + squeeze * 0.6);
        const age = t - off;
        if (age > 0) {
          const s = outSpin[i] as Vector3;
          b.position.x = -from * (1 - Math.exp(-3 * age)) * 2100;
          b.position.y = y + age * 700 - age * age * 1500;
          b.position.z = age * 500;
          b.rotation.set(s.x * age, s.y * age, s.z * age);
        }
      });
      puff.forEach((c, i) => {
        c.mesh.position.set(0, (KIND.length - 1 - i) * TALL + 60, 100);
        c.move(t - (AT.pop[i] as number), 1700, 1.2);
      });
      const p = jump(t);
      pip.stand({
        at: v(0, p.y + (p.up ? 0 : base.top.position.y * 0.5), 0),
        squash: soft((x) => jump(x).s, t),
        spin: p.spin,
        yaw: cam.yaw,
        pitch: (cam.pitch ?? 0) * 0.8,
        above: p.up || t > AT.flip ? undefined : 0,
      });
    },
  };
}
