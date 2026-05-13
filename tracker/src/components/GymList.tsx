"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { TypeBadge } from "./TypeBadge";
import { getOfficialArtUrl } from "@/lib/pokeapi";
import type { GymLeader } from "@/types/hgss";

// Gym leader sprite dex IDs (their ace pokemon for visual)
const GYM_ACE_DEX: Record<string, number> = {
  Falkner: 17,   // Pidgeotto
  Bugsy: 123,    // Scyther
  Whitney: 241,  // Miltank
  Morty: 94,     // Gengar
  Chuck: 107,    // Hitmonchan
  Jasmine: 208,  // Steelix
  Pryce: 221,    // Piloswine
  Clair: 148,    // Dragonair
  Brock: 76,     // Golem
  Misty: 121,    // Starmie
  "Lt. Surge": 101,  // Electrode
  Erika: 182,    // Bellossom
  Janine: 49,    // Venomoth
  Sabrina: 65,   // Alakazam
  Blaine: 59,    // Arcanine
  Blue: 59,      // Arcanine
};

interface Props {
  gyms: GymLeader[];
  party: { level: number }[];
}

export function GymList({ gyms, party }: Props) {
  const maxPartyLevel = Math.max(0, ...party.map(p => p.level));
  const nextGym = gyms.find(g => !g.defeated);

  return (
    <div className="bg-[#12122a] border border-[#2a2a5e] rounded-xl p-4">
      <h3 className="text-[#4fc3f7] text-xs font-bold uppercase tracking-widest mb-3">
        Gym Progress
      </h3>
      <div className="space-y-1.5">
        {gyms.map((gym) => (
          <GymRow
            key={gym.name}
            gym={gym}
            isNext={gym === nextGym}
            partyLevel={maxPartyLevel}
          />
        ))}
      </div>
    </div>
  );
}

function GymRow({ gym, isNext, partyLevel }: {
  gym: GymLeader;
  isNext: boolean;
  partyLevel: number;
}) {
  const aceId = GYM_ACE_DEX[gym.name] ?? 0;
  const levelDiff = gym.level - partyLevel;
  const danger =
    levelDiff > 5 ? "text-red-400" :
    levelDiff > 0 ? "text-orange-400" :
    "text-green-400";

  return (
    <div
      className={`flex items-center gap-2 px-2 py-1.5 rounded-lg transition-colors
        ${gym.defeated ? "opacity-40" : isNext ? "bg-[#1e2a3e] border border-[#4fc3f7]/40" : "hover:bg-[#1a1a2e]"}`}
    >
      {aceId > 0 && (
        <Image
          src={getOfficialArtUrl(aceId)}
          alt={gym.name}
          width={32}
          height={32}
          className="object-contain"
          unoptimized
        />
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold">{gym.name}</span>
          {isNext && <span className="text-[9px] text-[#4fc3f7] bg-[#4fc3f7]/10 px-1.5 rounded">NEXT</span>}
          {gym.defeated && <span className="text-[9px] text-green-400">✓</span>}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] text-gray-500">{gym.location}</span>
          {gym.types.map(t => <TypeBadge key={t} type={t} small />)}
        </div>
      </div>
      <div className="shrink-0 text-right">
        <div className={`text-xs font-mono font-bold ${danger}`}>
          Lv.{gym.level}
        </div>
        <div className="text-[9px] text-gray-600">{gym.badge}</div>
      </div>
    </div>
  );
}
