import type { QualityLevel } from "@/game/core/types";

export const STORAGE_KEY = "jail-break-3d-save-v1";

// ---- layout (metres). Cell is x -4..4, z -3..3; bars on z = 3; corridor z 3..7.
export const CELL = { x0: -4, x1: 4, z0: -3, z1: 3 };
export const PLAYER_R = 0.32;
export const PLAYER_SPEED = 3.4;
export const CORRIDOR_Z = 5;
export const BARS_OPEN = 3.7; // half width of the visible gap in the bars

export const BED = { x: -2.7, z: -1.7, w: 2.3, d: 1.1 };
export const TOILET = { x: 3.3, z: -2.3, w: 0.8, d: 0.9 };
export const TABLE = { x: 2.7, z: 0.4, w: 1.4, d: 0.9 };
export const DIG_SPOT = { x: 0.6, z: -2.0 };
export const SPOON = { x: 2.7, z: 0.4 };
export const TUNNEL = { y: -2.3, endZ: 24 };

// ---- suspicion model
export const SUSP_STAND = 0.55; // per second while seen
export const SUSP_MOVE = 0.95;
export const SUSP_DIG = 1.5;
export const SUSP_DECAY = 0.45;
export const SUSP_NOISE = 0.22;
export const DIG_REACH = 1.15;
export const BED_REACH = 1.9;
export const SPOON_REACH = 1.5;

export interface QualityPreset {
  dpr: number;
  antialias: boolean;
  particles: number;
}
export const QUALITY: Record<QualityLevel, QualityPreset> = {
  low: { dpr: 1, antialias: false, particles: 80 },
  medium: { dpr: 1.5, antialias: true, particles: 160 },
  high: { dpr: 2, antialias: true, particles: 260 },
};
