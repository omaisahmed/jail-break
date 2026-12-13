"use client";

import { Home, Play, RotateCcw, Star } from "lucide-react";
import GameButton from "@/components/ui/GameButton";
import { LEVELS } from "@/data/levels";
import { useGameStore } from "@/store/gameStore";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function EscapeScreen() {
  const r = useGameStore((s) => s.result);
  const level = useGameStore((s) => s.level);
  const startLevel = useGameStore((s) => s.startLevel);
  const restart = useGameStore((s) => s.restart);
  const setScreen = useGameStore((s) => s.setScreen);
  if (!r) return null;
  const hasNext = level + 1 < LEVELS.length;
  const lvl = LEVELS[level];
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center bg-black/35 p-3" data-testid="escaped">
      <div className="br-panel br-pop w-full max-w-sm p-5 text-center short:p-3">
        <h2 className="br-title text-5xl text-[#25b06a] short:text-3xl">YOU ESCAPED!</h2>
        <div className="my-2 flex justify-center gap-1 short:my-1">
          {[0, 1, 2].map((i) => (
            <Star key={i} size={44} className={`short:h-8 short:w-8 ${r.stars > i ? "fill-[#ffb21f] text-[#ffb21f]" : "text-br-ink/25"}`} />
          ))}
        </div>
        <ul className="mb-3 space-y-0.5 text-left text-sm short:mb-2 short:text-xs">
          <li>★ Escaped</li>
          <li className={r.starTime ? "" : "opacity-50"}>{r.starTime ? "★" : "☆"} Under {fmt(lvl.par)} — you took {fmt(r.time)}</li>
          <li className={r.starStealth ? "" : "opacity-50"}>{r.starStealth ? "★" : "☆"} Stealthy (suspicion stayed below 50%)</li>
          {r.newBest && <li className="text-[#d77a00]">New best time!</li>}
        </ul>
        <div className="flex flex-col gap-2 short:flex-row">
          {hasNext && (
            <GameButton variant="play" className="flex-1" icon={<Play size={20} fill="currentColor" />} onClick={() => startLevel(level + 1)} data-testid="next-level">Next level</GameButton>
          )}
          <GameButton variant="blue" className="flex-1" icon={<RotateCcw size={20} />} onClick={() => restart()} data-testid="replay">Replay</GameButton>
          <GameButton variant="dark" className="flex-1" icon={<Home size={20} />} onClick={() => setScreen("menu")} data-testid="escaped-menu">Menu</GameButton>
        </div>
      </div>
    </div>
  );
}
