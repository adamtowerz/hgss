"use client";

import { PokemonCard } from "./PokemonCard";
import type { Pokemon } from "@/types/hgss";

interface Props {
  dead: Pokemon[];
}

export function GraveyardPanel({ dead }: Props) {
  return (
    <div className="bg-[#12122a] border border-[#2a2a5e] rounded-xl p-4">
      <h3 className="text-red-400 text-xs font-bold uppercase tracking-widest mb-3 flex items-center gap-1.5">
        <span>✝</span> Fallen ({dead.length})
      </h3>
      {dead.length === 0 ? (
        <p className="text-gray-500 text-xs">No casualties yet. Stay strong!</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
          {dead.map((p, i) => (
            <PokemonCard key={i} pokemon={p} size="sm" graveyard />
          ))}
        </div>
      )}
    </div>
  );
}
