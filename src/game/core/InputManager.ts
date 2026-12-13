/** Keyboard + on-screen joystick/buttons merged into one input state. */
class InputManager {
  private keys = new Set<string>();
  joy = { x: 0, y: 0 }; // from the touch joystick, -1..1 (y down = +)
  actionTouch = false;
  private hideQueued = false;
  onPause: (() => void) | null = null;
  enabled = false;
  private attached = false;

  get action() {
    return this.enabled && (this.actionTouch || this.keys.has("KeyE") || this.keys.has("Space") || this.keys.has("Enter"));
  }
  /** movement vector, x right, z toward the corridor (screen down) */
  move(): { x: number; z: number } {
    if (!this.enabled) return { x: 0, z: 0 };
    let x = this.joy.x;
    let z = this.joy.y;
    if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) x -= 1;
    if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) x += 1;
    if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) z -= 1;
    if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) z += 1;
    const l = Math.hypot(x, z);
    if (l > 1) {
      x /= l;
      z /= l;
    }
    return { x, z };
  }
  pressHide() {
    if (this.enabled) this.hideQueued = true;
  }
  takeHide() {
    const h = this.hideQueued;
    this.hideQueued = false;
    return h;
  }
  clear() {
    this.keys.clear();
    this.joy.x = this.joy.y = 0;
    this.actionTouch = false;
    this.hideQueued = false;
  }
  attach(): () => void {
    if (this.attached) return () => {};
    this.attached = true;
    const down = (e: KeyboardEvent) => {
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      if (e.code === "Escape" || e.code === "KeyP") {
        if (!e.repeat) this.onPause?.();
        return;
      }
      if (!e.repeat && ["KeyH", "KeyC", "ShiftLeft", "ShiftRight"].includes(e.code)) this.pressHide();
      this.keys.add(e.code);
    };
    const up = (e: KeyboardEvent) => this.keys.delete(e.code);
    const blur = () => this.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      this.attached = false;
    };
  }
}
export const input = new InputManager();
