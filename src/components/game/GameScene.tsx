"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { QUALITY } from "@/data/config";
import { resolveQuality } from "@/game/core/device";
import type { GameManager } from "@/game/core/GameManager";
import { audio } from "@/game/systems/AudioManager";
import { useGameStore } from "@/store/gameStore";

export default function GameScene({ game }: { game: GameManager }) {
  const scene = useThree((s) => s.scene);
  const screen = useGameStore((s) => s.screen);
  const runId = useGameStore((s) => s.runId);
  const settings = useGameStore((s) => s.settings);
  const lastRun = useRef(0);

  useEffect(() => {
    scene.add(game.root);
    return () => {
      scene.remove(game.root);
    };
  }, [scene, game]);

  useEffect(() => {
    audio.configure(settings);
    game.setQuality(QUALITY[resolveQuality(settings.quality)]);
  }, [game, settings]);

  useEffect(() => {
    if (screen === "playing") {
      if (runId !== lastRun.current) {
        lastRun.current = runId;
        game.startRun(useGameStore.getState().level);
      }
      game.paused = false;
    } else if (screen === "paused") {
      game.paused = true;
    } else if (screen === "menu" || screen === "levels") {
      if (game.phase !== "menu" || !game.built) {
        audio.stopMusic();
        game.enterMenu();
      }
    }
  }, [game, screen, runId]);

  useFrame((state, dt) => {
    game.frame(dt, state.camera as THREE.PerspectiveCamera, state.size.width / state.size.height);
    scene.background = game.sky;
    if (!scene.fog) scene.fog = new THREE.Fog(game.sky, 40, 120);
    (scene.fog as THREE.Fog).color.copy(game.sky);
  });

  return null;
}
