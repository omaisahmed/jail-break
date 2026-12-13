"use client";

import { Home, RotateCcw } from "lucide-react";
import GameButton from "@/components/ui/GameButton";
import { useGameStore } from "@/store/gameStore";

export default function BustedScreen() {
  const restart = useGameStore((s) => s.restart);
  const setScreen = useGameStore((s) => s.setScreen);
  const by = useGameStore((s) => s.bustedBy);
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center bg-[#5a0a0a]/60 p-3" data-testid="busted">
      <div className="br-panel br-pop w-full max-w-sm p-5 text-center short:p-3">
        <h2 className="br-title text-6xl text-[#ff3b3b] short:text-4xl">BUSTED!</h2>
        <p className="mb-4 mt-1 text-base opacity-80 short:mb-2 short:text-sm">
          {by === "camera" ? "The security camera spotted you." : "A guard caught you."} Back to the cell…
        </p>
        <div className="flex flex-col gap-2 short:flex-row">
          <GameButton variant="play" className="flex-1" icon={<RotateCcw size={20} />} onClick={() => restart()} data-testid="retry">Try again</GameButton>
          <GameButton variant="dark" className="flex-1" icon={<Home size={20} />} onClick={() => setScreen("menu")} data-testid="busted-menu">Menu</GameButton>
        </div>
      </div>
    </div>
  );
}
