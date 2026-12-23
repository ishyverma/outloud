import {
  AdditiveBlending,
  BackSide,
  Color,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import type { Act, Stage } from './stage';

const vertex = /* glsl */ `
uniform float time;
uniform float wild;
uniform float seed;
varying float vUp;
varying vec3 vNormal2;
varying vec3 vView;

// Three slow waves, going up. Cheaper than real noise, and just as alive.
float waves(vec3 p) {
  return sin(p.y * 3.1 - time * 6.2 + p.x * 2.3 + seed)
    + 0.6 * sin(p.y * 5.3 - time * 9.1 - p.z * 3.7 + seed * 2.0)
    + 0.4 * sin(p.x * 6.1 + p.y * 2.2 - time * 7.4 + p.z * 4.9);
}
vec3 flame(vec3 p) {
  float up = clamp(p.y * 0.5 + 0.5, 0.0, 1.0);
  // A round belly that runs up into a tip.
  float wide = mix(1.0, 0.0, smoothstep(0.42, 1.0, up)) * mix(0.66, 0.92, smoothstep(0.0, 0.34, up));
  wide = max(wide, 0.02) * (1.0 + waves(p) * 0.055 * wild * smoothstep(0.08, 0.6, up));
  vec3 q = vec3(p.x * wide, (up * up * 0.62 + up * 0.76) * 2.1 - 1.0, p.z * wide);
  // The tip whips around. The bottom stays where it is.
  float whip = up * up * wild;
  q.x += (sin(time * 3.3 - up * 3.4 + seed) * 0.17 + sin(time * 7.1 - up * 5.0) * 0.05) * whip;
  q.z += sin(time * 2.7 - up * 3.0 + seed) * 0.1 * whip;
  return q;
}
void main() {
  vec3 p = normalize(position);
  vec3 q = flame(p);
  // Two neighbours give the new surface its direction.
  vec3 a = normalize(cross(p, vec3(0.31, 0.9, 0.2)));
  vec3 b = cross(p, a);
  vec3 n = normalize(cross(flame(normalize(p + a * 0.03)) - q, flame(normalize(p + b * 0.03)) - q));
  vUp = (q.y + 1.0) / 2.33;
  vec4 at = modelViewMatrix * vec4(q, 1.0);
  vNormal2 = normalize(normalMatrix * n);
  vView = normalize(-at.xyz);
  gl_Position = projectionMatrix * at;
}`;
const fragment = /* glsl */ `
uniform vec3 low;
uniform vec3 mid;
uniform vec3 edge;
varying float vUp;
varying vec3 vNormal2;
varying vec3 vView;
void main() {
  float face = abs(dot(normalize(vNormal2), normalize(vView)));
  vec3 c = mix(low, mid, smoothstep(0.05, 0.75, vUp));
  // Hotter in the middle, deeper at the rim, the way a drawn flame is.
  c = mix(edge, c, smoothstep(0.12, 0.62, face));
  c += vec3(1.0, 0.75, 0.35) * pow(face, 6.0) * 0.22 * (1.0 - vUp);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/** A cartoon flame that is really there. `days` decides how big it burns. */
export const flame =
  (days: number, big: boolean) =>
  (stage: Stage): Act => {
    const { scene, size } = stage;
    const all = new Group();
    scene.add(all);
    const make = (low: string, mid: string, edge: string, seed: number) =>
      new ShaderMaterial({
        uniforms: {
          time: { value: 0 },
          wild: { value: 1 },
          seed: { value: seed },
          low: { value: new Color(low) },
          mid: { value: new Color(mid) },
          edge: { value: new Color(edge) },
        },
        vertexShader: vertex,
        fragmentShader: fragment,
      });
    const round = new IcosahedronGeometry(1, 24);
    const outer = new Mesh(round, make('#ffb020', '#ff8a14', '#f0600a', 0));
    // Its dark blue outline, the same as every other toy has.
    const ink = make('#1c3390', '#1c3390', '#1c3390', 0);
    ink.side = BackSide;
    const line = new Mesh(round, ink);
    const inner = new Mesh(round, make('#fff3c4', '#ffdc6b', '#ffc233', 1.7));
    // The heart is drawn in front of the body it sits in.
    inner.position.set(-0.04, -0.36, 0.56);
    inner.scale.set(0.52, 0.5, 0.42);
    line.scale.setScalar(1.055);
    line.position.y = 0.015;
    // A smaller tongue beside it, so it reads as fire and not as a drop.
    const side = new Group();
    const tongue = new Mesh(round, make('#ffa51f', '#ff7d10', '#e85a08', 3.1));
    const rim = make('#1c3390', '#1c3390', '#1c3390', 3.1);
    rim.side = BackSide;
    const tongueLine = new Mesh(round, rim);
    tongueLine.scale.setScalar(1.09);
    tongueLine.position.y = 0.02;
    side.add(tongueLine, tongue);
    side.position.set(-0.58, -0.34, -0.12);
    side.rotation.z = 0.2;
    side.scale.set(0.56, 0.62, 0.56);
    all.add(side, line, outer, inner);

    const halo = new Mesh(
      new SphereGeometry(1, 32, 24),
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexShader:
          'varying vec3 n; void main(){ n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader:
          'varying vec3 n; void main(){ float a = pow(max(0.0, n.z), 3.2) * 0.3; gl_FragColor = vec4(vec3(1.0, 0.55, 0.12) * a, a * 0.6); }',
      }),
    );
    halo.position.z = -1.4;
    scene.add(halo);

    const SPARKS = big ? 34 : 16;
    const sparks = new InstancedMesh(
      new IcosahedronGeometry(1, 0),
      new MeshBasicMaterial({ color: '#ffb02e' }),
      SPARKS,
    );
    sparks.frustumCulled = false;
    scene.add(sparks);
    const embers = Array.from({ length: SPARKS }, (_, i) => ({
      life: -i / SPARKS,
      x: 0,
      drift: 0,
      size: 0,
      pace: 1,
    }));
    const m = new Matrix4();
    const q = new Quaternion();
    const at = new Vector3();
    const full = Math.min(0.94, 0.76 + Math.log2(days + 1) * 0.03);
    let grown = 0;
    let speed = 0;
    return {
      tick(dt, t) {
        speed += ((1 - grown) * 90 - speed * 9) * dt;
        grown += speed * dt;
        const k = (size.h / 2.75) * full * Math.max(0.01, grown);
        // Growing pulls it thin, landing squashes it.
        const pull = Math.max(-0.2, Math.min(0.3, speed * 0.05));
        all.scale.set(k * (1 - pull * 0.6), k * (1 + pull), k * (1 - pull * 0.6));
        all.position.y = -size.h / 2 + k * (1 + pull) * 1.08 + 6;
        all.position.x = k * 0.02;
        all.rotation.y = Math.sin(t * 0.8) * 0.3;
        for (const x of [outer, line, inner, tongue, tongueLine]) {
          const u = (x.material as ShaderMaterial).uniforms;
          (u.time as { value: number }).value = t * (big ? 1.25 : 1);
          (u.wild as { value: number }).value = (big ? 1.25 : 1) + Math.abs(pull) * 4;
        }
        halo.scale.setScalar(k * (1.75 + Math.sin(t * 6) * 0.04));
        halo.position.y = all.position.y - k * 0.1;
        embers.forEach((e, i) => {
          e.life += dt * e.pace * 0.75;
          if (e.life > 1 || e.life < 0) {
            if (e.life > 1) e.life = 0;
            e.x = (Math.random() - 0.5) * 1.1;
            e.drift = (Math.random() - 0.5) * (big ? 1.6 : 0.9);
            e.size = 0.025 + Math.random() * 0.04;
            e.pace = 0.7 + Math.random() * 0.8;
          }
          const l = Math.max(0, e.life);
          at.set(
            (e.x * (1 - l * 0.4) + e.drift * l * l + Math.sin(l * 9 + i) * 0.05) * k,
            all.position.y + (-0.5 + l * 2.5) * k,
            60,
          );
          q.setFromAxisAngle(new Vector3(0.6, 0.8, 0), t * 4 + i);
          const s = e.life < 0 ? 0 : e.size * k * Math.sin(Math.min(1, l * 1.05) * Math.PI);
          m.compose(at, q, new Vector3(s, s, s));
          sparks.setMatrixAt(i, m);
        });
        sparks.instanceMatrix.needsUpdate = true;
        return true;
      },
    };
  };
