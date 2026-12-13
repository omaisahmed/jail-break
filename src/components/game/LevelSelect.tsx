"use client";

import { ArrowLeft, Lock, Star } from "lucide-react";
import GameButton from "@/components/ui/GameButton";
import { LEVELS } from "@/data/levels";
import { useGameStore } from "@/store/gameStore";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function LevelSelect() {
  const unlocked = useGameStore((s) => s.unlocked);
  const records = useGameStore((s) => s.records);
  const startLevel = useGameStore((s) => s.startLevel);
  const setScreen = useGameStore((s) => s.setScreen);
  return (
    <div className="absolute inset-0 z-10 flex flex-col bg-black/55 p-4 short:p-2" data-testid="level-select">
      <div className="mb-3 flex items-center gap-3 short:mb-1">
        <GameButton variant="dark" size="icon" aria-label="Back" onClick={() => setScreen("menu")} data-testid="levels-back">
          <ArrowLeft size={20} />
        </GameButton>
        <h2 className="br-title text-4xl text-br-yellow short:text-3xl">Choose a cell</h2>
      </div>
      <div className="br-scroll grid min-h-0 flex-1 grid-cols-1 content-start gap-3 sm:grid-cols-2 short:grid-cols-2 short:gap-2">
        {LEVELS.map((l, i) => {
          const open = i < unlocked;
          const rec = records[l.id];
          return (
            <button
              key={l.id}
              disabled={!open}
              data-testid={`level-${l.id}`}
              onClick={() => startLevel(i)}
              className={`br-panel pointer-events-auto flex items-center gap-3 p-3 text-left short:p-2 ${open ? "" : "opacity-60"}`}
            >
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-br-ink text-3xl text-br-yellow short:h-10 short:w-10 short:text-2xl">
                {open ? l.id : <Lock size={24} />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xl leading-tight short:text-lg">{l.name}</div>
                <div className="truncate text-xs font-bold opacity-70">{l.tagline}</div>
                <div className="mt-1 flex items-center gap-1">
                  {[0, 1, 2].map((s) => (
                    <Star key={s} size={16} className={rec && rec.stars > s ? "fill-[#ffb21f] text-[#ffb21f]" : "text-br-ink/30"} />
                  ))}
                  {rec && <span className="ml-2 text-xs">Best {fmt(rec.best)}</span>}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
