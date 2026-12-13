import * as THREE from "three";
import type { CamDef, GuardDef } from "@/data/levels";
import { BARS_OPEN } from "@/data/config";
import type { GuardState } from "@/game/core/types";
import { animatePerson, buildCone, buildGuardBody, buildSecurityCam, type Person } from "@/game/world/People";

export const wrapAngle = (a: number) => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};

/** Does a vision cone at (x,z) with yaw (forward = sin,cos) see point (px,pz)? */
function inCone(x: number, z: number, yaw: number, range: number, half: number, px: number, pz: number) {
  const dx = px - x;
  const dz = pz - z;
  const d = Math.hypot(dx, dz);
  if (d > range) return false;
  return Math.abs(wrapAngle(Math.atan2(dx, dz) - yaw)) <= half;
}

export class Guard {
  readonly def: GuardDef;
  readonly person: Person;
  readonly coneMat: THREE.MeshBasicMaterial;
  readonly coneGeo: THREE.BufferGeometry;
  readonly cone: THREE.Mesh;
  x: number;
  z: number;
  yaw = 0;
  state: GuardState = "patrol";
  private wp: number;
  private dir = 1;
  private timer = 0;
  private cooldown = 0;
  private moving = false;
  seesPlayer = false;

  constructor(def: GuardDef, parent: THREE.Object3D) {
    this.def = def;
    this.person = buildGuardBody();
    const c = buildCone(def.range, def.halfAngle, "#fff2a8");
    this.cone = c.mesh;
    this.coneMat = c.mat;
    this.coneGeo = c.mesh.geometry;
    const s = def.route[def.startIndex];
    this.x = s[0];
    this.z = s[1];
    if (def.startIndex >= def.route.length - 1) this.dir = -1;
    this.wp = def.startIndex + this.dir;
    // cone is attached inside a yaw group so it turns with the guard head
    const head = new THREE.Group();
    head.position.y = 1.55;
    this.cone.rotation.x = 0.1;
    head.add(this.cone);
    this.person.root.add(head);
    this.person.root.position.set(this.x, 0, this.z);
    this.yaw = this.headingYaw();
    parent.add(this.person.root);
  }

  private headingYaw() {
    const t = this.def.route[this.wp];
    const hx = Math.sign(t[0] - this.x) || this.dir;
    return Math.PI / 2 * hx + 0.7 * hx; // look along the corridor, angled into the cell
  }
  private advance() {
    const n = this.def.route.length;
    this.wp += this.dir;
    if (this.wp >= n) {
      this.dir = -1;
      this.wp = n - 2;
    } else if (this.wp < 0) {
      this.dir = 1;
      this.wp = 1;
    }
  }
  /** investigate noise */
  hearNoise() {
    if (this.state === "patrol" && this.cooldown <= 0) {
      this.state = "alert";
      this.timer = 2.8;
      return true;
    }
    return false;
  }

  update(dt: number, t: number) {
    this.cooldown -= dt;
    let targetYaw = this.yaw;
    this.moving = false;
    if (this.state === "patrol") {
      const w = this.def.route[this.wp];
      const dx = w[0] - this.x;
      const dz = w[1] - this.z;
      const d = Math.hypot(dx, dz);
      const step = this.def.speed * dt;
      if (d <= step) {
        this.x = w[0];
        this.z = w[1];
        if (this.wp === this.def.peekIndex) {
          this.state = "peek";
          this.timer = this.def.peekTime;
        } else this.advance();
      } else {
        this.x += (dx / d) * step;
        this.z += (dz / d) * step;
        this.moving = true;
      }
      targetYaw = this.headingYaw();
    } else if (this.state === "peek") {
      this.timer -= dt;
      targetYaw = Math.PI;
      if (this.timer <= 0) {
        this.state = "patrol";
        this.advance();
      }
    } else {
      this.timer -= dt;
      targetYaw = Math.PI;
      if (this.timer <= 0) {
        this.state = "patrol";
        this.cooldown = 5;
      }
    }
    const diff = wrapAngle(targetYaw - this.yaw);
    this.yaw += diff * Math.min(1, dt * 6);
    const r = this.person.root;
    r.position.set(this.x, 0, this.z);
    r.rotation.y = this.yaw;
    animatePerson(this.person, { walk: this.moving ? 0.55 : 0, crouch: 0, crawl: 0, celebrate: 0, t, dt });
  }

  sees(px: number, pz: number) {
    if (!inCone(this.x, this.z, this.yaw, this.def.range, this.def.halfAngle, px, pz)) return false;
    // sight line must pass through the gap in the cell bars (z = 3)
    const dz = pz - this.z;
    if (this.z > 3 && pz < 3 && dz < 0) {
      const tt = (3 - this.z) / dz;
      const xc = this.x + (px - this.x) * tt;
      return Math.abs(xc) < BARS_OPEN;
    }
    return this.z <= 3; // guard inside the cell block: direct line
  }
  setSeeing(v: boolean) {
    this.seesPlayer = v;
    this.coneMat.color.set(v ? "#ff4d4d" : this.state === "alert" ? "#ffb35a" : "#fff2a8");
    this.coneMat.opacity = v ? 0.34 : 0.2;
  }
  dispose() {
    this.coneGeo.dispose();
    this.coneMat.dispose();
  }
}

export class SecCam {
  readonly def: CamDef;
  readonly group = new THREE.Group();
  readonly coneMat: THREE.MeshBasicMaterial;
  readonly coneGeo: THREE.BufferGeometry;
  yaw: number;
  constructor(def: CamDef, parent: THREE.Object3D) {
    this.def = def;
    this.yaw = def.baseYaw;
    const body = buildSecurityCam();
    const pitch = new THREE.Group();
    pitch.rotation.x = 0.27;
    pitch.add(body);
    const c = buildCone(def.range, def.halfAngle, "#8fd0ff");
    c.mesh.position.set(0, 0, 0.4);
    pitch.add(c.mesh);
    this.coneMat = c.mat;
    this.coneGeo = c.mesh.geometry;
    this.group.add(pitch);
    this.group.position.set(def.x, 2.6, def.z);
    parent.add(this.group);
  }
  update(t: number) {
    this.yaw = this.def.baseYaw + Math.sin((t / this.def.period) * Math.PI * 2) * this.def.sweep;
    this.group.rotation.y = this.yaw;
  }
  sees(px: number, pz: number) {
    return inCone(this.def.x, this.def.z, this.yaw, this.def.range, this.def.halfAngle, px, pz);
  }
  setSeeing(v: boolean) {
    this.coneMat.color.set(v ? "#ff4d4d" : "#8fd0ff");
    this.coneMat.opacity = v ? 0.34 : 0.18;
  }
  dispose() {
    this.coneGeo.dispose();
    this.coneMat.dispose();
  }
}
