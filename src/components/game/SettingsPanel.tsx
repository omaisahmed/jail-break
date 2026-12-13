"use client";

import { X } from "lucide-react";
import GameButton from "@/components/ui/GameButton";
import { DEFAULT_SETTINGS, useGameStore } from "@/store/gameStore";
import { useUiStore } from "@/store/uiStore";
import type { QualitySetting } from "@/game/core/types";
import { fullscreenSupported, toggleFullscreen } from "@/game/core/device";

function Toggle({ on, onChange, label, id }: { on: boolean; onChange: (v: boolean) => void; label: string; id: string }) {
  return (
    <button
      data-testid={id}
      aria-pressed={on}
      onClick={() => onChange(!on)}
      className={`flex items-center justify-between rounded-xl px-3 py-2 text-base short:py-1 ${on ? "bg-br-mint/25" : "bg-br-ink/10"}`}
    >
      <span>{label}</span>
      <span className={`rounded-full px-2 text-sm text-white ${on ? "bg-br-mint" : "bg-br-ink/40"}`}>{on ? "ON" : "OFF"}</span>
    </button>
  );
}

function Slider({ label, value, onChange, id }: { label: string; value: number; onChange: (v: number) => void; id: string }) {
  return (
    <label className="flex items-center gap-3 px-1 text-base short:text-sm">
      <span className="w-24 shrink-0">{label}</span>
      <input
        data-testid={id}
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 flex-1 accent-[#ff5fa2]"
        style={{ touchAction: "pan-x" }}
      />
    </label>
  );
}

/** Sound + game settings, used from the menu and from the pause screen. */
export function SettingsBody() {
  const s = useGameStore((st) => st.settings);
  const update = useGameStore((st) => st.updateSettings);
  const reset = useGameStore((st) => st.resetProgress);
  return (
    <div className="flex flex-col gap-2 short:gap-1">
      <div className="grid grid-cols-2 gap-2">
        <Toggle id="set-sfx" on={s.sfx} onChange={(v) => update({ sfx: v })} label="Sound" />
        <Toggle id="set-music" on={s.music} onChange={(v) => update({ music: v })} label="Music" />
      </div>
      <Slider id="vol-sfx" label="Sound vol" value={s.sfxVolume} onChange={(v) => update({ sfxVolume: v })} />
      <Slider id="vol-music" label="Music vol" value={s.musicVolume} onChange={(v) => update({ musicVolume: v })} />
      <div className="flex items-center gap-2 px-1 text-base short:text-sm">
        <span className="w-24 shrink-0">Quality</span>
        <div className="flex flex-1 gap-1">
          {(["auto", "low", "medium", "high"] as QualitySetting[]).map((q) => (
            <button
              key={q}
              data-testid={`quality-${q}`}
              onClick={() => update({ quality: q })}
              className={`flex-1 rounded-lg py-1 text-xs uppercase ${s.quality === q ? "bg-br-pink text-white" : "bg-br-ink/10"}`}
            >
              {q}
            </button>
          ))}
        </div>
      </div>
      <Toggle id="set-hints" on={s.hints} onChange={(v) => update({ hints: v })} label="Show objectives" />
      <div className="flex gap-2">
        {fullscreenSupported() && (
          <GameButton variant="blue" size="sm" className="flex-1" onClick={() => toggleFullscreen()}>
            Fullscreen
          </GameButton>
        )}
        <GameButton
          variant="dark"
          size="sm"
          className="flex-1"
          data-testid="reset-progress"
          onClick={() => {
            if (window.confirm("Erase all progress?")) {
              reset();
              update({ ...DEFAULT_SETTINGS });
            }
          }}
        >
          Reset progress
        </GameButton>
      </div>
    </div>
  );
}

export default function SettingsPanel() {
  const open = useUiStore((s) => s.settingsOpen);
  const setOpen = useUiStore((s) => s.setSettingsOpen);
  if (!open) return null;
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 grid place-items-center bg-black/40 p-3" data-testid="settings">
      <div className="br-panel br-pop br-scroll max-h-full w-full max-w-md p-4 short:p-3">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="br-title text-3xl text-br-pink short:text-2xl">Settings</h2>
          <GameButton variant="pink" size="icon" aria-label="Close" onClick={() => setOpen(false)} data-testid="settings-close">
            <X size={20} />
          </GameButton>
        </div>
        <SettingsBody />
      </div>
    </div>
  );
}
