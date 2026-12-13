"use client";

import dynamic from "next/dynamic";

function Splash() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#141a2e] to-[#2a3350]">
      <div className="br-title br-bounce text-6xl text-br-yellow sm:text-8xl">Jail Break</div>
      <div className="br-text mt-3 text-sm tracking-[0.35em]">LOADING…</div>
    </div>
  );
}

// The whole game (Three.js, WebGL, localStorage, WebAudio) is client-only.
const GameRoot = dynamic(() => import("./GameRoot"), { ssr: false, loading: () => <Splash /> });

export default function GameLoader() {
  return <GameRoot />;
}
