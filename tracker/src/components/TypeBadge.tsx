"use client";

import { TYPE_COLORS } from "@/lib/pokeapi";

interface Props {
  type: string;
  small?: boolean;
}

export function TypeBadge({ type, small = false }: Props) {
  const color = TYPE_COLORS[type.toLowerCase()] ?? { bg: "#888", text: "#fff" };
  return (
    <span
      className={`inline-block rounded font-bold uppercase tracking-wider ${small ? "text-[9px] px-1.5 py-0.5" : "text-[11px] px-2 py-0.5"}`}
      style={{ backgroundColor: color.bg, color: color.text }}
    >
      {type}
    </span>
  );
}
