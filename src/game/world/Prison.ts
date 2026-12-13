import * as THREE from "three";
import { BED, DIG_SPOT, SPOON, TABLE, TOILET, TUNNEL } from "@/data/config";
import { box, cyl, m, plane, sph, torus } from "@/game/core/Shared";

export interface Prison {
  group: THREE.Group;
  lump: THREE.Group; // blanket mound shown when the player hides in bed
  rug: THREE.Mesh;
  hole: THREE.Group;
  pile: THREE.Group;
  spoon: THREE.Group;
  spoonRing: THREE.Mesh;
  tunnel: THREE.Group;
  lamps: THREE.Mesh[];
  lights: THREE.PointLight[];
  disposables: THREE.Material[];
}

const WALL = "#9a9ca8";
const WALL_DARK = "#80828f";

export function buildPrison(night: boolean): Prison {
  const g = new THREE.Group();
  const disposables: THREE.Material[] = [];
  const backMat = (c: string) => {
    const mm = new THREE.MeshLambertMaterial({ color: c, side: THREE.BackSide });
    disposables.push(mm);
    return mm;
  };

  // ---- outside ground (grass) and floors
  const ground = new THREE.Mesh(plane(220, 220), new THREE.MeshLambertMaterial({ color: night ? "#2c4a3a" : "#5f9a4f" }));
  disposables.push(ground.material as THREE.Material);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.12;
  g.add(ground);
  m(box(8, 0.12, 6), "#8d8f99", 0, -0.06, 0, g); // cell floor
  for (let i = -3; i <= 3; i++) m(box(0.04, 0.005, 6), "#7a7c86", i, 0.002, 0, g);
  for (let i = -2; i <= 2; i++) m(box(8, 0.005, 0.04), "#7a7c86", 0, 0.002, i, g);
  m(box(32, 0.12, 4), "#767882", 0, -0.06, 5, g); // corridor floor
  m(box(34, 0.04, 0.6), "#c9b85a", 0, 0.0, 3.6, g); // yellow safety line
  // side cells floor
  for (const sx of [-1, 1]) m(box(8, 0.12, 6), "#82848e", sx * 8, -0.06, 0, g);

  // ---- walls
  const H = 2.8;
  m(box(32.6, H, 0.3), WALL, 0, H / 2, -3.15, g); // back wall for all three cells
  for (const x of [-16, -12, -4, 4, 12, 16]) m(box(0.3, H, 6.3), WALL_DARK, x, H / 2, 0, g);
  m(box(34, 3.4, 0.3), "#8a8c98", 0, 1.7, 7.15, g); // outer wall behind corridor
  for (const sx of [-1, 1]) m(box(0.3, 3.4, 4.3), WALL_DARK, sx * 16.15, 1.7, 5, g);
  m(box(34, 0.25, 0.5), "#5e606c", 0, 3.5, 7.15, g);

  // ---- bars on z = 3 for the three cells
  for (let cx = -8; cx <= 8; cx += 8) {
    for (let i = -8; i <= 8; i++) {
      const x = cx + i * 0.5;
      const door = cx === 0 && Math.abs(x) < 0.6;
      m(cyl(door ? 0.05 : 0.035, door ? 0.05 : 0.035, H, 6), door ? "#4a4d5a" : "#5c606e", x, H / 2, 3, g);
    }
    m(box(8, 0.1, 0.12), "#4a4d5a", cx, H, 3, g);
    m(box(8, 0.1, 0.12), "#4a4d5a", cx, 0.05, 3, g);
    m(box(8, 0.08, 0.1), "#4a4d5a", cx, 1.3, 3, g);
  }
  m(box(0.3, 0.2, 0.14), "#2a2c35", 0.5, 1.2, 3.02, g); // door lock
  // neighbours: bunks with sleeping lumps
  for (const sx of [-8, 8]) {
    m(box(2.3, 0.4, 1.1), "#5a4a3c", sx - 1.2, 0.3, -1.9, g);
    m(box(2.2, 0.16, 1.0), "#d8d8e0", sx - 1.2, 0.58, -1.9, g);
    const lump = m(sph(0.45, 8, 6), sx > 0 ? "#6b7aa8" : "#a86b6b", sx - 0.8, 0.8, -1.9, g);
    lump.scale.set(2.2, 0.6, 0.9);
  }

  // ---- cell furniture
  m(box(BED.w, 0.35, BED.d), "#5a4a3c", BED.x, 0.3, BED.z, g);
  m(box(BED.w - 0.1, 0.14, BED.d - 0.1), "#e4e4ea", BED.x, 0.55, BED.z, g);
  m(box(0.6, 0.12, 0.8), "#ffffff", BED.x - 0.8, 0.68, BED.z, g); // pillow
  m(box(BED.w * 0.6, 0.08, BED.d - 0.05), "#4a6a9a", BED.x + 0.35, 0.65, BED.z, g); // blanket
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) m(box(0.08, 0.3, 0.08), "#3a2f26", BED.x + dx * (BED.w / 2 - 0.06), 0.15, BED.z + dz * (BED.d / 2 - 0.06), g);
  const lump = new THREE.Group();
  const mound = m(sph(0.5, 10, 8), "#4a6a9a", 0, 0, 0, lump);
  mound.scale.set(2.0, 0.55, 0.9);
  m(sph(0.2, 8, 6), "#1a1410", -0.85, 0.05, 0, lump).scale.set(1, 0.8, 1);
  lump.position.set(BED.x, 0.78, BED.z);
  lump.visible = false;
  g.add(lump);

  m(box(TOILET.w, 0.5, TOILET.d), "#d8dce6", TOILET.x, 0.25, TOILET.z, g);
  m(box(0.7, 0.8, 0.3), "#c8ccd8", TOILET.x, 0.5, TOILET.z - 0.55, g);
  m(box(TABLE.w, 0.08, TABLE.d), "#8a6a45", TABLE.x, 0.75, TABLE.z, g);
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) m(box(0.08, 0.75, 0.08), "#6a4f33", TABLE.x + dx * 0.6, 0.375, TABLE.z + dz * 0.35, g);

  // spoon
  const spoon = new THREE.Group();
  m(cyl(0.012, 0.012, 0.32, 6), "#d9dde6", 0, 0, 0, spoon).rotation.z = Math.PI / 2;
  m(sph(0.05, 8, 6), "#d9dde6", 0.18, 0, 0, spoon).scale.set(1.2, 0.5, 0.9);
  spoon.position.set(SPOON.x, 0.83, SPOON.z);
  spoon.rotation.y = 0.5;
  g.add(spoon);
  const spoonRing = m(torus(0.3, 0.02, 20), "#ffe04d", SPOON.x, 0.82, SPOON.z, g, { basic: true });
  spoonRing.rotation.x = Math.PI / 2;

  // poster over the back wall + rug over the dig spot
  m(box(1.2, 1.6, 0.03), "#e8dcc0", DIG_SPOT.x, 1.55, -2.97, g);
  m(box(1.0, 0.7, 0.04), "#4aa3df", DIG_SPOT.x, 1.9, -2.95, g);
  m(box(1.0, 0.5, 0.04), "#6dbb5a", DIG_SPOT.x, 1.35, -2.95, g);
  const rug = m(box(1.5, 0.03, 1.1), "#9a3b3b", DIG_SPOT.x, 0.02, DIG_SPOT.z, g);
  m(box(1.3, 0.035, 0.12), "#d8b45a", 0, 0.0, 0.3, rug);
  m(box(1.3, 0.035, 0.12), "#d8b45a", 0, 0.0, -0.3, rug);

  // hole + dirt pile (scaled by progress)
  const hole = new THREE.Group();
  hole.position.set(DIG_SPOT.x, 0.01, DIG_SPOT.z);
  m(cyl(0.55, 0.55, 0.03, 18), "#0a0806", 0, 0, 0, hole);
  m(torus(0.58, 0.07, 18), "#6b4a2e", 0, 0.02, 0, hole).rotation.x = Math.PI / 2;
  hole.visible = false;
  g.add(hole);
  const pile = new THREE.Group();
  pile.position.set(DIG_SPOT.x + 1.0, 0, DIG_SPOT.z + 0.35);
  for (let i = 0; i < 6; i++) {
    const s = m(sph(0.28 + (i % 3) * 0.06, 8, 6), i % 2 ? "#7a5636" : "#6b4a2e", Math.cos(i * 1.7) * 0.28, 0.1 + (i % 2) * 0.12, Math.sin(i * 1.7) * 0.28, pile);
    s.scale.y = 0.7;
  }
  pile.scale.setScalar(0.001);
  g.add(pile);

  // ---- lamps and lights
  const lamps: THREE.Mesh[] = [];
  const lights: THREE.PointLight[] = [];
  for (let x = -12; x <= 12; x += 6) {
    lamps.push(m(sph(0.18, 8, 6), "#fff2b0", x, 3.0, 6.9, g, { basic: true }));
  }
  const cellLamp = m(box(0.6, 0.08, 0.2), "#fff2b0", 0, 2.7, -2.95, g, { basic: true });
  lamps.push(cellLamp);
  if (night) {
    const a = new THREE.PointLight("#ffe2a8", 18, 14, 1.4);
    a.position.set(0, 2.5, -0.5);
    const b = new THREE.PointLight("#ffe2a8", 14, 16, 1.4);
    b.position.set(-7, 2.8, 5.5);
    const c = new THREE.PointLight("#ffe2a8", 14, 16, 1.4);
    c.position.set(7, 2.8, 5.5);
    lights.push(a, b, c);
    for (const l of lights) g.add(l);
  }

  // ---- tunnel under the corridor, ending outside the wall
  const tunnel = new THREE.Group();
  const len = TUNNEL.endZ - DIG_SPOT.z;
  const mid = (TUNNEL.endZ + DIG_SPOT.z) / 2;
  const shell = new THREE.Mesh(box(1.8, 1.7, len + 0.6), backMat("#5a4130"));
  shell.position.set(DIG_SPOT.x, TUNNEL.y, mid);
  tunnel.add(shell);
  m(box(1.7, 0.06, len), "#4a3626", DIG_SPOT.x, TUNNEL.y - 0.82, mid, tunnel);
  for (let z = DIG_SPOT.z + 2; z < TUNNEL.endZ - 1; z += 3) {
    m(box(0.12, 1.7, 0.14), "#9a6a33", DIG_SPOT.x - 0.86, TUNNEL.y, z, tunnel);
    m(box(0.12, 1.7, 0.14), "#9a6a33", DIG_SPOT.x + 0.86, TUNNEL.y, z, tunnel);
    m(box(1.84, 0.14, 0.14), "#9a6a33", DIG_SPOT.x, TUNNEL.y + 0.82, z, tunnel);
  }
  for (let z = DIG_SPOT.z + 4; z < TUNNEL.endZ - 1; z += 6) m(sph(0.1, 6, 5), "#ffd88a", DIG_SPOT.x, TUNNEL.y + 0.7, z, tunnel, { basic: true });
  // shafts at both ends
  const shaftH = 0 - (TUNNEL.y - 0.85);
  for (const z of [DIG_SPOT.z, TUNNEL.endZ]) {
    const s = new THREE.Mesh(cyl(0.7, 0.7, shaftH, 12), backMat("#5a4130"));
    s.position.set(DIG_SPOT.x, (TUNNEL.y - 0.85) / 2, z);
    tunnel.add(s);
  }
  // daylight glow at the far end
  const exitGlow = m(plane(1.6, 1.5), "#fff6d0", DIG_SPOT.x, TUNNEL.y, TUNNEL.endZ + 0.28, tunnel, { basic: true });
  exitGlow.rotation.y = Math.PI;
  g.add(tunnel);

  // ---- outside scenery near the exit
  const ex = DIG_SPOT.x;
  m(cyl(0.7, 0.7, 0.04, 14), "#0a0806", ex, -0.09, TUNNEL.endZ, g);
  m(torus(0.74, 0.1, 16), "#6b4a2e", ex, -0.06, TUNNEL.endZ, g).rotation.x = Math.PI / 2;
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399;
    const x = Math.cos(a) * (10 + (i % 7) * 4);
    const z = 14 + Math.abs(Math.sin(a)) * 26 + (i % 5) * 2;
    if (Math.hypot(x - ex, z - TUNNEL.endZ) < 4) continue;
    m(cyl(0.2, 0.28, 1.6, 6), "#6b4a2e", x, 0.8, z, g);
    m(sph(1.3 + (i % 3) * 0.2, 7, 6), night ? "#2e6a45" : "#4fb35a", x, 2.4, z, g);
  }
  // getaway car
  const car = new THREE.Group();
  m(box(2.0, 0.7, 4.0), "#2b73d6", 0, 0.65, 0, car);
  m(box(1.7, 0.6, 2.0), "#2b73d6", 0, 1.25, -0.2, car);
  m(box(1.72, 0.45, 1.8), "#a9d6ff", 0, 1.28, -0.2, car);
  for (const sx of [-1, 1]) for (const sz of [-1.2, 1.2]) m(cyl(0.38, 0.38, 0.3, 10), "#222", sx * 1.0, 0.38, sz, car).rotation.z = Math.PI / 2;
  car.position.set(ex + 5, 0, TUNNEL.endZ + 3);
  car.rotation.y = -0.6;
  g.add(car);

  return { group: g, lump, rug, hole, pile, spoon, spoonRing, tunnel, lamps, lights, disposables };
}
