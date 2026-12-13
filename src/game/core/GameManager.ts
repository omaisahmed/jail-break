import * as THREE from "three";
import {
  BED, BED_REACH, CELL, DIG_REACH, DIG_SPOT, PLAYER_R, PLAYER_SPEED, SPOON, SPOON_REACH, SUSP_DECAY, SUSP_DIG,
  SUSP_MOVE, SUSP_NOISE, SUSP_STAND, TABLE, TOILET, TUNNEL, type QualityPreset,
} from "@/data/config";
import { LEVELS, type LevelDef } from "@/data/levels";
import { Particles } from "@/game/core/Particles";
import { clamp, lerp } from "@/game/core/Shared";
import type { Phase } from "@/game/core/types";
import { input } from "@/game/core/InputManager";
import { audio } from "@/game/systems/AudioManager";
import { Guard, SecCam } from "@/game/systems/GuardAI";
import { animatePerson, buildInmate, type Person } from "@/game/world/People";
import { buildPrison, type Prison } from "@/game/world/Prison";
import { useGameStore } from "@/store/gameStore";
import { useHudStore } from "@/store/hudStore";

const BLOCKS = [
  { x: BED.x, z: BED.z, hw: BED.w / 2, hd: BED.d / 2 },
  { x: TOILET.x, z: TOILET.z, hw: TOILET.w / 2, hd: TOILET.d / 2 },
  { x: TABLE.x, z: TABLE.z, hw: TABLE.w / 2, hd: TABLE.d / 2 },
];

const CRAWL_SPEED = 5.5;

export class GameManager {
  readonly root = new THREE.Group();
  readonly sky = new THREE.Color("#9ed6ff");
  readonly particles = new Particles(200);
  private hemi = new THREE.HemisphereLight("#ffffff", "#8a8f9c", 1.6);
  private sun = new THREE.DirectionalLight("#fff6e0", 1.6);
  private levelGroup = new THREE.Group();
  private prison: Prison | null = null;
  private guards: Guard[] = [];
  private cams: SecCam[] = [];
  private player: Person | null = null;
  private trash: { dispose: () => void }[] = [];

  phase: Phase = "menu";
  paused = false;
  built = false;
  night = false;
  levelIndex = 0;
  private level: LevelDef = LEVELS[0];

  private px = 0;
  private pz = 0;
  private yaw = 0;
  private py = 0;
  private hasSpoon = false;
  private hidden = false;
  private dig = 0;
  private suspicion = 0;
  private maxSusp = 0;
  private time = 0;
  private clock = 0;
  private phaseT = 0;
  private stepT = 0;
  private digFx = 0;
  private hudT = 0;
  private seenBy = "";
  private noisy = false;
  private moveLen = 0;
  private digging = false;
  private spoonLatch = false;
  private warnT = 0;
  private camPos = new THREE.Vector3(0, 14, 12);
  private camLook = new THREE.Vector3(0, 0, 0);
  private aspect = 1.6;

  constructor() {
    this.root.add(this.hemi, this.sun, this.levelGroup, this.particles.points);
    this.sun.position.set(6, 14, 8);
  }

  setQuality(q: QualityPreset) {
    this.particles.setMax(q.particles);
  }

  // ---------------------------------------------------------------- build
  private clearLevel() {
    for (const t of this.trash) t.dispose();
    this.trash = [];
    for (const g of this.guards) g.dispose();
    for (const c of this.cams) c.dispose();
    this.guards = [];
    this.cams = [];
    if (this.prison) for (const d of this.prison.disposables) d.dispose();
    this.levelGroup.clear();
    this.prison = null;
    this.player = null;
  }

  private build(index: number) {
    this.clearLevel();
    this.levelIndex = clamp(index, 0, LEVELS.length - 1);
    this.level = LEVELS[this.levelIndex];
    this.night = this.level.night;
    const night = this.night;
    this.sky.set(night ? "#0a1022" : "#9ed6ff");
    this.hemi.color.set(night ? "#8fa0d8" : "#ffffff");
    this.hemi.groundColor.set(night ? "#2a2f45" : "#8a8f9c");
    this.hemi.intensity = night ? 0.95 : 1.7;
    this.sun.color.set(night ? "#9fb4ff" : "#fff6e0");
    this.sun.intensity = night ? 0.7 : 1.7;
    this.prison = buildPrison(night);
    this.levelGroup.add(this.prison.group);
    this.player = buildInmate();
    this.levelGroup.add(this.player.root);
    for (const d of this.level.guards) this.guards.push(new Guard(d, this.levelGroup));
    for (const d of this.level.cams) this.cams.push(new SecCam(d, this.levelGroup));
    this.built = true;
    this.resetState();
  }

  private resetState() {
    this.px = 1.4;
    this.pz = -0.3;
    this.py = 0;
    this.yaw = Math.PI;
    this.hasSpoon = false;
    this.hidden = false;
    this.dig = 0;
    this.suspicion = 0;
    this.maxSusp = 0;
    this.time = 0;
    this.phaseT = 0;
    this.seenBy = "";
    this.noisy = false;
    this.spoonLatch = false;
    const p = this.prison!;
    p.lump.visible = false;
    p.hole.visible = false;
    p.pile.scale.setScalar(0.001);
    p.rug.position.set(DIG_SPOT.x, 0.02, DIG_SPOT.z);
    p.rug.rotation.y = 0;
    p.spoon.visible = true;
    p.spoonRing.visible = true;
    this.player!.root.visible = true;
    this.pushHud(true);
  }

  // ---------------------------------------------------------------- public API
  enterMenu() {
    this.build(0);
    this.phase = "menu";
    input.enabled = false;
    input.clear();
    this.camPos.set(10, 9, 14);
    this.camLook.set(0, 0.5, 0);
    this.clock = 0;
  }

  startRun(levelIndex: number) {
    this.build(levelIndex);
    this.phase = "intro";
    this.phaseT = 0;
    input.clear();
    input.enabled = false;
    this.paused = false;
    this.camPos.set(0, 19, 13);
    this.camLook.set(0, 0, 1);
    audio.startMusic();
  }

  snapCamera() {
    // intro pose already set in startRun
  }

  // ---------------------------------------------------------------- helpers
  private collide() {
    const r = PLAYER_R;
    this.px = clamp(this.px, CELL.x0 + r + 0.05, CELL.x1 - r - 0.05);
    this.pz = clamp(this.pz, CELL.z0 + r + 0.05, CELL.z1 - r - 0.05);
    for (const b of BLOCKS) {
      const cx = clamp(this.px, b.x - b.hw, b.x + b.hw);
      const cz = clamp(this.pz, b.z - b.hd, b.z + b.hd);
      let dx = this.px - cx;
      let dz = this.pz - cz;
      const d = Math.hypot(dx, dz);
      if (d < r) {
        if (d < 1e-5) {
          // centre inside the box: push out through nearest face
          const ox = b.hw - Math.abs(this.px - b.x);
          const oz = b.hd - Math.abs(this.pz - b.z);
          if (ox < oz) this.px = b.x + Math.sign(this.px - b.x || 1) * (b.hw + r);
          else this.pz = b.z + Math.sign(this.pz - b.z || 1) * (b.hd + r);
        } else {
          dx /= d;
          dz /= d;
          this.px = cx + dx * r;
          this.pz = cz + dz * r;
        }
      }
    }
  }

  private near(x: number, z: number, reach: number) {
    return Math.hypot(this.px - x, this.pz - z) <= reach;
  }

  private spark(color: string, x: number, y: number, z: number, n = 10) {
    this.particles.burst(x, y, z, color, n, 2.4, 1.6);
  }

  // ---------------------------------------------------------------- simulation
  private simPlay(dt: number) {
    const p = this.prison!;
    this.time += dt;
    const mv = input.move();
    this.moveLen = Math.hypot(mv.x, mv.z);
    const act = input.action;
    this.digging = false;

    // hide toggle
    if (input.takeHide()) {
      if (this.hidden) {
        this.hidden = false;
        this.px = BED.x + 0.2;
        this.pz = BED.z + BED.d / 2 + 0.55;
        audio.hide();
      } else if (this.near(BED.x, BED.z, BED_REACH)) {
        this.hidden = true;
        this.px = BED.x;
        this.pz = BED.z;
        audio.hide();
        this.spark("#dfe3ee", BED.x, 0.8, BED.z, 8);
      }
    }
    p.lump.visible = this.hidden;
    this.player!.root.visible = !this.hidden;

    if (!this.hidden) {
      if (this.moveLen > 0.05) {
        this.px += mv.x * PLAYER_SPEED * dt;
        this.pz += mv.z * PLAYER_SPEED * dt;
        this.yaw = Math.atan2(mv.x, mv.z);
        this.stepT -= dt;
        if (this.stepT <= 0) {
          audio.step();
          this.stepT = 0.34;
        }
      }
      this.collide();

      // spoon
      if (!this.hasSpoon && act && this.near(SPOON.x, SPOON.z, SPOON_REACH)) {
        this.hasSpoon = true;
        p.spoon.visible = false;
        p.spoonRing.visible = false;
        audio.pickup();
        this.spark("#ffe04d", SPOON.x, 0.9, SPOON.z, 14);
      }
      // dig
      if (this.hasSpoon && act && this.dig < 1 && this.near(DIG_SPOT.x, DIG_SPOT.z, DIG_REACH)) {
        this.digging = true;
        this.dig = Math.min(1, this.dig + dt / this.level.digTime);
        this.yaw = Math.atan2(DIG_SPOT.x - this.px, DIG_SPOT.z - this.pz);
        audio.dig(performance.now());
        this.digFx -= dt;
        if (this.digFx <= 0) {
          this.digFx = 0.13;
          this.spark("#8a6340", DIG_SPOT.x, 0.15, DIG_SPOT.z, 4);
        }
      }
    }

    // dig visuals
    if (this.dig > 0) {
      p.hole.visible = true;
      p.hole.scale.set(0.45 + this.dig * 0.55, 1, 0.45 + this.dig * 0.55);
      p.pile.scale.setScalar(0.25 + this.dig * 0.85);
      p.rug.position.x = lerp(p.rug.position.x, DIG_SPOT.x - 1.35, Math.min(1, dt * 6));
      p.rug.position.z = lerp(p.rug.position.z, DIG_SPOT.z + 0.55, Math.min(1, dt * 6));
      p.rug.rotation.y = lerp(p.rug.rotation.y, 0.5, Math.min(1, dt * 6));
    }

    // guards, cameras, detection
    let seen = false;
    this.seenBy = "";
    this.noisy = false;
    for (const g of this.guards) {
      g.update(dt, this.clock);
      const s = !this.hidden && g.sees(this.px, this.pz);
      g.setSeeing(s);
      if (s) {
        seen = true;
        this.seenBy = "guard";
      }
      if (this.digging && g.def.hear > 0 && Math.abs(g.x - DIG_SPOT.x) < g.def.hear) {
        this.noisy = true;
        if (g.hearNoise()) audio.alert();
      }
    }
    for (const c of this.cams) {
      c.update(this.clock);
      const s = !this.hidden && c.sees(this.px, this.pz);
      c.setSeeing(s);
      if (s) {
        seen = true;
        this.seenBy = "camera";
      }
    }
    const alerting = this.guards.some((g) => g.state === "alert" && Math.abs(g.x - DIG_SPOT.x) < g.def.hear);
    if (this.digging && this.noisy) this.suspicion += SUSP_NOISE * dt;
    else if (this.digging && alerting) this.suspicion += SUSP_NOISE * dt;

    if (seen) {
      const rate = this.digging ? SUSP_DIG : this.moveLen > 0.1 ? SUSP_MOVE : SUSP_STAND;
      this.suspicion += rate * dt;
      this.warnT -= dt;
      if (this.warnT <= 0) {
        audio.warn();
        this.warnT = 0.3;
      }
    } else {
      this.suspicion = Math.max(0, this.suspicion - SUSP_DECAY * dt);
    }
    this.suspicion = Math.min(1, this.suspicion);
    this.maxSusp = Math.max(this.maxSusp, this.suspicion);

    if (this.suspicion >= 1) {
      this.phase = "busted";
      this.phaseT = 0;
      input.enabled = false;
      input.clear();
      audio.busted();
      audio.stopMusic();
      this.spark("#ff4d4d", this.px, 1.2, this.pz, 24);
      return;
    }
    if (this.dig >= 1) {
      this.phase = "crawl";
      this.phaseT = 0;
      input.enabled = false;
      input.clear();
      this.hidden = false;
      p.lump.visible = false;
      this.player!.root.visible = true;
      this.px = DIG_SPOT.x;
      this.pz = DIG_SPOT.z;
      this.spark("#8a6340", DIG_SPOT.x, 0.3, DIG_SPOT.z, 30);
      audio.breakThrough();
      for (const g of this.guards) g.setSeeing(false);
      for (const c of this.cams) c.setSeeing(false);
    }
  }

  private simBusted(dt: number) {
    this.phaseT += dt;
    for (const g of this.guards) {
      g.update(dt, this.clock);
      // the guard that caught you turns to face you
      const target = Math.atan2(this.px - g.x, this.pz - g.z);
      g.yaw += (target - g.yaw) * Math.min(1, dt * 8);
    }
    if (this.phaseT > 0.9 && useGameStore.getState().screen === "playing") {
      useGameStore.getState().busted(this.seenBy || "guard");
    }
  }

  private crawlPose() {
    const t = this.phaseT;
    const descend = 0.9;
    const run = (TUNNEL.endZ - DIG_SPOT.z) / CRAWL_SPEED;
    const climb = 0.9;
    const yFloor = TUNNEL.y - 0.8;
    const ex = DIG_SPOT.x;
    if (t < descend) {
      const k = t / descend;
      this.px = ex;
      this.pz = DIG_SPOT.z;
      this.py = lerp(0, yFloor, k * k);
      return { stage: 0, run, descend, climb };
    }
    if (t < descend + run) {
      const k = (t - descend) / run;
      this.px = ex;
      this.pz = lerp(DIG_SPOT.z, TUNNEL.endZ, k);
      this.py = yFloor;
      return { stage: 1, run, descend, climb };
    }
    const k = clamp((t - descend - run) / climb, 0, 1);
    this.px = ex;
    this.pz = TUNNEL.endZ;
    this.py = lerp(yFloor, 0, k);
    return { stage: k < 1 ? 2 : 3, run, descend, climb };
  }

  frame(dt: number, camera: THREE.PerspectiveCamera, aspect: number) {
    dt = Math.min(dt, 1 / 20);
    this.aspect = aspect;
    const p = this.prison;
    if (!p || !this.player) return;
    if (!this.paused) {
      this.clock += dt;
      this.particles.update(dt);
      this.stepPhase(dt);
    }
    this.poseObjects(dt);
    this.updateCamera(dt, camera, aspect);
    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 1 / 15;
      this.pushHud(false);
    }
    // glow animation
    p.spoonRing.scale.setScalar(1 + Math.sin(this.clock * 4) * 0.12);
    p.spoon.rotation.y = this.clock * 1.4;
  }

  private stepPhase(dt: number) {
    switch (this.phase) {
      case "menu": {
        for (const g of this.guards) g.update(dt, this.clock);
        for (const c of this.cams) c.update(this.clock);
        break;
      }
      case "intro": {
        this.phaseT += dt;
        for (const g of this.guards) g.update(dt, this.clock);
        for (const c of this.cams) c.update(this.clock);
        if (this.phaseT > 2.0) {
          this.phase = "play";
          input.enabled = true;
        }
        break;
      }
      case "play":
        this.simPlay(dt);
        break;
      case "busted":
        this.simBusted(dt);
        break;
      case "crawl": {
        this.phaseT += dt;
        const c = this.crawlPose();
        if (this.phaseT > c.descend + c.run + c.climb + 1.8 && useGameStore.getState().screen === "playing") {
          this.phase = "escaped";
          audio.win();
          audio.stopMusic();
          useGameStore.getState().escape(this.time, this.maxSusp);
        } else if (this.phaseT > c.descend + c.run + c.climb && this.phaseT - dt <= c.descend + c.run + c.climb) {
          this.spark("#ffffff", this.px, 0.5, this.pz, 24);
        }
        for (const g of this.guards) g.update(dt, this.clock);
        break;
      }
      case "escaped":
        this.phaseT += dt;
        for (const g of this.guards) g.update(dt, this.clock);
        break;
    }
  }

  private poseObjects(dt: number) {
    const pl = this.player!;
    const r = pl.root;
    const crawling = this.phase === "crawl";
    r.position.set(this.px, this.py, this.pz);
    if (crawling) {
      r.rotation.y = 0;
    } else {
      let d = this.yaw - r.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      r.rotation.y += d * Math.min(1, dt * 14);
    }
    let crawl = 0;
    let celebrate = 0;
    let walk = this.phase === "play" && !this.hidden ? Math.min(1, this.moveLen) : 0;
    if (crawling) {
      const c = this.crawlPose();
      crawl = c.stage <= 1 ? 1 : 1 - clamp((this.phaseT - c.descend - c.run) / c.climb, 0, 1);
      if (c.stage === 3) {
        celebrate = 1;
        crawl = 0;
      }
      walk = c.stage === 1 ? 1 : 0;
    }
    if (this.phase === "escaped") celebrate = 1;
    animatePerson(pl, {
      walk,
      crouch: this.digging ? 1 : 0,
      crawl,
      celebrate,
      t: this.clock,
      dt,
    });
    if (this.phase === "busted") {
      pl.armL.rotation.x = pl.armR.rotation.x = -2.8;
    }
  }

  private updateCamera(dt: number, camera: THREE.PerspectiveCamera, aspect: number) {
    const portrait = aspect < 0.85;
    const tallPhone = aspect < 1.2 && !portrait;
    const h = portrait ? 14 : tallPhone ? 11.5 : 10.5;
    const back = portrait ? 9.5 : tallPhone ? 8.8 : 8.5;
    camera.fov = portrait ? 58 : 48;
    camera.near = 0.1;
    camera.far = 250;
    camera.updateProjectionMatrix();
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    let k = 4;
    if (this.phase === "menu") {
      const a = this.clock * 0.12;
      pos.set(Math.sin(a) * 9 + 1, 8.5, 9 + Math.cos(a) * 3);
      look.set(0, 0.5, 0.5);
      k = 3;
    } else if (this.phase === "crawl") {
      const c = this.crawlPose();
      if (c.stage <= 1) {
        pos.set(DIG_SPOT.x, TUNNEL.y + 0.45, this.pz - 3.3);
        look.set(DIG_SPOT.x, TUNNEL.y - 0.6, this.pz + 1.6);
        k = c.stage === 0 ? 5 : 8;
      } else {
        pos.set(DIG_SPOT.x - 2.4, 2.6, TUNNEL.endZ - 6);
        look.set(DIG_SPOT.x, 1.0, TUNNEL.endZ);
        k = 3.5;
      }
    } else if (this.phase === "escaped") {
      const a = this.phaseT * 0.35 - 0.5;
      pos.set(DIG_SPOT.x + Math.sin(a) * 6, 2.4, TUNNEL.endZ - Math.cos(a) * 6);
      look.set(DIG_SPOT.x, 1.0, TUNNEL.endZ);
      k = 3;
    } else {
      const fx = this.px * 0.8;
      pos.set(fx, h, this.pz * 0.7 + back);
      look.set(fx, 0.3, this.pz * 0.7 - 0.8);
    }
    const f = 1 - Math.exp(-k * dt);
    this.camPos.lerp(pos, f);
    this.camLook.lerp(look, f);
    camera.position.copy(this.camPos);
    camera.lookAt(this.camLook);
  }

  // ---------------------------------------------------------------- HUD
  private objective() {
    if (this.phase === "crawl" || this.phase === "escaped") return "Crawl to freedom!";
    if (!this.hasSpoon) return "Take the spoon from the table";
    if (this.dig < 1) return "Dig under the rug in the back of the cell";
    return "";
  }

  private prompt() {
    if (this.phase !== "play") return "";
    if (this.hidden) return "HIDE – climb out of bed";
    if (!this.hasSpoon && this.near(SPOON.x, SPOON.z, SPOON_REACH)) return "Hold ACTION – take the spoon";
    if (this.hasSpoon && this.dig < 1 && this.near(DIG_SPOT.x, DIG_SPOT.z, DIG_REACH)) return "Hold ACTION – dig";
    if (this.near(BED.x, BED.z, BED_REACH)) return "HIDE – get under the blanket";
    return "";
  }

  private pushHud(force: boolean) {
    const hud = useHudStore.getState();
    const next = {
      suspicion: this.suspicion,
      dig: this.dig,
      hasSpoon: this.hasSpoon,
      hidden: this.hidden,
      time: this.time,
      objective: this.objective(),
      prompt: this.prompt(),
      guards: this.guards.map((g) => ({ x: g.x, state: g.state })),
      seenBy: this.seenBy !== "",
      noisy: this.noisy,
    };
    if (force || this.phase !== "menu") hud.set(next);
  }
}
