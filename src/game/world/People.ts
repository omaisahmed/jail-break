import * as THREE from "three";
import { box, cone, cyl, m, sph } from "@/game/core/Shared";

export interface Person {
  root: THREE.Group; // position + yaw (forward = +z at yaw 0)
  body: THREE.Group; // hips pivot
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  phase: number;
}

const SKIN = "#e3b08a";

interface Look {
  suit: string;
  pants: string;
  hat?: "cap";
  hair: string;
  patch?: boolean;
  badge?: boolean;
  skin?: string;
}

export function buildPerson(look: Look): Person {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.78;
  root.add(body);
  // torso
  m(box(0.56, 0.62, 0.32), look.suit, 0, 0.32, 0, body);
  m(box(0.58, 0.09, 0.34), "#222", 0, 0.04, 0, body); // belt
  if (look.patch) m(box(0.2, 0.14, 0.02), "#ffffff", 0.1, 0.4, 0.17, body);
  if (look.badge) m(sph(0.05, 6, 5), "#ffd23a", 0.14, 0.45, 0.17, body, { emissive: "#6b4a00" });
  // head
  const head = new THREE.Group();
  head.position.y = 0.72;
  body.add(head);
  m(sph(0.24, 12, 9), look.skin ?? SKIN, 0, 0.2, 0, head);
  m(sph(0.03, 5, 4), "#111", -0.085, 0.24, 0.215, head);
  m(sph(0.03, 5, 4), "#111", 0.085, 0.24, 0.215, head);
  m(box(0.1, 0.015, 0.02), "#7a3a2a", 0, 0.1, 0.225, head);
  if (look.hat === "cap") {
    m(sph(0.26, 12, 8), look.suit, 0, 0.27, -0.01, head).scale.set(1, 0.65, 1);
    m(box(0.34, 0.03, 0.2), "#10182b", 0, 0.28, 0.25, head);
    m(sph(0.035, 5, 4), "#ffd23a", 0, 0.34, 0.24, head, { emissive: "#6b4a00" });
  } else {
    m(sph(0.255, 12, 8), look.hair, 0, 0.26, -0.03, head).scale.set(1, 0.75, 1.0);
  }
  // arms
  const arm = (sx: number) => {
    const g = new THREE.Group();
    g.position.set(sx * 0.37, 0.58, 0);
    body.add(g);
    m(box(0.15, 0.5, 0.15), look.suit, 0, -0.2, 0, g);
    m(sph(0.085, 6, 5), SKIN, 0, -0.5, 0, g);
    return g;
  };
  const legs = (sx: number) => {
    const g = new THREE.Group();
    g.position.set(sx * 0.15, 0.0, 0);
    body.add(g);
    m(box(0.2, 0.62, 0.2), look.pants, 0, -0.3, 0, g);
    m(box(0.22, 0.12, 0.34), "#222", 0, -0.65, 0.05, g);
    return g;
  };
  return { root, body, head, armL: arm(-1), armR: arm(1), legL: legs(-1), legR: legs(1), phase: 0 };
}

export function buildInmate(): Person {
  return buildPerson({ suit: "#f28c28", pants: "#e07a1c", hair: "#1a1410", patch: true });
}
export function buildGuardBody(): Person {
  const p = buildPerson({ suit: "#27427a", pants: "#1b2b52", hat: "cap", hair: "#222", badge: true, skin: "#d9a07a" });
  // flashlight in the right hand
  m(cyl(0.04, 0.05, 0.28, 8), "#2b2b2b", 0, -0.5, 0.15, p.armR).rotation.x = Math.PI / 2;
  p.armR.rotation.x = -1.2;
  return p;
}

export interface PoseIn {
  walk: number; // 0..1 speed fraction
  crouch: number; // 0..1 (digging)
  crawl: number; // 0..1 lying crawl
  celebrate: number;
  t: number;
  dt: number;
}
/** Procedural walk / dig / crawl animation. */
export function animatePerson(p: Person, a: PoseIn) {
  p.phase += a.dt * (4 + a.walk * 7) * (a.walk > 0.02 || a.crawl > 0.5 ? 1 : 0);
  const s = Math.sin(p.phase) * (0.3 + a.walk * 0.7);
  const k = Math.min(1, a.dt * 14);
  const ease = (cur: number, to: number) => cur + (to - cur) * k;
  const set = (g: THREE.Object3D, ax: "x" | "z", to: number) => {
    g.rotation[ax] = ease(g.rotation[ax], to);
  };
  let armL = s * 0.9 * a.walk;
  let armR = -s * 0.9 * a.walk;
  let legL = -s * 0.9 * a.walk;
  let legR = s * 0.9 * a.walk;
  let bodyX = 0;
  let bodyY = 0.78;
  if (a.crouch > 0) {
    bodyX = 0.55 * a.crouch;
    bodyY = 0.78 - 0.28 * a.crouch;
    const dig = Math.sin(a.t * 14);
    armL = -1.1 * a.crouch + dig * 0.5 * a.crouch;
    armR = -1.1 * a.crouch - dig * 0.5 * a.crouch;
    legL = -0.8 * a.crouch;
    legR = -0.8 * a.crouch;
  }
  if (a.crawl > 0) {
    bodyX = 1.45 * a.crawl;
    bodyY = 0.3;
    armL = -2.4 + Math.sin(p.phase) * 0.6;
    armR = -2.4 - Math.sin(p.phase) * 0.6;
    legL = Math.sin(p.phase) * 0.4;
    legR = -Math.sin(p.phase) * 0.4;
  }
  if (a.celebrate > 0) {
    bodyY = 0.78 + Math.abs(Math.sin(a.t * 6)) * 0.18;
    armL = -2.9 + Math.sin(a.t * 9) * 0.3;
    armR = -2.9 - Math.sin(a.t * 9) * 0.3;
    legL = legR = 0;
  }
  set(p.armL, "x", armL);
  set(p.armR, "x", armR);
  set(p.legL, "x", legL);
  set(p.legR, "x", legR);
  set(p.body, "x", bodyX);
  p.body.position.y = ease(p.body.position.y, bodyY);
  p.head.rotation.x = ease(p.head.rotation.x, -bodyX * 0.5);
}

/** translucent flashlight / camera cone pointing along +z with its apex at the origin */
export function buildCone(range: number, halfAngle: number, color: string): { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial } {
  const r = Math.tan(halfAngle) * range;
  const g = new THREE.ConeGeometry(r, range, 20, 1, true);
  g.translate(0, -range / 2, 0);
  g.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  return { mesh, mat };
}

export function buildSecurityCam(): THREE.Group {
  const g = new THREE.Group();
  m(box(0.3, 0.3, 0.5), "#2b2f3a", 0, 0, 0.1, g);
  m(cyl(0.09, 0.09, 0.12, 10), "#111", 0, 0, 0.4, g).rotation.x = Math.PI / 2;
  m(sph(0.05, 6, 5), "#ff3b3b", 0.1, 0.12, 0.3, g, { emissive: "#ff0000" });
  m(cone(0.03, 0.2, 5), "#555", 0, 0.2, -0.1, g);
  return g;
}
