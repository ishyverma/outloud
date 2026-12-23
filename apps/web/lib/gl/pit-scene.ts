import { Mesh, PlaneGeometry, ShadowMaterial } from 'three';
import { advance, type Body, type Pointer, quat, type World } from './pit';
import type { Act, Stage } from './stage';
import { solid } from './toys';

export interface Thrown {
  svg: SVGSVGElement;
  /** Middle, as a share of the box, and size in pixels. */
  x: number;
  y: number;
  size: number;
  /** Degrees. */
  tilt: number;
}

/**
 * Toys that fall in and can be pushed, grabbed and thrown.
 * `floor` and `solids` are measured from the page, so a toy can land on a window
 * and roll off Pip.
 */
export const pit =
  (toys: Thrown[], measure?: () => Pick<World, 'floor' | 'solids' | 'ledge'>) =>
  (stage: Stage): Act => {
    const { scene, size, host, sun } = stage;
    const world: World = { w: size.w, h: size.h, solids: [], ...measure?.() };
    const bodies = toys.map((t, i): Body => {
      const r = t.size * 0.47;
      const z = (-t.tilt * Math.PI) / 180;
      return {
        x: t.x * size.w + (Math.random() - 0.5) * 30,
        y: -r - 60 - i * 24,
        r,
        vx: (Math.random() - 0.5) * 160,
        vy: 0,
        home: { x: t.x * size.w, y: t.y * size.h },
        q: quat(Math.random() * 3, Math.random() * 6, z),
        w: [Math.random() * 6 - 3, Math.random() * 14 - 7, Math.random() * 6 - 3],
        // Turned a little, so you can see it is solid.
        rest: quat(0.16, i % 2 ? 0.42 : -0.42, z),
        wait: i * 0.085,
      };
    });
    const models = toys.map((t) => {
      const m = solid(t.svg, t.size);
      m.visible = false;
      scene.add(m);
      return m;
    });
    // A soft shadow on the page behind them.
    const wall = new Mesh(
      new PlaneGeometry(6000, 6000),
      new ShadowMaterial({ color: '#060b3a', opacity: 0.22 }),
    );
    wall.position.z = -46;
    wall.receiveShadow = true;
    scene.add(wall);
    const lamp = () => {
      const far = Math.max(size.w, size.h) * 0.62;
      const c = sun.shadow.camera;
      Object.assign(c, { left: -far, right: far, top: far, bottom: -far, near: 1, far: 3000 });
      c.updateProjectionMatrix();
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.radius = 9;
      sun.shadow.blurSamples = 14;
      sun.shadow.bias = -0.0006;
    };
    sun.castShadow = true;
    lamp();

    let pointer: Pointer | undefined;
    let seen = 0;
    /** Seconds since anyone touched the pile. */
    let quiet = 0;
    const at = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      return { x: e.clientX - r.x, y: e.clientY - r.y };
    };
    const over = (x: number, y: number) =>
      bodies.findLast((b) => b.wait <= 0 && Math.hypot(b.x - x, b.y - y) < b.r * 1.08);
    const move = (e: PointerEvent) => {
      // A finger scrolls the page unless it is holding a toy.
      if (e.pointerType === 'touch' && !pointer?.down) return;
      const { x, y } = at(e);
      const near = x > -40 && y > -40 && x < size.w + 40 && y < size.h + 40;
      if (!near && !pointer?.down) {
        pointer = undefined;
        return;
      }
      const dt = Math.max(0.004, (e.timeStamp - seen) / 1000);
      const past = pointer;
      seen = e.timeStamp;
      pointer = {
        x,
        y,
        vx: past ? Math.max(-3000, Math.min(3000, (x - past.x) / dt)) : 0,
        vy: past ? Math.max(-3000, Math.min(3000, (y - past.y) / dt)) : 0,
        down: past?.down ?? false,
      };
      quiet = 0;
      host.style.cursor = pointer.down ? 'grabbing' : over(x, y) ? 'grab' : '';
      stage.wake();
    };
    const down = (e: PointerEvent) => {
      const { x, y } = at(e);
      const toy = over(x, y);
      if (!toy) return;
      toy.held = true;
      quiet = 0;
      pointer = { x, y, vx: 0, vy: 0, down: true };
      host.setPointerCapture(e.pointerId);
      host.style.cursor = 'grabbing';
      e.preventDefault();
      stage.wake();
    };
    const up = () => {
      for (const b of bodies) b.held = false;
      if (pointer) pointer.down = false;
      host.style.cursor = '';
    };
    // Only a finger that lands on a toy may stop the page from scrolling.
    const touch = (e: TouchEvent) => {
      const f = e.touches[0];
      const r = host.getBoundingClientRect();
      if (f && over(f.clientX - r.x, f.clientY - r.y)) e.preventDefault();
    };
    addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerdown', down);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
    host.addEventListener('touchstart', touch, { passive: false });

    return {
      tick(dt, t) {
        if (pointer) {
          pointer.vx *= 0.8;
          pointer.vy *= 0.8;
        }
        const moving = advance(bodies, world, pointer, dt, t);
        bodies.forEach((b, i) => {
          const m = models[i];
          if (!m) return;
          m.visible = b.wait <= 0;
          m.position.set(b.x - size.w / 2, size.h / 2 - b.y, 0);
          m.quaternion.set(...b.q);
        });
        quiet += dt;
        // Floating toys never stop bobbing. A pile does, and an unlucky one that
        // keeps shuffling is told to.
        return world.floor === undefined || (moving && quiet < 6);
      },
      resize() {
        const [w, h] = [world.w, world.h];
        Object.assign(world, { w: size.w, h: size.h }, measure?.());
        bodies.forEach((b, i) => {
          const t = toys[i];
          if (!t) return;
          b.x *= size.w / w;
          b.y *= size.h / h;
          b.home = { x: t.x * size.w, y: t.y * size.h };
        });
        lamp();
        quiet = 0;
      },
      end() {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        removeEventListener('pointercancel', up);
        host.removeEventListener('pointerdown', down);
        host.removeEventListener('touchstart', touch);
      },
    };
  };
