"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { audio } from "@/game/systems/AudioManager";

type Variant = "play" | "blue" | "pink" | "green" | "white" | "dark";

const VARIANT: Record<Variant, string> = {
  play: "bg-gradient-to-b from-[#ffe66b] to-[#ffb300] text-br-ink",
  blue: "bg-gradient-to-b from-[#6aa6ff] to-[#2f63d0] text-white",
  pink: "bg-gradient-to-b from-[#ff9a4a] to-[#e0600a] text-white",
  green: "bg-gradient-to-b from-[#5fe8b8] to-[#1fb985] text-white",
  white: "bg-gradient-to-b from-white to-[#e6ecf7] text-br-ink",
  dark: "bg-gradient-to-b from-[#4a5578] to-[#2a3250] text-white",
};
const SIZE = {
  sm: "px-3 py-1.5 text-sm gap-1.5",
  md: "px-5 py-2.5 text-lg gap-2",
  lg: "px-9 py-3.5 text-3xl gap-3 short:py-2 short:text-2xl",
  icon: "h-11 w-11 short:h-9 short:w-9 justify-center",
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: keyof typeof SIZE;
  icon?: ReactNode;
  silent?: boolean;
}

export default function GameButton({ variant = "blue", size = "md", icon, silent, className = "", children, onClick, ...rest }: Props) {
  return (
    <button
      {...rest}
      onClick={(e) => {
        if (!silent && !rest.disabled) audio.click();
        onClick?.(e);
      }}
      className={`br-btn pointer-events-auto inline-flex select-none items-center justify-center whitespace-nowrap ${VARIANT[variant]} ${SIZE[size]} ${className}`}
    >
      {icon}
      {children}
    </button>
  );
}
