"use client";

import { Maximize2, Play, Settings, Layers } from "lucide-react";
import GameButton from "@/components/ui/GameButton";
import { fullscreenSupported, toggleFullscreen } from "@/game/core/device";
import { audio } from "@/game/systems/AudioManager";
import { useGameStore } from "@/store/gameStore";
import { useUiStore } from "@/store/uiStore";

export default function MainMenu() {
  const unlocked = useGameStore((s) => s.unlocked);
  const records = useGameStore((s) => s.records);
  const setScreen = useGameStore((s) => s.setScreen);
  const startLevel = useGameStore((s) => s.startLevel);
  const setSettingsOpen = useUiStore((s) => s.setSettingsOpen);
  const stars = Object.values(records).reduce((a, r) => a + r.stars, 0);
  const next = Math.min(unlocked, 4) - 1;
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-between p-4 short:p-2" data-testid="main-menu-screen">
      <div className="flex w-full justify-end gap-2">
        <div className="br-chip br-text mr-auto px-3 py-1 text-sm" data-testid="star-total">★ {stars} / 12</div>
        {fullscreenSupported() && (
          <div className="hidden sm:block">
            <GameButton variant="dark" size="icon" aria-label="Fullscreen" onClick={() => toggleFullscreen()}>
              <Maximize2 size={18} />
            </GameButton>
          </div>
        )}
        <GameButton variant="dark" size="icon" aria-label="Settings" onClick={() => setSettingsOpen(true)} data-testid="open-settings">
          <Settings size={18} />
        </GameButton>
      </div>
      <div className="text-center">
        <div className="br-title text-6xl text-br-yellow short:text-4xl sm:text-8xl" data-testid="logo">
          Jail <span className="text-br-pink">Break</span>
        </div>
        <div className="br-text mt-1 text-sm tracking-[0.3em] short:text-xs">DIG · HIDE · ESCAPE</div>
      </div>
      <div className="flex w-full max-w-xs flex-col gap-2.5 pb-2 short:flex-row short:max-w-md short:gap-2">
        <GameButton
          variant="play"
          size="lg"
          className="br-pulse flex-1"
          icon={<Play size={26} fill="currentColor" />}
          onClick={() => {
            audio.init();
            startLevel(next);
          }}
          data-testid="play"
        >
          {unlocked > 1 || stars > 0 ? "Continue" : "Play"}
        </GameButton>
        <GameButton variant="blue" icon={<Layers size={20} />} onClick={() => setScreen("levels")} data-testid="levels" className="short:flex-1">
          Levels
        </GameButton>
      </div>
    </div>
  );
}
