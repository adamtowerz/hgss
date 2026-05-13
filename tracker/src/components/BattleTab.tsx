"use client";

import { useEffect, useState } from "react";
import { fetchSpeciesInfo, getHgssSprite } from "@/lib/pokeapi";
import { HPBar } from "@/components/HPBar";
import type { GameState, Pokemon } from "@/types/hgss";

interface Props {
  state: GameState;
}

export function BattleTab({ state }: Props) {
  if (!state.battling) {
    return (
      <div className="flex items-center justify-center h-48">
        <span className="text-gray-600 text-sm font-mono">No active battle</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-xl">
      <div className="text-[9px] font-mono uppercase tracking-widest text-gray-600 px-1">
        {state.wildBattle ? "Wild encounter" : "Trainer battle"}
      </div>

      {/* Enemy */}
      {state.battleEnemy && (
        <Section label="Enemy">
          <BattleMon mon={state.battleEnemy} side="enemy" />
        </Section>
      )}

      {/* Player party */}
      <Section label="Your party">
        <div className="divide-y divide-[#1a1a3e]">
          {state.party.map((p, i) => (
            <BattleMon key={i} mon={p} side="player" />
          ))}
        </div>
      </Section>
    </div>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-[#12122a] border border-[#2a2a5e] rounded-xl overflow-hidden">
      <div className="px-3 py-1.5 bg-[#0d0d1a] border-b border-[#2a2a5e]">
        <span className="text-[9px] font-bold uppercase tracking-widest text-gray-600">{label}</span>
      </div>
      {children}
    </div>
  );
}

function BattleMon({ mon, side }: { mon: Pokemon; side: "player" | "enemy" }) {
  const [speciesName, setSpeciesName] = useState<string | null>(null);
  const [moveName1, setMoveName1] = useState<string | null>(null);
  const [moveName2, setMoveName2] = useState<string | null>(null);
  const [moveName3, setMoveName3] = useState<string | null>(null);
  const [moveName4, setMoveName4] = useState<string | null>(null);
  const moveNames = [moveName1, moveName2, moveName3, moveName4];

  useEffect(() => {
    fetchSpeciesInfo(mon.species)
      .then(i => setSpeciesName(i.displayName))
      .catch(() => null);
  }, [mon.species]);

  useEffect(() => {
    const setters = [setMoveName1, setMoveName2, setMoveName3, setMoveName4];
    mon.moves.forEach((id, i) => {
      fetch(`https://pokeapi.co/api/v2/move/${id}`)
        .then(r => r.json())
        .then((d: { name: string }) => setters[i](d.name.replace(/-/g, " ")))
        .catch(() => null);
    });
  }, [mon.moves.join(",")]);

  const hpPct = mon.maxHp > 0 ? mon.hp / mon.maxHp : 0;
  const fainted = mon.hp === 0;

  return (
    <div className={`flex items-center gap-3 px-3 py-2 ${fainted ? "opacity-40" : ""}`}>
      {/* Sprite */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={getHgssSprite(mon.species)}
        alt={speciesName ?? `#${mon.species}`}
        className="w-10 h-10 object-contain shrink-0"
        style={{ imageRendering: "pixelated" }}
      />

      <div className="flex-1 min-w-0 space-y-1">
        {/* Name row */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-white">
            {mon.nickname !== `#${mon.species}` ? mon.nickname : (speciesName ?? `#${mon.species}`)}
          </span>
          {mon.nickname !== `#${mon.species}` && speciesName && (
            <span className="text-[9px] text-gray-500">{speciesName}</span>
          )}
          <span className="text-[9px] text-gray-500 ml-auto">Lv.{mon.level}</span>
        </div>

        {/* HP bar */}
        <div className="flex items-center gap-2">
          <HPBar hp={mon.hp} maxHp={mon.maxHp} />
          <span className="text-[9px] font-mono text-gray-400 shrink-0">
            {mon.hp}/{mon.maxHp}
          </span>
        </div>

        {/* Moves (player side only — enemy moves unknown until used) */}
        {side === "player" && mon.moves.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-0.5">
            {mon.moves.map((id, i) => (
              <span
                key={id}
                className="text-[8px] bg-[#1a1a3e] border border-[#2a2a5e] rounded px-1 py-0.5 text-gray-400"
              >
                {moveNames[i] ?? `#${id}`}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
