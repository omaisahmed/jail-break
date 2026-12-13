import * as THREE from "three";

// Shared, cached geometries and materials. Everything in the game is built from these,
// so repeated objects (props, obstacles, coins) never allocate new GPU resources.
const geos = new Map<string, THREE.BufferGeometry>();
const mats = new Map<string, THREE.Material>();

function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geos.get(key);
  if (!g) {
    g = make();
    geos.set(key, g);
  }
  return g as T;
}

export const sph = (r: number, w = 12, h = 9) => geo(`s${r}_${w}_${h}`, () => new THREE.SphereGeometry(r, w, h));
export const hemi = (r: number, frac = 0.55) =>
  geo(`h${r}_${frac}`, () => new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, Math.PI * frac));
export const box = (w: number, h: number, d: number) => geo(`b${w}_${h}_${d}`, () => new THREE.BoxGeometry(w, h, d));
export const cyl = (rt: number, rb: number, h: number, seg = 10) =>
  geo(`c${rt}_${rb}_${h}_${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg));
export const cone = (r: number, h: number, seg = 10) => geo(`n${r}_${h}_${seg}`, () => new THREE.ConeGeometry(r, h, seg));
export const torus = (r: number, t: number, seg = 14) => geo(`t${r}_${t}_${seg}`, () => new THREE.TorusGeometry(r, t, 6, seg));
export const plane = (w: number, h: number) => geo(`p${w}_${h}`, () => new THREE.PlaneGeometry(w, h));

export interface MatOpts {
  emissive?: string;
  opacity?: number;
  basic?: boolean;
}
export function mat(color: string | number, o: MatOpts = {}): THREE.Material {
  const key = `${color}|${o.emissive ?? ""}|${o.opacity ?? 1}|${o.basic ? "b" : "l"}`;
  let m = mats.get(key);
  if (!m) {
    if (o.basic) {
      m = new THREE.MeshBasicMaterial({ color, transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1, depthWrite: (o.opacity ?? 1) >= 1 });
    } else {
      m = new THREE.MeshLambertMaterial({
        color,
        emissive: o.emissive ?? "#000000",
        transparent: (o.opacity ?? 1) < 1,
        opacity: o.opacity ?? 1,
        depthWrite: (o.opacity ?? 1) >= 1,
      });
    }
    mats.set(key, m);
  }
  return m;
}

export function m(
  g: THREE.BufferGeometry,
  color: string | number,
  x = 0,
  y = 0,
  z = 0,
  parent?: THREE.Object3D,
  o?: MatOpts,
): THREE.Mesh {
  const mesh = new THREE.Mesh(g, mat(color, o));
  mesh.position.set(x, y, z);
  if (parent) parent.add(mesh);
  return mesh;
}

export function disposeShared() {
  geos.forEach((g) => g.dispose());
  mats.forEach((x) => x.dispose());
  geos.clear();
  mats.clear();
}

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
