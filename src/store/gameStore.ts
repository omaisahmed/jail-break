import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { STORAGE_KEY } from "@/data/config";
import { LEVELS } from "@/data/levels";
import type { Screen, Settings } from "@/game/core/types";
import { safeStorage } from "@/game/systems/StorageManager";

export interface LevelRecord {
  stars: number;
  best: number; // seconds
}
export interface RunResult {
  level: number;
  time: number;
  maxSuspicion: number;
  stars: number;
  starTime: boolean;
  starStealth: boolean;
  newBest: boolean;
  nextUnlocked: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  sfx: true,
  music: true,
  sfxVolume: 0.8,
  musicVolume: 0.5,
  quality: "auto",
  hints: true,
};

interface Persisted {
  unlocked: number; // number of unlocked levels (>= 1)
  records: Record<number, LevelRecord>;
  settings: Settings;
}
const DEFAULTS: Persisted = { unlocked: 1, records: {}, settings: DEFAULT_SETTINGS };

interface State extends Persisted {
  screen: Screen;
  level: number; // index into LEVELS
  runId: number;
  result: RunResult | null;
  bustedBy: string;
  hydrated: boolean;
  setScreen: (s: Screen) => void;
  startLevel: (i: number) => void;
  restart: () => void;
  busted: (by: string) => void;
  escape: (time: number, maxSuspicion: number) => void;
  updateSettings: (p: Partial<Settings>) => void;
  resetProgress: () => void;
}

export const useGameStore = create<State>()(
  persist(
    (set, get) => ({
      ...DEFAULTS,
      screen: "menu",
      level: 0,
      runId: 0,
      result: null,
      bustedBy: "",
      hydrated: false,

      setScreen: (screen) => set({ screen }),
      startLevel: (i) => {
        if (i < 0 || i >= LEVELS.length || i >= get().unlocked) return;
        set((s) => ({ level: i, screen: "playing", runId: s.runId + 1, result: null }));
      },
      restart: () => set((s) => ({ screen: "playing", runId: s.runId + 1, result: null })),
      busted: (bustedBy) => set({ screen: "busted", bustedBy }),
      escape: (time, maxSuspicion) =>
        set((s) => {
          const lvl = LEVELS[s.level];
          const starTime = time <= lvl.par;
          const starStealth = maxSuspicion < 0.5;
          const stars = 1 + Number(starTime) + Number(starStealth);
          const prev = s.records[lvl.id];
          const newBest = !prev || time < prev.best;
          const nextUnlocked = s.level + 1 < LEVELS.length && s.unlocked < s.level + 2;
          return {
            screen: "escaped",
            unlocked: Math.max(s.unlocked, Math.min(LEVELS.length, s.level + 2)),
            records: { ...s.records, [lvl.id]: { stars: Math.max(prev?.stars ?? 0, stars), best: newBest ? Math.round(time) : prev.best } },
            result: { level: s.level, time, maxSuspicion, stars, starTime, starStealth, newBest, nextUnlocked },
          };
        }),
      updateSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
      resetProgress: () => set({ ...DEFAULTS, settings: DEFAULT_SETTINGS }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s): Persisted => ({ unlocked: s.unlocked, records: s.records, settings: s.settings }),
      merge: (persisted, current) => {
        const p = (persisted && typeof persisted === "object" ? persisted : {}) as Partial<Persisted>;
        const records: Record<number, LevelRecord> = {};
        if (p.records && typeof p.records === "object") {
          for (const [k, v] of Object.entries(p.records)) {
            const r = v as LevelRecord;
            if (r && typeof r.stars === "number" && typeof r.best === "number") records[Number(k)] = { stars: Math.min(3, Math.max(0, r.stars)), best: r.best };
          }
        }
        const unlocked = typeof p.unlocked === "number" ? Math.min(LEVELS.length, Math.max(1, Math.floor(p.unlocked))) : 1;
        return { ...current, unlocked, records, settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) }, hydrated: true };
      },
      onRehydrateStorage: () => () => {
        useGameStore.setState({ hydrated: true });
      },
    },
  ),
);
