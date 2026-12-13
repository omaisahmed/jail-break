import { create } from "zustand";

interface UiState {
  settingsOpen: boolean;
  touch: boolean;
  setSettingsOpen: (o: boolean) => void;
  setTouch: (t: boolean) => void;
}
export const useUiStore = create<UiState>((set) => ({
  settingsOpen: false,
  touch: false,
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setTouch: (touch) => set({ touch }),
}));
