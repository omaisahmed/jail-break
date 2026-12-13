"use client";

import { useRef } from "react";
import { Hand, EyeOff } from "lucide-react";
import { input } from "@/game/core/InputManager";
import { useHudStore } from "@/store/hudStore";
import { useUiStore } from "@/store/uiStore";

const R = 56;

function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const id = useRef<number | null>(null);
  const set = (e: React.PointerEvent) => {
    const b = base.current!.getBoundingClientRect();
    let dx = e.clientX - (b.left + b.width / 2);
    let dy = e.clientY - (b.top + b.height / 2);
    const l = Math.hypot(dx, dy);
    if (l > R) {
      dx = (dx / l) * R;
      dy = (dy / l) * R;
    }
    knob.current!.style.transform = `translate(${dx}px, ${dy}px)`;
    input.joy.x = Math.abs(dx) < 8 ? 0 : dx / R;
    input.joy.y = Math.abs(dy) < 8 ? 0 : dy / R;
  };
  const end = () => {
    id.current = null;
    input.joy.x = input.joy.y = 0;
    if (knob.current) knob.current.style.transform = "translate(0,0)";
  };
  return (
    <div
      ref={base}
      data-testid="joystick"
      className="pointer-events-auto absolute bottom-6 left-6 grid h-36 w-36 touch-none place-items-center rounded-full border-4 border-white/50 bg-black/30 short:bottom-3 short:left-4 short:h-28 short:w-28"
      onPointerDown={(e) => {
        id.current = e.pointerId;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        set(e);
      }}
      onPointerMove={(e) => id.current === e.pointerId && set(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div ref={knob} className="h-16 w-16 rounded-full border-4 border-white bg-white/50 short:h-12 short:w-12" />
    </div>
  );
}

export default function TouchControls() {
  const touch = useUiStore((s) => s.touch);
  const hidden = useHudStore((s) => s.hidden);
  if (!touch) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20" data-testid="touch-controls">
      <Joystick />
      <div className="absolute bottom-6 right-6 flex items-end gap-4 short:bottom-3 short:right-4">
        <button
          data-testid="btn-hide"
          className="br-btn pointer-events-auto grid h-20 w-20 place-items-center bg-gradient-to-b from-[#6aa6ff] to-[#2f63d0] text-white short:h-16 short:w-16"
          onPointerDown={(e) => {
            e.preventDefault();
            input.pressHide();
          }}
        >
          <span className="flex flex-col items-center text-[11px] leading-none"><EyeOff size={26} />{hidden ? "OUT" : "HIDE"}</span>
        </button>
        <button
          data-testid="btn-action"
          className="br-btn pointer-events-auto grid h-28 w-28 touch-none place-items-center bg-gradient-to-b from-[#ffd04a] to-[#f08a00] text-[#151a2c] short:h-20 short:w-20"
          onPointerDown={(e) => {
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            input.actionTouch = true;
          }}
          onPointerUp={() => (input.actionTouch = false)}
          onPointerCancel={() => (input.actionTouch = false)}
        >
          <span className="flex flex-col items-center text-xs leading-none"><Hand size={34} />HOLD</span>
        </button>
      </div>
    </div>
  );
}
