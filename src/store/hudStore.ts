import { create } from "zustand";

export interface RadarGuard {
  x: number;
  state: "patrol" | "peek" | "alert";
}
interface HudState {
  suspicion: number;
  dig: number; // 0..1
  hasSpoon: boolean;
  hidden: boolean;
  time: number;
  objective: string;
  prompt: string;
  guards: RadarGuard[];
  seenBy: boolean;
  noisy: boolean;
  set: (p: Partial<HudState>) => void;
}
export const useHudStore = create<HudState>((set) => ({
  suspicion: 0,
  dig: 0,
  hasSpoon: false,
  hidden: false,
  time: 0,
  objective: "",
  prompt: "",
  guards: [],
  seenBy: false,
  noisy: false,
  set: (p) => set(p),
}));
