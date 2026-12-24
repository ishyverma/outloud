import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  type MeshStandardMaterial,
  PlaneGeometry,
  type Scene,
  SRGBColorSpace,
  type Texture,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { Logo } from '../../components/logo';
import type { PieceName } from '../../components/pieces';
import { flame } from '../../lib/flame';
import { type ChestState, chest } from '../../lib/gl/chest-scene';
import type { Stage } from '../../lib/gl/stage';
import { plastic } from '../../lib/gl/toys';
import { type Drawing, follow, hopper, Pip, press, soft, v } from './actor';
import { floaters, hill } from './acts-one';
import {
  clamp,
  dice,
  type Film,
  fastIn,
  fastOut,
  H,
  knock,
  type Look,
  linear,
  mix,
  type Shot,
  seg,
  smooth,
  spring,
  W,
} from './engine';
import LETTERS from './letters.json';
import { block, C, CHECK, clouds, confetti, cutout, STAR, stone, toy, writing } from './props';
import { AT } from './timeline.mjs';

const TALL = H > W;
const CROSS =
  'M6.600 4.200L12 9.600l5.400-5.400 2.400 2.400L14.400 12l5.400 5.400-2.400 2.400L12 14.400l-5.400 5.400-2.400-2.400L9.600 12 4.200 6.600z';

/** Solid letters in our own typeface, standing on y = 0 and centred on x. */
export function letters(text: keyof typeof LETTERS, size: number, deep: number, color: string) {
  const { paths } = new SVGLoader().parse(
    `<svg xmlns="http://www.w3.org/2000/svg"><path d="${LETTERS[text]}"/></svg>`,
  );
  const k = size / LETTERS.units;
  // In a font y points up, which is what we want here as well.
  const g = new ExtrudeGeometry(
    paths.flatMap((p) => p.toShapes()),
    {
      depth: deep / k,
      curveSegments: 10,
      bevelSize: LETTERS.units * 0.008,
      bevelThickness: LETTERS.units * 0.02,
      bevelSegments: 3,
    },
  );
  g.scale(k, k, k);
  g.computeBoundingBox();
  const box = g.boundingBox;
  const [from, to] = [box?.min.x ?? 0, box?.max.x ?? 0];
  g.translate(-(from + to) / 2, 0, -deep / 2);
  const m = new Mesh(g, plastic(color));
  m.castShadow = true;
  return { m, wide: to - from };
}

/* --------------------------------------------------------------- binary search */

const NUMBERS = [3, 7, 9, 12, 16, 20, 24, 31, 33, 37, 38, 41, 46, 52, 60];
const GAP = 236;
const TRY = [7, 11, 9, 10];
const when = [...AT.halve, AT.found] as number[];
const spotOf = (i: number) => v((i - 7) * GAP, 0, 0);

export function search(film: Film, drawing: Drawing): Shot {
  const { scene, sun } = film.stage();
  const sky = clouds(
    [
      [-2300, 420, -1500, 1300],
      [-600, 900, -2000, 1300],
      [1300, 620, -1600, 1300],
      [2700, 300, -1300, 1000],
      [-1500, -760, 260, 900],
      [200, -900, -300, 1300],
      [1700, -780, 320, 900],
      [900, -740, 640, 620],
      [-500, -760, 660, 620],
    ],
    '#f2fff9',
  );
  const veil = clouds(
    [
      [-300, -1900, 260, 1700],
      [420, -1600, 420, 1700],
    ],
    '#f2fff9',
  );
  scene.add(sky.all, veil.all);
  const tiles = NUMBERS.map((n, i) => {
    const g = new Group();
    const b = block(196, 196, 196, C.pip, '?');
    const skin = (b.children[0] as Mesh).material as MeshStandardMaterial;
    const mark = b.children[1] as Mesh;
    const face = new Mesh(
      new PlaneGeometry(176, 88),
      new MeshBasicMaterial({
        map: writing(String(n), 512, 256),
        transparent: true,
        depthWrite: false,
      }),
    );
    face.position.z = 100;
    b.add(face);
    b.position.y = -98;
    g.add(b);
    scene.add(g);
    return { g, skin, mark, face, i };
  });
  const star = cutout(STAR, 330, 44, C.gold);
  scene.add(star);
  const paper = confetti(21, 110, { up: 1500, out: 1000 });
  scene.add(paper.mesh);
  const pip = new Pip(drawing);
  scene.add(pip.all);

  const hop = hopper(
    v(0, -1500, 0),
    TRY.map((i, n) => ({
      land: when[n] as number,
      to: spotOf(i),
      air: n ? 0.42 : 0.62,
      high: n ? 270 : 620,
      turns: n === 0 ? 1 : n === 3 ? 1 : 0,
    })),
  );
  /** Which tiles are out, and when they left. */
  const gone = (i: number): number => {
    const [a, b, c] = when as [number, number, number, number];
    if (i < 7) return a + 0.12 + (6 - i) * 0.045;
    if (i === 7) return b - 0.2;
    if (i > 11) return b + 0.12 + (i - 12) * 0.06;
    if (i === 11) return c - 0.2;
    if (i === 8) return c + 0.12;
    if (i === 9) return (when[3] as number) - 0.2;
    return 99;
  };
  const look = (t: number): Look => {
    const [a, b, c, d] = when as [number, number, number, number];
    const inn = 1 - seg(t, a - 0.62, a + 0.05, fastOut);
    const f = follow((x) => hop(Math.max(a, x)).ground, t, 0.3);
    let zoom = mix(TALL ? 1.3 : 1.75, TALL ? 1.05 : 1.22, seg(t, b - 0.35, b + 0.3));
    zoom = mix(zoom, TALL ? 0.88 : 0.94, seg(t, c - 0.35, c + 0.3));
    zoom = mix(zoom, 0.74, seg(t, d - 0.35, d + 0.3));
    const shake = when.reduce((s, h) => s + knock(t, h, 1.6) * 10, 0);
    return {
      at: v(f.x, 110 - inn * 1700 + shake, 0),
      zoom,
      yaw: mix(0.34, -0.3, seg(t, a, d + 0.3, smooth)),
      pitch: 0.13,
      roll: mix(-0.03, 0.03, seg(t, a, d)),
    };
  };
  return {
    scene,
    sun,
    look,
    sky: () => ({ top: '#16b9a0', low: '#d6fbe4', glow: '#fbffe9', rays: 0.3 }),
    move: (t) => {
      sky.move(t);
      veil.move(t, 0);
      const cam = look(t);
      tiles.forEach(({ g, skin, mark, face, i }) => {
        const n = TRY.indexOf(i);
        const hit = n < 0 ? 99 : (when[n] as number);
        const up = spring(t, 12.85 + Math.abs(i - 7) * 0.02, 0.9);
        const age = t - gone(i);
        const p = spotOf(i);
        g.position.set(p.x, (1 - up) * -900 + press(t, hit, 30), 0);
        g.rotation.set(0, 0, 0);
        if (age > 0) {
          g.position.y += age * 260 - age * age * 2900;
          g.rotation.set(age * 2.4, age * (i % 2 ? 1.6 : -1.6), age * (i % 2 ? -2.2 : 2.2));
        }
        g.visible = age < 1.2;
        const open = t >= hit;
        mark.visible = !open;
        face.visible = open;
        face.scale.setScalar(1.35 * (open ? 0.5 + 0.5 * spring(t, hit, 1.3) : 1));
        skin.color.set(open ? (i === 10 ? C.gold : '#ff8a5c') : C.pip);
      });
      const p = hop(t);
      const found = when[3] as number;
      star.visible = t >= found;
      star.position.set(p.ground.x, 330 + 230 * spring(t, found, 0.8), -40);
      star.rotation.set(0, (t - found) * 5 * Math.exp(-(t - found) * 1.4) + (cam.yaw ?? 0), 0);
      star.scale.setScalar(Math.max(0.01, spring(t, found, 0.9)));
      paper.mesh.position.set(p.ground.x, 60, 0);
      paper.move(t - found);
      const on = tiles.find(
        (x) => t >= (when[TRY.indexOf(x.i)] ?? 99) && gone(x.i) > t && TRY.includes(x.i),
      );
      if (on && p.above === 0) p.at.y += press(t, when[TRY.indexOf(on.i)] as number, 30);
      pip.stand({
        ...p,
        yaw: cam.yaw,
        pitch: 0.1,
        size: 400,
        above: t < (when[0] as number) - 0.05 ? undefined : p.above,
      });
    },
  };
}

/* -------------------------------------------------------------------- the race */

const STEP = 440;
const LANE = 215;
const RIVAL = [16.95, 17.4, 17.85, 18.3, 19.05, 19.75];
const MINE = [17.05, 17.55, 18, 18.4, 18.8, 19.25];

export function duel(film: Film, drawing: Drawing, other: Drawing): Shot {
  const { scene, sun } = film.stage();
  const sky = clouds(
    [
      [-1700, 500, -900, 1300],
      [1700, 620, -700, 1300],
      [-1500, 200, 1100, 1000],
      [1600, 120, 1500, 1000],
      [-1300, -420, 500, 1000],
      [1250, -460, 900, 1000],
      [-1350, -380, 2100, 900],
      [1300, -420, 2500, 900],
      [0, -700, 1400, 1500],
      [0, 900, -1500, 1600],
    ],
    '#ffe3f1',
  );
  scene.add(sky.all);
  const lanes = [
    { x: -LANE, times: MINE, color: C.pip, side: C.deep },
    { x: LANE, times: RIVAL, color: C.coral, side: '#c93f35' },
  ].map((l, side) => {
    const stones = l.times.slice(0, -1).map((time, i) => {
      const s = stone(138, l.color, l.side);
      s.all.position.set(l.x + (i % 2 ? 26 : -26), 0, (i + 1) * STEP);
      scene.add(s.all);
      // One wrong answer, and the race is open again.
      const miss = side === 1 && i === 3;
      const mark = cutout(miss ? CROSS : CHECK, 150, 26, miss ? '#ff3b4e' : C.mint);
      scene.add(mark);
      return { ...s, time, mark, miss };
    });
    const start = stone(150, '#fff1d6', '#ffb347');
    start.all.position.set(l.x, 0, 0);
    scene.add(start.all);
    return { ...l, stones, start };
  });
  const goal = stone(430, C.gold, '#e08a00');
  goal.all.position.set(0, 0, 6 * STEP + 130);
  scene.add(goal.all);
  const big = cutout(STAR, 520, 6, '#fff3c4');
  big.rotation.x = -Math.PI / 2;
  big.position.y = 7;
  goal.top.add(big);
  const route = (l: (typeof lanes)[number], side: number) =>
    hopper(
      v(l.x, 0, 0),
      l.times.map((land, i) => ({
        land,
        to:
          i === 5
            ? v(side ? 190 : -170, 0, 6 * STEP + 130)
            : v(l.x + (i % 2 ? 26 : -26), 0, (i + 1) * STEP),
        air: i === 5 ? 0.42 : 0.3,
        high: i === 5 ? 300 : 150,
        turns: i === 5 && !side ? 1 : 0,
      })),
    );
  const [mine, theirs] = lanes.map(route) as [ReturnType<typeof hopper>, ReturnType<typeof hopper>];
  const pip = new Pip(drawing);
  const rival = new Pip(other);
  scene.add(pip.all, rival.all);
  const guns = [-1, 1].map((s) => {
    const c = confetti(60 + s, 130, { up: 2100, out: 900 });
    c.mesh.position.set(s * 420, 0, 6 * STEP);
    scene.add(c.mesh);
    return c;
  });
  const look = (t: number): Look => {
    const f = follow(
      (x) => mine(x).ground.clone().add(theirs(x).ground).multiplyScalar(0.5),
      t,
      0.4,
    );
    const end = seg(t, 19, 19.8);
    const shake = knock(t, MINE[5] as number, 1.4) * 14;
    const drop = Math.max(0, t - 20.1);
    return {
      at: v(
        mix(f.x * 0.4, 0, end),
        150 + shake - drop * drop * 6200,
        mix(f.z + 60, 6 * STEP + 130, end),
      ),
      zoom: mix(mix(0.92, 1.05, seg(t, 16.4, 18.5)), 0.95, end),
      yaw: mix(0.5, -0.36, seg(t, 16.2, 19.6, smooth)),
      pitch: mix(0.42, 0.2, end),
      roll: mix(0.06, 0, seg(t, 16.4, 18)),
    };
  };
  return {
    scene,
    sun,
    look,
    sky: () => ({
      top: '#6b4dff',
      low: '#ffb18f',
      glow: '#ffe2b8',
      glowAt: [0.5, 0.55],
      rays: 0.3,
    }),
    move: (t) => {
      sky.move(t);
      const cam = look(t);
      lanes.forEach((l) => {
        l.stones.forEach((s) => {
          s.top.position.y = press(t, s.time, 28);
          s.all.scale.setScalar(1 + knock(t, s.time, 1.2) * 0.07);
          const done = t >= s.time;
          s.paint(
            done ? (s.miss ? '#ff5c6c' : '#ffab1a') : l.color,
            done ? (s.miss ? '#b3202f' : '#d97b00') : l.side,
          );
          const age = t - s.time;
          s.mark.visible = done && age < 0.62;
          s.mark.position.copy(s.all.position).add(v(0, 440 + 60 * spring(t, s.time, 1.1), 0));
          s.mark.rotation.y = (cam.yaw ?? 0) + Math.exp(-6 * age) * 3;
          s.mark.scale.setScalar(
            Math.max(0.01, spring(t, s.time, 1.3) * (1 - seg(age, 0.44, 0.62, fastIn))),
          );
        });
      });
      goal.top.position.y = press(t, MINE[5] as number, 36) + press(t, RIVAL[5] as number, 22);
      const ride = (r: ReturnType<typeof mine>, i: number) => {
        const l = lanes[i];
        const on = l?.stones.findLast((s) => t >= s.time);
        const last = i ? RIVAL[5] : MINE[5];
        if (r.above === 0)
          r.at.y += t >= (last as number) ? goal.top.position.y : (on?.top.position.y ?? 0);
        return r;
      };
      const a = ride(mine(t), 0);
      const b = ride(theirs(t), 1);
      const cheer = t > 19.8 ? Math.abs(Math.sin((t - 19.8) * 9)) * 40 : 0;
      a.at.y += cheer;
      const sorry =
        Math.exp(-3 * Math.max(0, t - 18.3)) * (t > 18.3 && t < 18.8 ? Math.sin(t * 38) * 0.16 : 0);
      pip.stand({
        ...a,
        yaw: cam.yaw,
        pitch: (cam.pitch ?? 0) * 0.8,
        size: 400,
        above: a.above + cheer,
      });
      rival.stand({
        ...b,
        spin: b.spin + sorry,
        yaw: cam.yaw,
        pitch: (cam.pitch ?? 0) * 0.8,
        size: 400,
      });
      for (const c of guns) c.move(t - (MINE[5] as number));
    },
  };
}

/* ------------------------------------------------------------------- the phone */

const PW = 470;
const PH = (PW * 844) / 390;
const DROP = AT.land as number;

export function phone(film: Film, drawing: Drawing, page: Texture): Shot {
  const { scene, sun } = film.stage();
  const sky = clouds([
    [-1500, 300, -1300, 1200],
    [1500, 520, -1500, 1300],
    [-1100, 1250, -1500, 1000],
    [1100, -420, -700, 900],
    [-1100, -460, -300, 800],
    [1250, 1350, -1300, 900],
    [500, 3000, 200, 1900],
    [-500, 3300, 200, 2000],
  ]);
  scene.add(sky.all);
  const floor = stone(560, '#c9d8ff', '#7f9ff5');
  scene.add(floor.all);
  const body = new Group();
  const shell = new Mesh(
    new RoundedBoxGeometry(PW + 34, PH + 34, 58, 10, 62),
    plastic('#0d1338', { rough: 0.25 }),
  );
  shell.castShadow = true;
  const glass = new Mesh(new PlaneGeometry(PW, PH), new MeshBasicMaterial({ map: page }));
  glass.position.z = 30;
  // The corners of the screen follow the corners of the phone.
  const c = document.createElement('canvas');
  c.width = PW;
  c.height = PH;
  const x = c.getContext('2d') as CanvasRenderingContext2D;
  x.fillStyle = '#fff';
  x.beginPath();
  x.roundRect(0, 0, PW, PH, 52);
  x.fill();
  glass.material.alphaMap = new CanvasTexture(c);
  glass.material.transparent = true;
  body.add(shell, glass);
  scene.add(body);
  const props = floaters([
    ['braces', -640, 760, -260, 230],
    ['hash', 660, 900, -320, 220],
    ['coin', -560, 330, 330, 160],
    ['window', 640, 420, 260, 190],
    ['tree', -760, 1100, -520, 210],
    ['star', 560, 1240, -420, 200],
  ]);
  scene.add(props.all);
  const paper = confetti(33, 170, { up: 1500, out: 1250 });
  paper.mesh.position.set(0, 560, 60);
  scene.add(paper.mesh);
  const check = cutout(CHECK, 420, 60, C.mint);
  scene.add(check);
  const pip = new Pip(drawing);
  scene.add(pip.all);
  const top = PH + 46;
  const hop = hopper(v(0, top, 0), [
    { land: 22.05, to: v(TALL ? 330 : 430, 0, 120), air: 0.46, high: 160, turns: 1 },
    { land: AT.submit as number, to: v(TALL ? 330 : 430, 0, 120), air: 0.4, high: 190 },
    { land: 24.25, to: v(TALL ? 330 : 430, 0, 120), air: 0.34, high: 150, turns: 1 },
  ]);
  const fallen = (t: number) => {
    const k = seg(t, DROP - 0.7, DROP, linear);
    return (1 - k * k) * 2500;
  };
  const look = (t: number): Look => {
    const near = seg(t, 21.75, 22.5) * (1 - seg(t, 23.55, 24.05, fastOut));
    const inn = fallen(t);
    const shake = knock(t, DROP, 1.3) * 26 + knock(t, AT.accepted as number, 1.6) * 10;
    return {
      at: v(
        mix(30, -20, near),
        mix(mix(700, 610, seg(t, 21.6, 22.2)), 720, near) + inn * 0.86 + shake,
        0,
      ),
      zoom: mix(TALL ? 1.08 : mix(1.55, 1.3, seg(t, 21.6, 22.2)), TALL ? 0.6 : 0.52, near),
      yaw: mix(mix(-0.35, 0.2, seg(t, 21, 22.6)), -0.24, seg(t, 23.5, 25)),
      pitch: mix(0.12, 0.02, near),
      lens: mix(1, 0.6, near),
    };
  };
  return {
    scene,
    sun,
    look,
    sky: () => ({ top: '#2f62ff', low: '#bcd2ff', glow: '#eaf1ff', rays: 0.3 }),
    move: (t) => {
      sky.move(t);
      props.move(t);
      const cam = look(t);
      const y = fallen(t);
      const hit = t >= DROP;
      // Two turns on the way down, then it rocks until it stands.
      body.position.set(0, PH / 2 + 24 + y, 0);
      body.rotation.set(
        0,
        (1 - seg(t, DROP - 0.8, DROP + 0.35, fastOut)) * -Math.PI * 4,
        knock(t, DROP, 0.8, 5) * 0.09,
      );
      const thump = hit ? 0.1 * Math.exp(-7 * (t - DROP)) * Math.cos(20 * (t - DROP)) : 0;
      const yes = knock(t, AT.accepted as number, 1.1) * 0.05;
      body.scale.set(1 + thump * 0.6 + yes, 1 - thump + yes, 1);
      floor.top.position.y = press(t, DROP, 40);
      const p = hop(t);
      const won = t >= (AT.accepted as number);
      check.visible = won;
      const pop = spring(t, AT.accepted as number, 0.85);
      check.position.set(mix(0, TALL ? -250 : -400, clamp(pop)), 560 + 240 * pop, 60 + 170 * pop);
      check.rotation.set(0, (1 - clamp(pop)) * 6 + (cam.yaw ?? 0) + Math.sin(t * 2) * 0.15, -0.08);
      check.scale.setScalar(Math.max(0.01, pop));
      paper.move(t - (AT.accepted as number));
      if (t < 21.5) p.at.y += y + knock(t, DROP + 0.02, 1) * 120;
      pip.stand({
        ...p,
        squash: p.squash + (hit ? 0 : 0.18) - (t < 21.7 ? 0.35 * Math.max(0, thump * 9) * 0.5 : 0),
        yaw: cam.yaw,
        pitch: 0.08,
        size: 420,
        above: t < 21.6 ? undefined : p.above,
      });
    },
  };
}

/* ------------------------------------------------------------- thinking aloud */

const DOTS = 150;
export function talk(film: Film, drawing: Drawing): Shot {
  const { scene, sun } = film.stage();
  const sky = clouds([
    [-1500, 500, -1500, 1300],
    [1400, 700, -1600, 1300],
    [-1150, -560, -200, 1000],
    [1150, -580, -160, 1000],
    [0, -900, -300, 1700],
    [300, 1500, -1900, 1300],
  ]);
  scene.add(sky.all);
  const roll = dice(12);
  const waves = Array.from(
    { length: 9 },
    () => [2 + roll() * 7, roll() * 6.3, 0.35 + roll() * 0.65] as const,
  );
  /** The same string three ways: in knots, as a wave, and closed into a ring. */
  const knot = (k: number) => {
    const a = k * Math.PI * 2;
    const s = (o: number) =>
      waves.slice(o, o + 3).reduce((sum, [f, p, h]) => sum + Math.sin(a * f + p) * h, 0);
    return v(s(0) * 175, s(3) * 125, s(6) * 100);
  };
  const wave = (k: number) => v((k - 0.5) * (TALL ? 940 : 1150), Math.sin(k * Math.PI * 6) * 62);
  const circle = (k: number) => {
    const a = k * Math.PI * 2 - Math.PI / 2;
    return v(Math.cos(a) * 205, Math.sin(a) * 205);
  };
  const skin = plastic('#ffffff', { rough: 0.3 });
  const string = new Mesh(undefined, skin);
  string.castShadow = true;
  scene.add(string);
  const beads = ['loop', 'look back', 'a map!'].map((word, i) => {
    const w = [230, 370, 290][i] as number;
    const b = block(w, 124, 60, [C.pip, C.violet, C.pink][i] as string);
    const face = new Mesh(
      new PlaneGeometry(w * 0.96, w * 0.96 * 0.25),
      new MeshBasicMaterial({
        map: writing(word, 1024, 256, '#ffffff', [250, 176, 210][i]),
        transparent: true,
        depthWrite: false,
      }),
    );
    face.position.z = 33;
    b.add(face);
    scene.add(b);
    return b;
  });
  const arcs = [0, 1, 2].map(() => {
    const m = new Mesh(
      new TorusGeometry(1, 0.03, 10, 80),
      new MeshBasicMaterial({ color: '#ffffff', transparent: true }),
    );
    scene.add(m);
    return m;
  });
  const bright = confetti(80, 60, { up: 700, out: 800, size: 20 });
  scene.add(bright.mesh);
  const pip = new Pip(drawing);
  scene.add(pip.all);
  const middle = v(0, 560, 0);
  const ring = AT.ring as number;
  const line = (t: number) => {
    const calm = seg(t, AT.untangle as number, (AT.untangle as number) + 0.5);
    const round = seg(t, ring - 0.35, ring + 0.15);
    const points: Vector3[] = [];
    for (let i = 0; i < DOTS; i++) {
      const k = i / (DOTS - 1);
      const p = knot(k)
        .applyAxisAngle(new Vector3(0.2, 1, 0.1).normalize(), t * 0.9)
        .multiplyScalar(0.25 + 0.75 * spring(t, 25.35, 0.8));
      p.lerp(wave(k), seg(calm, k * 0.5, 0.5 + k * 0.5));
      p.y += Math.sin(k * 16 - t * 9) * 16 * calm * (1 - round);
      p.lerp(circle(k), round);
      points.push(p);
    }
    return points;
  };
  const look = (t: number): Look => ({
    at: v(0, 330 + 230 * seg(t, 28.35, 29.05), 0),
    zoom: mix(mix(0.8, 1.1, seg(t, 24.9, 25.8, fastOut)), 0.7, seg(t, 28.35, 29.2)),
    yaw: mix(-0.14, 0.12, seg(t, 25, 28.6)),
    pitch: 0.03,
    lens: 0.7,
  });
  return {
    scene,
    sun,
    look,
    sky: (t) => ({
      top: '#7a5cff',
      low: '#ffc9e3',
      glow: '#fff0f7',
      rays: 0.25 + 0.4 * seg(t, ring, ring + 0.4),
    }),
    move: (t) => {
      sky.move(t);
      const cam = look(t);
      const points = line(t);
      string.geometry.dispose();
      const thick = mix(15, 25, seg(t, ring - 0.3, ring + 0.2));
      string.geometry = new TubeGeometry(new CatmullRomCurve3(points), 260, thick, 12);
      string.position.copy(middle);
      const warm = seg(t, ring, AT.light as number);
      skin.color.set('#1c2a8f').lerp(new Color('#ffb01f'), warm);
      skin.emissive.set('#ff8a00');
      skin.emissiveIntensity = warm * 0.5;
      string.rotation.z = -seg(t, ring - 0.3, 29.4, smooth) * 2;
      string.scale.setScalar(1 + knock(t, ring + 0.1, 1.1) * 0.12);
      beads.forEach((b, i) => {
        const on = 27.4 + i * 0.16;
        const at = points[Math.round((0.17 + i * 0.33) * (DOTS - 1))] as Vector3;
        const off = seg(t, ring - 0.38, ring - 0.12, fastIn);
        b.position
          .copy(at)
          .add(middle)
          .add(v(0, 0, 40));
        b.rotation.set(0, cam.yaw ?? 0, Math.sin(t * 6 + i) * 0.05);
        b.scale.setScalar(Math.max(0.01, spring(t, on, 1) * (1 - off)));
        b.visible = t > on && off < 1;
      });
      arcs.forEach((m, i) => {
        // What Pip says travels up to the knot.
        const age = ((t - (AT.say as number)) * 1.5 + i / 3) % 1;
        const on = t > (AT.say as number) && t < (AT.untangle as number) + 0.3;
        m.visible = on;
        m.position.set(0, mix(180, 540, age), 60);
        m.rotation.x = 1.25;
        m.scale.setScalar(70 + age * 250);
        (m.material as MeshBasicMaterial).opacity = Math.sin(age * Math.PI) * 0.9;
      });
      bright.mesh.position.copy(middle);
      bright.move(t - ring - 0.05, 1500, 1.4);
      const say = t > (AT.say as number) && t < 27.4 ? Math.sin(t * 22) * 0.05 : 0;
      const yay = t > ring ? Math.abs(Math.sin((t - ring) * 8)) * 46 * (1 - seg(t, 28.9, 29.2)) : 0;
      pip.stand({
        at: v(0, -190 + yay, 60),
        squash: say + knock(t, ring, 1) * 0.12,
        yaw: cam.yaw,
        pitch: 0.03,
        size: 640,
      });
    },
  };
}

/* ------------------------------------------------------------------- the flame */

const COUNT = [30, 30.25, 30.5, 30.75, 31, 31.25, 31.5];
export class Fire {
  readonly map: CanvasTexture;
  private readonly page: CanvasRenderingContext2D;
  constructor() {
    const c = document.createElement('canvas');
    c.width = 900;
    c.height = 1300;
    this.page = c.getContext('2d') as CanvasRenderingContext2D;
    this.map = new CanvasTexture(c);
    this.map.colorSpace = SRGBColorSpace;
  }
  draw(t: number) {
    const x = this.page;
    const grown = COUNT.reduce((s, at) => s + spring(t, at, 1.1) / COUNT.length, 0);
    const kick = COUNT.reduce((s, at) => s + knock(t, at, 1.3) * 0.16, 0);
    const paths = flame({
      tall: 0.62 + grown * 0.5 + kick,
      wide: 0.62 + grown * 0.44 - kick * 0.5,
      melt: 0,
      wild: 0.6,
      time: t,
      lean: Math.sin(t * 2.2) * 0.06,
    });
    x.clearRect(0, 0, 900, 1300);
    x.save();
    x.translate(450, 1270);
    x.scale(3.1, 3.1);
    x.lineJoin = 'round';
    for (const [d, color] of [
      [paths.outer, '#ffe14d'],
      [paths.middle, '#ff6a1f'],
      [paths.heart, '#fffbe8'],
    ] as const) {
      x.fillStyle = color;
      x.fill(new Path2D(d));
    }
    x.restore();
    this.map.needsUpdate = true;
  }
}
export function streak(film: Film, drawing: Drawing, fire: Fire): Shot {
  const { scene, sun } = film.stage();
  scene.add(hill(1500, '#e8521f'));
  const sky = clouds(
    [
      [-1500, 420, -1500, 1300],
      [1500, 560, -1600, 1300],
      [-1500, -260, -500, 900],
      [1500, -260, -500, 900],
      [0, 1500, -2100, 1300],
      [300, 2900, 200, 1900],
      [-400, 3200, 200, 2000],
    ],
    '#ffc9a3',
  );
  scene.add(sky.all);
  const sheet = new Mesh(
    new PlaneGeometry(800, 1156),
    new MeshBasicMaterial({ map: fire.map, transparent: true, alphaTest: 0.01 }),
  );
  sheet.renderOrder = 4;
  scene.add(sheet);
  const digits = COUNT.map((_, i) => {
    const { m } = letters(String(i + 1) as '1', 360, 80, '#5b1560');
    m.renderOrder = 6;
    scene.add(m);
    return m;
  });
  const days = COUNT.map((_, i) => {
    const s = stone(66, '#ffd9a0', '#e89b3a');
    const c = cutout(CHECK, 78, 8, C.white);
    c.rotation.x = -Math.PI / 2;
    c.position.y = 6;
    s.top.add(c);
    const a = (i - 3) * 0.105;
    s.all.position.set(Math.sin(a) * 1500, Math.cos(a) * 1500 - 1500 - 20, 470);
    s.all.scale.setScalar(0.92);
    s.all.rotation.set(0.62, 0, -a);
    scene.add(s.all);
    return { ...s, c };
  });
  const sparks = confetti(90, 90, {
    up: 1700,
    out: 700,
    size: 20,
    colors: ['#fff3b0', '#ffd34d', '#ffffff'],
  });
  sparks.mesh.position.set(0, 300, 40);
  scene.add(sparks.mesh);
  const pip = new Pip(drawing);
  scene.add(pip.all);
  const side = TALL ? 330 : 440;
  const look = (t: number): Look => {
    const up = Math.max(0, t - 32.55);
    const hit = COUNT.reduce((s, c) => s + knock(t, c, 1.5) * 8, 0);
    return {
      at: v(TALL ? 60 : 90, mix(330, 440, seg(t, 29.8, 31.6)) + hit + up * up * 6800, 0),
      zoom: mix(0.86, 1.16, seg(t, 29.6, 31.6)) - 0.08 * seg(t, 31.6, 32.6),
      yaw: mix(-0.32, 0.26, seg(t, 29.4, 32.6)),
      pitch: 0.08,
      lens: 0.7,
    };
  };
  return {
    scene,
    sun,
    look,
    sky: () => ({ top: '#6a1b6e', low: '#ff7a3d', glow: '#ffc45c', rays: 0.4 }),
    move: (t) => {
      sky.move(t);
      const cam = look(t);
      sheet.position.set(-60, 600, -20);
      sheet.rotation.y = cam.yaw ?? 0;
      const n = COUNT.filter((c) => t >= c).length;
      digits.forEach((d, i) => {
        d.visible = i + 1 === n;
        const hit = COUNT[i] as number;
        d.position.set(-60, 90, 190);
        d.rotation.set((1 - clamp((t - hit) / 0.16)) * -1.5, cam.yaw ?? 0, 0);
        d.scale.setScalar(1 + knock(t, hit, 1.2) * 0.28);
      });
      days.forEach((d, i) => {
        const hit = COUNT[i] as number;
        const on = t >= hit;
        d.paint(on ? '#ff9a0a' : '#ffd9a0', on ? '#c96400' : '#e89b3a');
        d.c.visible = on;
        d.top.position.y = press(t, hit, 24);
        d.all.scale.setScalar(0.92 * (1 + knock(t, hit, 1.2) * 0.2));
      });
      sparks.move(t - 31.5, 900, 1.6);
      const jump = t > 31.5 && t < 32.7 ? Math.abs(Math.sin((t - 31.5) * 7.4)) * 90 : 0;
      const hot = COUNT.reduce((s, c) => s + knock(t, c, 1.3) * 0.08, 0);
      pip.stand({
        at: v(side, jump - 62, 170),
        squash: hot,
        yaw: cam.yaw,
        pitch: 0.06,
        size: 400,
        above: jump,
      });
    },
  };
}

/* ------------------------------------------------------ the chest, and the name */

const OUT: PieceName[] = [
  'coin',
  'star',
  'hash',
  'flame',
  'tree',
  'braces',
  'shield',
  'stack',
  'bug',
  'window',
  'mic',
  'bubble',
];
export function treasure(film: Film, drawing: Drawing): Shot {
  const { scene, sun } = film.stage();
  const sky = clouds(
    [
      [-1600, 420, -1500, 1300],
      [1600, 620, -1600, 1300],
      [-1300, -480, -300, 900],
      [1300, -500, -300, 900],
      [0, 1500, -2100, 1300],
    ],
    '#d9d0ff',
  );
  scene.add(sky.all);
  const floor = stone(520, '#7d63ff', '#4a34c9');
  scene.add(floor.all);
  const state: { current: ChestState } = { current: { open: false, eager: true } };
  const box = new Group();
  // The chest from the site, in our light and on our clock.
  const act = chest(state)({
    scene: box as unknown as Scene,
    size: { w: 900, h: 470 },
    sun: new DirectionalLight(),
  } as unknown as Stage);
  box.traverse((o) => {
    // It brings its own ground to stand on. Here it has a stage.
    const m = o as Mesh;
    if (m.geometry instanceof PlaneGeometry && !(m.material instanceof MeshBasicMaterial))
      m.visible = false;
  });
  scene.add(box);
  let clock = 32.6;
  const run = (t: number) => {
    // The hinge and the coins are springs, so they are played up to this moment.
    while (clock < t) {
      state.current.open = clock >= (AT.open as number);
      act.tick(1 / 120, clock - 32.6);
      clock += 1 / 120;
    }
  };
  const roll = dice(31);
  const toys = OUT.map((name, i) => {
    const g = toy(name, 210);
    scene.add(g);
    return {
      g,
      a: (i / OUT.length) * Math.PI * 2,
      r: 470 + (i % 3) * 130,
      y: 430 + (i % 4) * 150,
      s: 0.8 + roll() * 0.45,
      late: i * 0.035,
    };
  });
  const paper = confetti(101, 160, { up: 2000, out: 1100 });
  paper.mesh.position.set(0, 260, 0);
  scene.add(paper.mesh);
  const pip = new Pip(drawing);
  scene.add(pip.all);
  const DOWN = AT.chest as number;
  const OPEN = AT.open as number;
  const lid = 318;
  const side = TALL ? 330 : 430;
  const sit = hopper(v(0, lid, 30), [
    { land: OPEN + 0.95, to: v(side, 0, 190), air: 0.9, high: 800, turns: 2 },
  ]);
  const core = v(0, 560, 60);
  const look = (t: number): Look => {
    const inn = 1 - seg(t, DOWN - 0.4, DOWN, linear) ** 2;
    const shake = knock(t, DOWN, 1.3) * 26 + knock(t, OPEN, 1.4) * 22;
    const pull = seg(t, 35.8, 36.8);
    return {
      at: v(
        0,
        mix(330, 470, seg(t, OPEN, OPEN + 0.6, fastOut)) + shake + inn * 1500 + pull * 90,
        0,
      ),
      zoom: mix(mix(0.82, 1.24, seg(t, OPEN - 0.02, OPEN + 0.5, fastOut)), 0.8, pull),
      yaw: mix(-0.42, 0.4, seg(t, 33, 36.4, smooth)),
      pitch: 0.14,
      lens: 0.8,
    };
  };
  return {
    scene,
    sun,
    look,
    sky: (t) => ({
      top: '#3a22c8',
      low: '#b7a2ff',
      glow: '#ffe9a8',
      rays: 0.25 + 0.75 * seg(t, OPEN, OPEN + 0.3),
    }),
    move: (t) => {
      sky.move(t);
      run(t);
      const cam = look(t);
      const fall = 1 - seg(t, DOWN - 0.4, DOWN, linear) ** 2;
      box.position.y = 100 + fall * 2100;
      const hit = t > DOWN ? 0.16 * Math.exp(-7 * (t - DOWN)) * Math.cos(20 * (t - DOWN)) : 0;
      const pull = seg(t, AT.gather as number, 36.85, fastIn);
      box.scale.set(
        (1 + hit * 0.6) * (1 - pull),
        (1 - hit) * (1 - pull),
        (1 + hit * 0.6) * (1 - pull),
      );
      floor.top.position.y = press(t, DOWN, 40) + press(t, OPEN, 24);
      floor.all.position.y = -pull * 1600;
      toys.forEach((x) => {
        const born = OPEN + 0.04 + x.late;
        const out = seg(t, born, born + 0.75, fastOut);
        const turn = x.a + (t - OPEN) * 0.75 + pull * 5;
        const r = x.r * out * (1 - pull);
        x.g.visible = t > born;
        x.g.position.set(
          Math.cos(turn) * r,
          mix(150, x.y, out) + Math.sin(out * Math.PI) * 330,
          Math.sin(turn) * r * 0.75 + 40,
        );
        x.g.position.y = mix(x.g.position.y, core.y, pull);
        x.g.rotation.set(Math.sin(t + x.a) * 0.3, t * 2.2 + x.a + (1 - out) * 9, 0.1);
        x.g.scale.setScalar(
          Math.max(0.01, (210 / 64) * x.s * Math.min(1, out * 1.6) * (1 - pull * 0.9)),
        );
      });
      paper.move(t - OPEN, 1500, 2.2);
      const p = sit(t);
      const shut = t < OPEN + 0.05;
      const eager = shut && t > DOWN + 0.35 ? Math.abs(Math.sin((t - DOWN) * 15)) * 12 : 0;
      if (shut) p.at.y += fall * 2100 + knock(t, DOWN + 0.03, 1) * 90 + eager;
      if (t > 35 && pull === 0) p.at.y += Math.abs(Math.sin((t - 35) * 8)) * 60;
      p.at.lerp(core, pull);
      pip.stand({
        ...p,
        spin: p.spin - pull * 9,
        yaw: cam.yaw,
        pitch: 0.1,
        size: 400 * (1 - pull * 0.92),
        above: shut || pull > 0 ? undefined : p.at.y,
      });
    },
  };
}

export function name(film: Film, drawing: Drawing, face: Texture): Shot {
  const { scene, sun } = film.stage();
  const sky = clouds(
    [
      [-1750, 420, -1700, 1300],
      [1700, 560, -1700, 1300],
      [-1600, -760, -600, 1200],
      [1600, -780, -600, 1200],
      [0, -1100, -500, 1700],
    ],
    '#ffffff',
  );
  scene.add(sky.all);
  const S = 330;
  const tile = new Group();
  const cube = new Mesh(new RoundedBoxGeometry(S, S, 90, 10, 44), plastic('#dfe9ff'));
  cube.castShadow = true;
  const art = new Mesh(
    new PlaneGeometry(S * 0.8, S * 0.8),
    new MeshBasicMaterial({ map: face, transparent: true, depthWrite: false }),
  );
  art.position.z = 47;
  tile.add(cube, art);
  scene.add(tile);
  const size = TALL ? 300 : 350;
  const each = [...'Outloud'].map((c) => {
    const { m, wide } = letters(c as 'O', size, 62, C.pip);
    scene.add(m);
    return { m, wide };
  });
  const gap = size * 0.035;
  const total = each.reduce((s, e) => s + e.wide + gap, -gap);
  const tag = new Mesh(
    new PlaneGeometry(1000, 100),
    new MeshBasicMaterial({
      map: writing('Learn algorithms like a game', 2000, 200, C.ink, 128),
      transparent: true,
      depthWrite: false,
    }),
  );
  scene.add(tag);
  const pill = new Group();
  const bar = new Mesh(new RoundedBoxGeometry(TALL ? 940 : 1000, 172, 120, 10, 58), plastic(C.pip));
  bar.castShadow = true;
  const url = new Mesh(
    new PlaneGeometry(920, 130),
    new MeshBasicMaterial({
      map: writing('playoutloud.vercel.app', 1840, 260, '#ffffff', 158),
      transparent: true,
      depthWrite: false,
    }),
  );
  url.position.z = 62;
  pill.add(bar, url);
  scene.add(pill);
  const paper = confetti(120, 90, { up: 900, out: 1100, size: 22 });
  scene.add(paper.mesh);
  const toys = floaters(
    TALL
      ? [
          ['coin', -390, 760, -160, 170],
          ['star', 400, 640, -200, 180],
          ['flame', -420, -640, -120, 170],
          ['hash', 430, -760, -160, 170],
        ]
      : [
          ['coin', -860, 330, -260, 180],
          ['star', 880, 380, -320, 190],
          ['flame', -840, -330, -160, 170],
          ['hash', 900, -300, -220, 170],
          ['tree', -560, 520, -520, 170],
          ['stack', 540, 560, -520, 180],
        ],
  );
  scene.add(toys.all);
  const pip = new Pip(drawing);
  scene.add(pip.all);
  const BORN = AT.logo as number;
  const apart = BORN + 0.42;
  const spot = TALL ? v(0, 430, 0) : v(-(total + S + 46) / 2 + S / 2, 110, 0);
  const row = TALL ? 0 : 20;
  const link = TALL ? -400 : -330;
  // Pip ends up on top of the icon.
  const seat = v(spot.x, spot.y + S / 2, 10);
  const drop = hopper(v(seat.x, 1300, 0), [{ land: 39.1, to: seat, air: 0.7, high: 60, turns: 1 }]);
  const look = (t: number): Look => ({
    at: v(0, (TALL ? 60 : 40) + knock(t, BORN + 0.06, 1.4) * 10, 0),
    zoom:
      mix(0.82, TALL ? 1.04 : 1.02, seg(t, BORN, BORN + 1.2, fastOut)) -
      0.03 * seg(t, 38.5, 41, linear),
    yaw: mix(0.34, -0.05, seg(t, BORN, BORN + 1.6, fastOut)) + Math.sin((t - 38) * 0.7) * 0.05,
    pitch: 0.05,
    lens: 0.5,
  });
  return {
    scene,
    sun,
    look,
    sky: () => ({ top: '#a9c9ff', low: '#ffffff', glow: '#ffffff', rays: 0.4 }),
    move: (t) => {
      sky.move(t);
      toys.move(t);
      const cam = look(t);
      toys.each.forEach((g, i) => {
        g.scale.setScalar(Math.max(0.01, (180 / 64) * spring(t, 38.3 + i * 0.07, 0.8)));
      });
      const born = spring(t, BORN - 0.12, 0.85, 5);
      const go = spring(t, apart, 0.72);
      const width = total + S + 46;
      // Side by side on a wide screen, one above the other on a phone.
      const home = spot;
      tile.position.set(home.x * go, mix(110, home.y, go) + press(t, 39.1, 22), 0);
      const hit = knock(t, BORN + 0.03, 1) * 0.2 + knock(t, 39.1, 1.2) * 0.08;
      tile.scale.set(born * (1 + hit), born * (1 - hit), born);
      tile.rotation.set(
        0,
        (1 - seg(t, BORN - 0.15, BORN + 0.5, fastOut)) * 7,
        knock(t, apart, 0.8) * -0.14,
      );
      let x = TALL ? -total / 2 : -width / 2 + S + 46;
      each.forEach(({ m, wide }, i) => {
        const on = apart + 0.05 + i * 0.055;
        const up = spring(t, on, 0.95);
        m.visible = t > on;
        m.position.set(
          x + wide / 2,
          row - 12 + (1 - up) * -150 + Math.sin(t * 2.2 - i * 0.55) * 5,
          0,
        );
        m.scale.set(0.6 + 0.4 * up, Math.max(0.05, up), 0.6 + 0.4 * up);
        m.rotation.set((1 - clamp(up)) * -1.1, 0, 0);
        x += wide + gap;
      });
      const said = spring(t, 37.95, 0.9);
      tag.position.set(0, (TALL ? -135 : -130) - (1 - said) * 60, 20);
      tag.scale.setScalar(TALL ? 0.96 : 1);
      (tag.material as MeshBasicMaterial).opacity = clamp(said * 1.4);
      const at = AT.link as number;
      const p2 = spring(t, at, 0.85);
      pill.position.set(0, link, 0);
      pill.scale.setScalar(Math.max(0.01, p2));
      pill.rotation.x = (1 - clamp(p2)) * 1.2;
      paper.mesh.position.set(0, 100, -60);
      paper.move(t - BORN, 1300, 2);
      const p = drop(t);
      if (p.above === 0 && t > 39) p.at.y += press(t, 39.1, 26);
      const happy = t > 39.6 ? Math.abs(Math.sin((t - 39.6) * 5.2)) * 26 : 0;
      p.at.y += happy;
      pip.all.visible = t > 38.2;
      pip.stand({
        ...p,
        squash: soft((n) => drop(n).squash, t),
        yaw: cam.yaw,
        pitch: 0.04,
        size: 330,
        above: undefined,
      });
    },
  };
}
/** The face on the app's icon, as a picture. */
export async function icon() {
  const svg = renderToStaticMarkup(createElement(Logo)).replace(
    '<svg ',
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="640" ',
  );
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = c.height = 640;
  c.getContext('2d')?.drawImage(img, 0, 0, 640, 640);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
