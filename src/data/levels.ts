export interface GuardDef {
  route: [number, number][];
  speed: number;
  peekIndex: number; // waypoint where the guard stops and peers into the cell
  peekTime: number;
  startIndex: number;
  hear: number; // digging closer than this makes him investigate
  range: number;
  halfAngle: number;
}
export interface CamDef {
  x: number;
  z: number;
  baseYaw: number;
  sweep: number;
  period: number;
  range: number;
  halfAngle: number;
}
export interface LevelDef {
  id: number;
  name: string;
  tagline: string;
  digTime: number; // seconds of uninterrupted digging
  par: number; // seconds for the speed star
  night: boolean;
  guards: GuardDef[];
  cams: CamDef[];
}

const route: [number, number][] = [[-13, 5], [0, 5], [13, 5]];

export const LEVELS: LevelDef[] = [
  {
    id: 1, name: "Day One", tagline: "One slow guard. Learn the rhythm.", digTime: 14, par: 90, night: false,
    guards: [{ route, speed: 1.7, peekIndex: 1, peekTime: 2.0, startIndex: 0, hear: 0, range: 8, halfAngle: 0.42 }],
    cams: [],
  },
  {
    id: 2, name: "Night Shift", tagline: "He hears the digging. Wait for him to leave.", digTime: 20, par: 120, night: true,
    guards: [{ route, speed: 2.1, peekIndex: 1, peekTime: 2.2, startIndex: 2, hear: 6, range: 9.5, halfAngle: 0.52 }],
    cams: [],
  },
  {
    id: 3, name: "Double Trouble", tagline: "Two guards, opposite directions.", digTime: 24, par: 150, night: true,
    guards: [
      { route, speed: 2.0, peekIndex: 1, peekTime: 2.0, startIndex: 0, hear: 5.5, range: 9, halfAngle: 0.5 },
      { route: [[13, 5.6], [0, 5.6], [-13, 5.6]], speed: 1.8, peekIndex: 1, peekTime: 2.0, startIndex: 1, hear: 5.5, range: 9, halfAngle: 0.5 },
    ],
    cams: [],
  },
  {
    id: 4, name: "Max Security", tagline: "Two guards and a security camera.", digTime: 28, par: 180, night: true,
    guards: [
      { route, speed: 2.1, peekIndex: 1, peekTime: 2.0, startIndex: 0, hear: 6, range: 9.5, halfAngle: 0.5 },
      { route: [[13, 5.6], [0, 5.6], [-13, 5.6]], speed: 1.9, peekIndex: 1, peekTime: 2.2, startIndex: 1, hear: 6, range: 9.5, halfAngle: 0.5 },
    ],
    cams: [{ x: -3.6, z: -2.6, baseYaw: 0.785, sweep: 0.95, period: 7, range: 9.5, halfAngle: 0.42 }],
  },
];
