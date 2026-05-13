"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { TypeBadge } from "./TypeBadge";
import { HPBar } from "./HPBar";
import { fetchSpeciesInfo, fetchMoveInfo, getHgssSprite, type SpeciesInfo, type MoveInfo } from "@/lib/pokeapi";
import { useTeamContext } from "@/contexts/TeamContext";
import type { Pokemon } from "@/types/hgss";

// ── Nature table ──────────────────────────────────────────────────────────────
const NATURES = [
  { name: "Hardy",   up: null,  dn: null  },
  { name: "Lonely",  up: "atk", dn: "def" },
  { name: "Brave",   up: "atk", dn: "spe" },
  { name: "Adamant", up: "atk", dn: "spa" },
  { name: "Naughty", up: "atk", dn: "spd" },
  { name: "Bold",    up: "def", dn: "atk" },
  { name: "Docile",  up: null,  dn: null  },
  { name: "Relaxed", up: "def", dn: "spe" },
  { name: "Impish",  up: "def", dn: "spa" },
  { name: "Lax",     up: "def", dn: "spd" },
  { name: "Timid",   up: "spe", dn: "atk" },
  { name: "Hasty",   up: "spe", dn: "def" },
  { name: "Serious", up: null,  dn: null  },
  { name: "Jolly",   up: "spe", dn: "spa" },
  { name: "Naive",   up: "spe", dn: "spd" },
  { name: "Modest",  up: "spa", dn: "atk" },
  { name: "Mild",    up: "spa", dn: "def" },
  { name: "Quiet",   up: "spa", dn: "spe" },
  { name: "Bashful", up: null,  dn: null  },
  { name: "Rash",    up: "spa", dn: "spd" },
  { name: "Calm",    up: "spd", dn: "atk" },
  { name: "Gentle",  up: "spd", dn: "def" },
  { name: "Sassy",   up: "spd", dn: "spe" },
  { name: "Careful", up: "spd", dn: "spa" },
  { name: "Quirky",  up: null,  dn: null  },
] as const;

const STAT_LABELS: Record<string, string> = {
  hp: "HP", atk: "Atk", def: "Def", spe: "Spe", spa: "SpA", spd: "SpD",
};
const STAT_KEYS = ["hp", "atk", "def", "spe", "spa", "spd"] as const;

function ivColor(iv: number): string {
  if (iv === 31) return "#4fc3f7";
  if (iv >= 25)  return "#81c784";
  if (iv >= 15)  return "#fff176";
  return "#ef9a9a";
}

// ── Damage class pill ─────────────────────────────────────────────────────────
function DamageIcon({ cls }: { cls: string }) {
  const s = cls === "physical" ? { label: "PHY", bg: "#c03028" }
          : cls === "special"  ? { label: "SPC", bg: "#5068a8" }
          :                      { label: "STS", bg: "#6a6a6a" };
  return (
    <span
      className="inline-block text-[8px] font-bold px-1 py-px rounded leading-none shrink-0"
      style={{ background: s.bg, color: "#fff" }}
    >
      {s.label}
    </span>
  );
}

// ── Stat row ──────────────────────────────────────────────────────────────────
function StatRow({
  label, value, iv, ev, boosted, nerfed, maxStat,
}: {
  label: string; value: number; iv: number; ev: number;
  boosted: boolean; nerfed: boolean; maxStat: number;
}) {
  const pct = maxStat > 0 ? Math.min((value / maxStat) * 100, 100) : 0;
  const barColor   = boosted ? "#ef5350" : nerfed ? "#42a5f5" : "#4fc3f7";
  const labelColor = boosted ? "#ef5350" : nerfed ? "#42a5f5" : "#9e9e9e";
  return (
    <div className="flex items-center gap-1 text-[10px]">
      <span className="w-7 text-right font-bold shrink-0" style={{ color: labelColor }}>{label}</span>
      <span className="w-6 text-right font-mono text-gray-200 shrink-0">{value}</span>
      <div className="flex-1 h-1.5 bg-[#1a1a3e] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
      <span className="w-5 text-right font-mono text-[9px] shrink-0" style={{ color: ivColor(iv) }}>{iv}</span>
      <span className="w-5 text-right font-mono text-[9px] text-gray-600 shrink-0">{ev > 0 ? ev : "·"}</span>
    </div>
  );
}

// ── Move row ──────────────────────────────────────────────────────────────────
function MoveRow({ moveId }: { moveId: number }) {
  const [info, setInfo] = useState<MoveInfo | null>(null);

  useEffect(() => {
    if (moveId > 0) fetchMoveInfo(moveId).then(setInfo).catch(() => null);
  }, [moveId]);

  return (
    <div className="flex items-center gap-1 min-w-0">
      {info
        ? <TypeBadge type={info.type} small />
        : <span className="inline-block w-10 h-3.5 bg-[#2a2a5e] rounded animate-pulse shrink-0" />
      }
      {info && <DamageIcon cls={info.damageClass} />}
      <span className="text-[10px] text-gray-200 flex-1 truncate">
        {info?.displayName ?? `#${moveId}`}
      </span>
      <span className="text-[9px] text-gray-500 font-mono shrink-0">
        {info ? (info.power != null ? `${info.power}` : "—") : ""}
      </span>
      <span className="text-[9px] text-gray-600 font-mono shrink-0 ml-0.5">
        {info ? `${info.pp}pp` : ""}
      </span>
    </div>
  );
}

// ── Main card ─────────────────────────────────────────────────────────────────
interface Props {
  pokemon: Pokemon;
  size?: "sm" | "md" | "lg";
  showMoves?: boolean;
  graveyard?: boolean;
}

export function PokemonCard({ pokemon, size = "md", showMoves = false, graveyard = false }: Props) {
  const [info, setInfo] = useState<SpeciesInfo | null>(null);
  const teamCtx = useTeamContext();

  useEffect(() => {
    if (pokemon.species > 0 && pokemon.species <= 493) {
      fetchSpeciesInfo(pokemon.species).then(setInfo).catch(() => null);
    }
  }, [pokemon.species]);

  const displayName = info?.displayName ?? pokemon.name;
  const types       = info?.types ?? pokemon.types;
  const spriteUrl   = info?.sprite ?? getHgssSprite(pokemon.species);
  const nature      = NATURES[pokemon.nature ?? 0] ?? NATURES[0];
  const fainted     = pokemon.hp === 0 && pokemon.maxHp > 0;
  const bgColor     = info?.color ? colorToBg[info.color] ?? "bg-[#1e2a3e]" : "bg-[#1e2a3e]";
  const maxStat     = teamCtx?.maxStat ?? 400;

  // ── sm / md ───────────────────────────────────────────────────────────────
  if (size !== "lg") {
    const imgSize = size === "sm" ? 48 : 72;
    return (
      <div className={`relative p-2 rounded-xl border border-[#2a2a5e] ${bgColor} flex items-center gap-2
        ${graveyard ? "opacity-60 grayscale" : "hover:border-[#4fc3f7] transition-colors"}`}
      >
        {graveyard && <div className="absolute top-1 right-1 text-red-400 text-[10px] font-bold">✝</div>}
        <div className="shrink-0" style={{ width: imgSize, height: imgSize }}>
          <Image src={spriteUrl} alt={displayName} width={imgSize} height={imgSize}
            className={`object-contain ${fainted ? "grayscale opacity-40" : ""}`}
            style={{ imageRendering: "pixelated" }} unoptimized />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-bold text-xs truncate">
            {pokemon.nickname !== displayName ? pokemon.nickname : displayName}
          </div>
          <div className="text-[10px] text-[#4fc3f7] font-mono">Lv.{pokemon.level}</div>
          <div className="flex gap-0.5 mt-0.5 flex-wrap">
            {types.map(t => <TypeBadge key={t} type={t} small />)}
          </div>
          {pokemon.maxHp > 0 && <div className="mt-1"><HPBar hp={pokemon.hp} maxHp={pokemon.maxHp} /></div>}
        </div>
      </div>
    );
  }

  // ── lg: three-column layout ───────────────────────────────────────────────
  //   col 1 (80px):  sprite + HP bar
  //   col 2 (flex):  name / level / types / moves
  //   col 3 (160px): nature (top-right) + stats
  return (
    <div className={`relative p-3 rounded-2xl border border-[#2a2a5e] ${bgColor}
      ${graveyard ? "opacity-60 grayscale" : "hover:border-[#4fc3f7] transition-colors"}`}
    >
      {graveyard && <div className="absolute top-2 right-2 text-red-400 text-xs font-bold">✝</div>}

      <div className="flex gap-2.5">

        {/* ── Col 1: sprite + HP bar ── */}
        <div className="shrink-0 flex flex-col items-center gap-1.5" style={{ width: 96 }}>
          <Image
            src={spriteUrl} alt={displayName}
            width={96} height={96}
            className={`object-contain ${fainted ? "grayscale opacity-40" : ""}`}
            style={{ imageRendering: "pixelated" }}
            unoptimized
          />
          {pokemon.maxHp > 0 && (
            <div className="w-full">
              <HPBar hp={pokemon.hp} maxHp={pokemon.maxHp} showNumbers />
            </div>
          )}
        </div>

        {/* ── Col 2: name / level / types / moves ── */}
        <div className="flex-1 min-w-0 flex flex-col gap-1">

          {/* Name */}
          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="font-bold text-sm leading-tight">
              {pokemon.nickname !== displayName ? pokemon.nickname : displayName}
            </span>
            {pokemon.nickname !== displayName && (
              <span className="text-[10px] text-gray-400 italic">{displayName}</span>
            )}
          </div>

          {/* Level + gender + types */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] text-[#4fc3f7] font-mono">Lv.{pokemon.level}</span>
            {pokemon.gender !== "N" && (
              <span className={`text-[11px] ${pokemon.gender === "M" ? "text-blue-400" : "text-pink-400"}`}>
                {pokemon.gender === "M" ? "♂" : "♀"}
              </span>
            )}
            {types.map(t => <TypeBadge key={t} type={t} small />)}
          </div>

          {/* Location */}
          {pokemon.caughtLocation && (
            <div className="text-[9px] text-gray-600 truncate">📍 {pokemon.caughtLocation}</div>
          )}

          {/* Moves */}
          {showMoves && pokemon.moves.length > 0 && (
            <div className="flex flex-col gap-0.5 mt-0.5">
              {pokemon.moves.map(id => <MoveRow key={id} moveId={id} />)}
            </div>
          )}
        </div>

        {/* ── Col 3: nature (top-right) + stats ── */}
        <div className="shrink-0 flex flex-col gap-1" style={{ width: 200 }}>

          {/* Nature — right-aligned at the top */}
          <div className="text-right">
            <span
              className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#12122a] cursor-help leading-none inline-block"
              title={nature.up
                ? `${nature.name}: +${STAT_LABELS[nature.up]} / −${STAT_LABELS[nature.dn!]}`
                : `${nature.name}: neutral`}
            >
              <span className="text-gray-300">{nature.name}</span>
              {nature.up && (
                <>
                  <span className="text-red-400 ml-1">↑{STAT_LABELS[nature.up]}</span>
                  <span className="text-blue-400"> ↓{STAT_LABELS[nature.dn!]}</span>
                </>
              )}
            </span>
          </div>

          {/* Stats */}
          <div className="flex flex-col gap-px">
            <div className="flex justify-end mb-0.5">
              <span className="text-[8px] text-gray-700 font-mono">IV / EV</span>
            </div>
            {STAT_KEYS.map(k => (
              <StatRow
                key={k}
                label={STAT_LABELS[k]}
                value={pokemon.stats?.[k] ?? 0}
                iv={pokemon.ivs?.[k] ?? 0}
                ev={pokemon.evs?.[k] ?? 0}
                boosted={nature.up === k}
                nerfed={nature.dn === k}
                maxStat={maxStat}
              />
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

const colorToBg: Record<string, string> = {
  red:    "bg-[#2e1a1a]",
  blue:   "bg-[#1a1e2e]",
  yellow: "bg-[#2e2a1a]",
  green:  "bg-[#1a2e1a]",
  black:  "bg-[#1a1a1a]",
  brown:  "bg-[#2e231a]",
  purple: "bg-[#221a2e]",
  gray:   "bg-[#1e1e1e]",
  white:  "bg-[#2a2a3e]",
  pink:   "bg-[#2e1a26]",
};
