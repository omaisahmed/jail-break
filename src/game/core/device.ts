import type { QualityLevel, QualitySetting } from "./types";

export function isTouchDevice() {
  return typeof window !== "undefined" && (window.matchMedia?.("(pointer: coarse)").matches || navigator.maxTouchPoints > 0);
}

/** Picks a render quality from rough device capability unless the player chose one. */
export function resolveQuality(setting: QualitySetting): QualityLevel {
  if (setting !== "auto") return setting;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 4;
  const small = Math.min(screen.width, screen.height) < 900;
  if (isTouchDevice() && small) return cores <= 4 || mem <= 3 ? "low" : "medium";
  return cores >= 8 ? "high" : "medium";
}

export function fullscreenSupported() {
  const d = document as Document & { webkitFullscreenEnabled?: boolean };
  return !!(d.fullscreenEnabled || d.webkitFullscreenEnabled);
}
export function toggleFullscreen() {
  const d = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  if (document.fullscreenElement || d.webkitFullscreenElement) {
    (document.exitFullscreen ?? d.webkitExitFullscreen)?.call(document);
  } else {
    (el.requestFullscreen ?? el.webkitRequestFullscreen)?.call(el);
  }
}
