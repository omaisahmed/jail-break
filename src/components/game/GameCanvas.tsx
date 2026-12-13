"use client";

import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { QUALITY } from "@/data/config";
import { resolveQuality } from "@/game/core/device";
import { GameManager } from "@/game/core/GameManager";
import { useGameStore } from "@/store/gameStore";
import GameScene from "./GameScene";

export default function GameCanvas() {
  const [game] = useState(() => new GameManager());
  const quality = useGameStore((s) => resolveQuality(s.settings.quality));
  const q = QUALITY[quality];

  useEffect(() => {
    window.__jailBreak = game;
    return () => {
      delete window.__jailBreak;
    };
  }, [game]);

  return (
    <Canvas
      key={quality}
      dpr={[1, q.dpr]}
      gl={{ antialias: q.antialias, powerPreference: "high-performance" }}
      camera={{ fov: 48, near: 0.1, far: 250, position: [0, 12, 12] }}
      className="absolute inset-0 touch-none"
    >
      <GameScene game={game} />
    </Canvas>
  );
}

declare global {
  interface Window {
    __jailBreak?: GameManager;
  }
}
