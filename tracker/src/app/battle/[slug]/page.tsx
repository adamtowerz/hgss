"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { TypeBadge } from "@/components/TypeBadge";
import { fetchSpeciesInfo, fetchMoveInfo, getHgssSprite, type SpeciesInfo, type MoveInfo } from "@/lib/pokeapi";
import { BATTLES_BY_SLUG, type BattleEntry, type TrainerMon } from "@/lib/hgssData";

// ── Util ──────────────────────────────────────────────────────────────────────
const KIND_COLOR: Record<string, string> = {
  gym:      "#4fc3f7",
  e4:       "#ce93d8",
  champion: "#ffd54f",
  rival:    "#ef5350",
  rocket:   "#f44336",
  story:    "#81c784",
  red:      "#ff7043",
};

// ── Stat labels & order ────────────────────────────────────────────────────────
const BASE_STAT_KEYS = ["hp", "atk", "def", "spa", "spd", "spe"] as const;
const BASE_STAT_LABELS: Record<string, string> = {
  hp: "HP", atk: "Atk", def: "Def", spa: "SpA", spd: "SpD", spe: "Spe",
};
const MAX_BASE_STAT = 255;

function BaseStatRow({ label, value }: { label: string; value: number }) {
  const pct = Math.min((value / MAX_BASE_STAT) * 100, 100);
  const barColor = value >= 100 ? "#81c784" : value >= 70 ? "#4fc3f7" : value >= 50 ? "#fff176" : "#ef9a9a";
  return (
    <div className="flex items-center gap-1 text-[10px]">
      <span className="w-7 text-right font-bold shrink-0 text-gray-400">{label}</span>
      <span className="w-6 text-right font-mono text-gray-200 shrink-0">{value}</span>
      <div className="flex-1 h-1.5 bg-[#1a1a3e] rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: barColor }} />
      </div>
    </div>
  );
}

// ── Trainer mon card ──────────────────────────────────────────────────────────
function MonCard({ mon }: { mon: TrainerMon }) {
  const [info, setInfo] = useState<SpeciesInfo | null>(null);
  const [moves, setMoves] = useState<(MoveInfo | null)[]>([]);

  useEffect(() => {
    fetchSpeciesInfo(mon.species).then(setInfo).catch(() => null);
  }, [mon.species]);

  useEffect(() => {
    if (!mon.moves?.length) return;
    Promise.all(mon.moves.map(id => fetchMoveInfo(id).catch(() => null)))
      .then(setMoves);
  }, [mon.moves]);

  const name   = info?.displayName ?? `#${mon.species}`;
  const types  = info?.types ?? [];
  const sprite = info?.sprite ?? getHgssSprite(mon.species);
  const bs     = info?.baseStats;

  return (
    <div className="bg-[#12122a] border border-[#2a2a5e] rounded-xl p-3 flex gap-3">
      {/* Left: sprite + level */}
      <div className="shrink-0 flex flex-col items-center gap-1">
        <Image
          src={sprite} alt={name}
          width={72} height={72}
          className="object-contain"
          style={{ imageRendering: "pixelated" }}
          unoptimized
        />
        <span className="text-[10px] text-[#4fc3f7] font-mono">Lv.{mon.level}</span>
      </div>

      {/* Right: name / types / moves / stats */}
      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div>
          <div className="font-bold text-sm">{name}</div>
          <div className="flex gap-1 mt-0.5 flex-wrap">
            {types.map(t => <TypeBadge key={t} type={t} small />)}
          </div>
        </div>

        {/* Moves */}
        {mon.moves && mon.moves.length > 0 && (
          <div className="flex flex-col gap-0.5 pt-1 border-t border-[#2a2a5e]">
            {mon.moves.map((id, i) => {
              const m = moves[i];
              return (
                <div key={id} className="flex items-center gap-1.5 text-[10px]">
                  {m ? <TypeBadge type={m.type} small /> : <span className="w-10 h-3.5 bg-[#2a2a5e] rounded animate-pulse inline-block" />}
                  <span className="flex-1 text-gray-300">{m?.displayName ?? `#${id}`}</span>
                  <span className="text-gray-600 font-mono">{m?.power != null ? `${m.power}BP` : "—"}</span>
                  <span className="text-gray-700 font-mono">{m ? `${m.pp}pp` : ""}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Base stats */}
        {bs && (
          <div className="flex flex-col gap-px pt-1 border-t border-[#2a2a5e]">
            {BASE_STAT_KEYS.map(k => (
              <BaseStatRow key={k} label={BASE_STAT_LABELS[k]} value={bs[k]} />
            ))}
          </div>
        )}

        {/* Loading skeleton for stats */}
        {!bs && (
          <div className="flex flex-col gap-px pt-1 border-t border-[#2a2a5e]">
            {BASE_STAT_KEYS.map(k => (
              <div key={k} className="flex items-center gap-1">
                <span className="w-7 h-2.5 bg-[#2a2a5e] rounded animate-pulse" />
                <span className="w-6 h-2.5 bg-[#2a2a5e] rounded animate-pulse" />
                <span className="flex-1 h-1.5 bg-[#2a2a5e] rounded animate-pulse" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
interface ApiResponse {
  meta: BattleEntry | null;
  trainer: { party: TrainerMon[] } | null;
}

export default function BattlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData]     = useState<ApiResponse | null>(null);
  const [error, setError]   = useState<string | null>(null);

  // Use static metadata from the client bundle while API loads
  const meta = BATTLES_BY_SLUG[slug];

  useEffect(() => {
    if (!meta) return;
    fetch(`/api/trainer/${meta.id}`)
      .then(r => r.json())
      .then(setData)
      .catch(e => setError(String(e)));
  }, [meta]);

  if (!meta) return (
    <div className="flex items-center justify-center h-screen text-gray-500">
      Unknown battle: {slug}
    </div>
  );

  const party   = data?.trainer?.party ?? [];
  const kindColor = KIND_COLOR[meta.kind] ?? "#4fc3f7";
  const romMissing = data && !data.trainer;

  return (
    <div className="min-h-screen bg-[#0d0d1a] text-white">
      {/* Header */}
      <div className="bg-[#12122a] border-b border-[#2a2a5e] px-6 py-4 flex items-center gap-4">
        <Link href="/" className="text-gray-500 hover:text-white text-sm transition-colors">
          ← Back
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold">{meta.name}</h1>
            <span
              className="text-[10px] font-bold uppercase px-2 py-0.5 rounded"
              style={{ background: kindColor + "22", color: kindColor }}
            >
              {meta.title}
            </span>
            <div className="flex gap-1">
              {meta.types.map(t => <TypeBadge key={t} type={t} />)}
            </div>
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">
            {meta.location} · Ace Lv.{meta.aceLevel}
          </div>
        </div>
      </div>

      <div className="p-6 max-w-lg mx-auto">
        {/* ROM missing warning */}
        {romMissing && (
          <div className="mb-4 bg-yellow-900/30 border border-yellow-700/50 rounded-xl p-3 text-[11px] text-yellow-300">
            ROM not found — set <code className="bg-black/30 px-1 rounded">HGSS_ROM_PATH</code> in{" "}
            <code className="bg-black/30 px-1 rounded">.env.local</code> to load live trainer data.
          </div>
        )}

        {/* Team grid */}
        {party.length > 0 ? (
          <div className="flex flex-col gap-3 max-w-lg">
            {party.map((mon, i) => <MonCard key={i} mon={mon} />)}
          </div>
        ) : data && !romMissing ? (
          <p className="text-gray-500 text-sm">No party data in ROM for this trainer.</p>
        ) : !data && !error ? (
          <div className="flex flex-col gap-3 max-w-lg">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-[#12122a] border border-[#2a2a5e] rounded-xl h-28 animate-pulse" />
            ))}
          </div>
        ) : null}

        {error && <p className="text-red-400 text-sm">Error: {error}</p>}
      </div>
    </div>
  );
}
