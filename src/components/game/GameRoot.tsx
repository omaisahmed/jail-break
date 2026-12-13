"use client";

import "@/game/core/silenceThreeWarnings";

import { useEffect } from "react";
import { audio } from "@/game/systems/AudioManager";
import { input } from "@/game/core/InputManager";
import { isTouchDevice } from "@/game/core/device";
import { useGameStore } from "@/store/gameStore";
import { useUiStore } from "@/store/uiStore";
import BustedScreen from "./BustedScreen";
import EscapeScreen from "./EscapeScreen";
import GameCanvas from "./GameCanvas";
import GameHUD from "./GameHUD";
import LevelSelect from "./LevelSelect";
import MainMenu from "./MainMenu";
import PauseMenu from "./PauseMenu";
import SettingsPanel from "./SettingsPanel";
import TouchControls from "./TouchControls";

export default function GameRoot() {
  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);

  useEffect(() => {
    useUiStore.getState().setTouch(isTouchDevice());
    const detach = input.attach();
    const unlock = () => {
      audio.init();
      audio.configure(useGameStore.getState().settings);
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    const block = (e: Event) => e.preventDefault();
    document.addEventListener("contextmenu", block);
    document.addEventListener("gesturestart", block);
    const onVis = () => {
      if (document.hidden && useGameStore.getState().screen === "playing") useGameStore.getState().setScreen("paused");
    };
    document.addEventListener("visibilitychange", onVis);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    return () => {
      detach();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("gesturestart", block);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    input.onPause = () => {
      const st = useGameStore.getState().screen;
      if (st === "playing") setScreen("paused");
      else if (st === "paused") setScreen("playing");
    };
    return () => {
      input.onPause = null;
    };
  }, [setScreen]);

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0e1322]" data-screen={screen}>
      <GameCanvas />
      {screen === "menu" && <MainMenu />}
      {screen === "levels" && <LevelSelect />}
      {(screen === "playing" || screen === "paused") && (
        <>
          <GameHUD />
          {screen === "playing" && <TouchControls />}
        </>
      )}
      {screen === "paused" && <PauseMenu />}
      {screen === "busted" && <BustedScreen />}
      {screen === "escaped" && <EscapeScreen />}
      <SettingsPanel />
    </div>
  );
}
