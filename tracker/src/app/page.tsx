"use client";

import { useState } from "react";
import { useGameState } from "@/hooks/useGameState";
import { StatusBar } from "@/components/StatusBar";
import { PokemonCard } from "@/components/PokemonCard";
import { BattleList } from "@/components/BattleList";
import { EncounterLog } from "@/components/EncounterLog";
import { GraveyardPanel } from "@/components/GraveyardPanel";
import { BattleTab } from "@/components/BattleTab";
import { TeamContext, teamMaxStat } from "@/contexts/TeamContext";
import type { Pokemon, BoxPokemon } from "@/types/hgss";

type Tab = "party" | "battle" | "box" | "encounters" | "graveyard";

export default function Home() {
  const { state, status, markMissed } = useGameState();
  const [activeTab, setActiveTab] = useState<Tab>("party");

  const TABS: { id: Tab; label: string; count?: number }[] = [
    { id: "party",      label: "Party",       count: state?.party.length },
    { id: "battle",     label: "Battle",      count: state?.battling ? 1 : undefined },
    { id: "box",        label: "PC Box",      count: state?.box.length },
    { id: "encounters", label: "Encounters",  count: state ? Object.values(state.encounters).filter(v => v > 0).length : undefined },
    { id: "graveyard",  label: "Fallen",      count: state?.dead.length },
  ];

  return (
    <div className="flex flex-col h-screen">
      <StatusBar
        status={status}
        playerName={state?.playerName ?? ""}
        location={state?.location ?? ""}
        money={state?.money ?? 0}
        playTime={state?.playTime ?? 0}
        connected={state?.connected ?? false}
        starterDex={state?.starter ?? null}
        battling={state?.battling ?? false}
        currentEncounterIdx={state?.currentEncounterIdx ?? null}
      />

      {state?.stateCorrupt && (
        <div className="bg-red-900/80 border-b border-red-700 px-4 py-2 text-xs text-red-200 font-mono">
          ⚠ data/runState.json failed validation — encounters and graveyard are not loaded.
          Fix or delete the file and restart the server.
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Left panel */}
        <div className="w-72 shrink-0 bg-[#0d1929] border-r border-[#1e2a4a] flex flex-col overflow-hidden">
          <div className="bg-[#cc0000] h-1" />
          <div className="p-2 flex flex-col flex-1 overflow-hidden">
            <BattleList badges={state?.badges ?? new Array(16).fill(false)} party={state?.party ?? []} starterDex={state?.starter ?? null} />
          </div>
        </div>

        {/* Main content */}
        <div className="flex-1 flex flex-col overflow-hidden bg-[#1a1a2e]">
          {/* Tabs */}
          <div className="flex border-b border-[#2a2a5e] bg-[#12122a] px-2 pt-2 gap-1">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-t-lg transition-colors border border-b-0
                  ${activeTab === tab.id
                    ? "bg-[#1a1a2e] border-[#2a2a5e] text-[#4fc3f7]"
                    : "bg-transparent border-transparent text-gray-500 hover:text-gray-300"
                  }
                  ${tab.id === "graveyard" ? "text-red-400 hover:text-red-300" : ""}
                `}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span className={`ml-1 text-[10px] ${activeTab === tab.id ? "text-[#4fc3f7]" : "text-gray-600"}`}>
                    ({tab.count})
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {activeTab === "party"      && <PartyTab      pokemon={state?.party ?? []} wsStatus={status} />}
            {activeTab === "battle"     && state && <BattleTab state={state} />}
            {activeTab === "box"        && <BoxTab        pokemon={state?.box ?? []} />}
            {activeTab === "encounters" && (
              <div className="max-w-xl">
                <EncounterLog
                  encounters={state?.encounters ?? {}}
                  currentEncounterIdx={state?.currentEncounterIdx ?? null}
                  battling={state?.battling ?? false}
                  onMarkMissed={markMissed}
                />
              </div>
            )}
            {activeTab === "graveyard"  && <GraveyardTab  dead={state?.dead ?? []} />}
          </div>
        </div>
      </div>

      <div className="bg-[#0a0a1a] border-t border-[#1e1e3e] px-4 py-1 flex items-center justify-between">
        <span className="text-[10px] text-gray-600 font-mono">
          Pokémon HeartGold / SoulSilver • Nuzlocke Tracker
        </span>
        <span className="text-[10px] text-gray-600 font-mono">
          MelonDS :8765 → WS :3000
        </span>
      </div>
    </div>
  );
}

function PartyTab({ pokemon, wsStatus }: { pokemon: Pokemon[]; wsStatus: string }) {
  if (pokemon.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="text-4xl mb-3 opacity-30">⊙</div>
          <div className="text-gray-500 text-sm">
            {wsStatus === "connecting"
              ? "Connecting to tracker server..."
              : "No party data — start MelonDS with HGSS"}
          </div>
        </div>
      </div>
    );
  }
  return (
    <TeamContext.Provider value={{ maxStat: teamMaxStat(pokemon) }}>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 w-full">
        {pokemon.map((p, i) => (
          <PokemonCard key={i} pokemon={p} size="lg" showMoves />
        ))}
      </div>
    </TeamContext.Provider>
  );
}

function BoxTab({ pokemon }: { pokemon: BoxPokemon[] }) {
  if (pokemon.length === 0) {
    return <p className="text-gray-500 text-sm">PC Box data not yet loaded.</p>;
  }
  const byBox: Record<number, BoxPokemon[]> = {};
  for (const p of pokemon) (byBox[p.box] ??= []).push(p);
  return (
    <div className="space-y-4 max-w-4xl">
      {Object.entries(byBox).map(([box, mons]) => (
        <div key={box}>
          <h4 className="text-xs text-gray-500 uppercase tracking-wider mb-2">Box {parseInt(box) + 1}</h4>
          <div className="grid grid-cols-3 xl:grid-cols-5 gap-2">
            {mons.map((p, i) => <PokemonCard key={i} pokemon={p} size="sm" />)}
          </div>
        </div>
      ))}
    </div>
  );
}

function BattlesTab({ badges, party }: { badges: boolean[]; party: Pokemon[] }) {
  const defeated = badges.filter(Boolean).length;
  const total = 16;
  return (
    <div className="max-w-lg space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex-1 h-2 bg-[#12122a] rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#4fc3f7] to-[#ffd54f] rounded-full transition-all duration-700"
            style={{ width: `${(defeated / total) * 100}%` }}
          />
        </div>
        <span className="text-xs text-[#4fc3f7] font-mono shrink-0">
          {defeated}/{total} badges
        </span>
      </div>
      <BattleList badges={badges} party={party} starterDex={null} />
    </div>
  );
}

function GraveyardTab({ dead }: { dead: Pokemon[] }) {
  return (
    <div className="max-w-2xl">
      <GraveyardPanel dead={dead} />
      {dead.length > 0 && (
        <p className="text-gray-600 text-[11px] mt-3 italic text-center">
          {dead.length} partner{dead.length !== 1 ? "s" : ""} lost on this run. They will be remembered.
        </p>
      )}
    </div>
  );
}
