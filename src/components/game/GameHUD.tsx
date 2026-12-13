"use client";

import { Pause } from "lucide-react";
import { LEVELS } from "@/data/levels";
import { useGameStore } from "@/store/gameStore";
import { useHudStore } from "@/store/hudStore";
import { useUiStore } from "@/store/uiStore";

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function GameHUD() {
  const h = useHudStore();
  const level = useGameStore((s) => s.level);
  const hints = useGameStore((s) => s.settings.hints);
  const setScreen = useGameStore((s) => s.setScreen);
  const touch = useUiStore((s) => s.touch);
  const lvl = LEVELS[level];
  const sus = Math.round(h.suspicion * 100);
  return (
    <div className="pointer-events-none absolute inset-0 z-20 p-3 short:p-2" data-testid="hud">
      <div className="flex items-start gap-2">
        <div className="br-chip br-text px-3 py-1 text-sm" data-testid="hud-level">
          {lvl.id}. {lvl.name}
        </div>
        <div className="br-chip br-text px-3 py-1 text-sm tabular-nums" data-testid="hud-time">{fmt(h.time)}</div>
        <div className="ml-auto">
          <button
            className="br-btn pointer-events-auto grid h-10 w-10 place-items-center bg-gradient-to-b from-[#4a5578] to-[#2a3250] text-white short:h-9 short:w-9"
            aria-label="Pause"
            data-testid="pause"
            onClick={() => setScreen("paused")}
          >
            <Pause size={18} />
          </button>
        </div>
      </div>

      <div className="mx-auto mt-2 w-full max-w-md short:mt-1 short:max-w-xs">
        <div className="mb-0.5 flex justify-between text-xs br-text">
          <span className={h.seenBy ? "jb-flash text-[#ff6a6a]" : ""}>{h.seenBy ? "SPOTTED!" : "SUSPICION"}</span>
          <span data-testid="hud-susp">{sus}%</span>
        </div>
        <div className="jb-bar"><i style={{ width: `${sus}%`, background: sus > 66 ? "#ff3b3b" : sus > 33 ? "#ffb21f" : "#3fd08a" }} /></div>
        {h.hasSpoon && (
          <>
            <div className="mb-0.5 mt-1.5 flex justify-between text-xs br-text">
              <span className={h.noisy ? "jb-flash text-[#ffb21f]" : ""}>{h.noisy ? "NOISY – a guard can hear you" : "TUNNEL"}</span>
              <span data-testid="hud-dig">{Math.round(h.dig * 100)}%</span>
            </div>
            <div className="jb-bar"><i style={{ width: `${h.dig * 100}%`, background: "#b98550" }} /></div>
          </>
        )}
      </div>

      {hints && h.objective && (
        <div className="br-text mx-auto mt-2 max-w-md text-center text-base short:mt-1 short:text-sm" data-testid="hud-objective">
          ➜ {h.objective}
        </div>
      )}

      {/* guard radar along the bottom */}
      <div className="absolute inset-x-3 bottom-44 sm:bottom-6 short:bottom-3 short:inset-x-[26%]">
        <div className="relative mx-auto h-3 max-w-md rounded-full bg-black/45">
          <div className="absolute left-1/2 top-1/2 h-4 w-0.5 -translate-y-1/2 bg-white/60" />
          {h.guards.map((g, i) => (
            <div
              key={i}
              className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white ${g.state === "alert" ? "bg-[#ff4d4d]" : g.state === "peek" ? "bg-[#ffb21f]" : "bg-[#4d8dff]"}`}
              style={{ left: `${50 + (g.x / 14) * 50}%` }}
              data-testid="radar-guard"
            />
          ))}
        </div>
        <div className="br-text mt-0.5 text-center text-[10px] tracking-widest opacity-80">GUARD RADAR</div>
      </div>

      {h.prompt && !touch && (
        <div className="br-chip br-text absolute bottom-16 left-1/2 -translate-x-1/2 px-4 py-1.5 text-sm" data-testid="hud-prompt">{h.prompt}</div>
      )}
      {h.prompt && touch && (
        <div className="br-chip br-text absolute left-1/2 top-24 -translate-x-1/2 px-4 py-1 text-sm short:top-16" data-testid="hud-prompt">{h.prompt}</div>
      )}
      {!touch && (
        <div className="br-text absolute bottom-2 left-1/2 hidden -translate-x-1/2 text-[11px] opacity-80 sm:block">
          WASD move · E / Space hold = action · H hide · Esc pause
        </div>
      )}
    </div>
  );
}
