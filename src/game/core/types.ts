export type Phase = "menu" | "intro" | "play" | "busted" | "crawl" | "escaped";
export type Screen = "menu" | "levels" | "playing" | "paused" | "busted" | "escaped";
export type QualityLevel = "low" | "medium" | "high";
export type QualitySetting = "auto" | QualityLevel;
export interface Settings {
  sfx: boolean;
  music: boolean;
  sfxVolume: number;
  musicVolume: number;
  quality: QualitySetting;
  hints: boolean;
}
export type GuardState = "patrol" | "peek" | "alert";
