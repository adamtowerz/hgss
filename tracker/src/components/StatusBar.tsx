"use client";

import type { ConnectionStatus } from "@/hooks/useGameState";
import { getLocationsForEncounterIdx } from "@/lib/hgssEncounters";

type PlayerStarter = "chikorita" | "cyndaquil" | "totodile";

const STARTER_BY_DEX: Record<number, PlayerStarter> = {
  152: "chikorita", 153: "chikorita", 154: "chikorita",
  155: "cyndaquil", 156: "cyndaquil", 157: "cyndaquil",
  158: "totodile",  159: "totodile",  160: "totodile",
};

const STARTER_SPRITES: Record<PlayerStarter, string> = {
  chikorita: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/152.png",
  cyndaquil: "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/155.png",
  totodile:  "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/158.png",
};

interface Props {
  status: ConnectionStatus;
  playerName: string;
  location: string;
  money: number;
  playTime: number;
  connected: boolean;
  starterDex?: number | null;
  battling?: boolean;
  currentEncounterIdx?: number | null;
}

function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m.toString().padStart(2, "0")}m`;
}

export function StatusBar({ status, playerName, location, money, playTime, connected, starterDex, battling, currentEncounterIdx }: Props) {
  const wsOk  = status === "connected";
  const emuOk = connected;

  const starter  = (starterDex != null && STARTER_BY_DEX[starterDex]) || null;
  const fromSave = starterDex != null && STARTER_BY_DEX[starterDex] != null;
  const locationLabel = battling && currentEncounterIdx != null
    ? getLocationsForEncounterIdx(currentEncounterIdx).join(" / ")
    : null;

  return (
    <div className="bg-[#cc0000] px-4 py-2 flex items-center gap-4 justify-between border-b border-[#990000]">
      <div className="flex items-center gap-3">
        {/* Pokédex status dots */}
        <div className="flex gap-1">
          <div className={`w-3 h-3 rounded-full animate-blink ${emuOk ? "bg-green-400" : "bg-gray-600"}`} />
          <div className={`w-2 h-2 rounded-full mt-0.5 ${wsOk ? "bg-blue-300" : "bg-gray-600"}`} />
        </div>
        <span className="text-white font-bold text-sm tracking-wide">HGSS TRACKER</span>
      </div>

      {/* Player identity + run status */}
      <div className="flex items-center gap-3 text-white text-xs">
        {/* Starter sprite + player name */}
        {playerName && (
          <div className="flex items-center gap-1.5">
            {starter && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={STARTER_SPRITES[starter]}
                alt={starter}
                title={fromSave ? `${starter} (from save)` : `${starter} (default)`}
                className="w-6 h-6 object-contain"
                style={{ imageRendering: "pixelated", opacity: fromSave ? 1 : 0.5 }}
              />
            )}
            <span className="font-semibold">{playerName}</span>
          </div>
        )}

        {locationLabel && (
          <span className={`flex items-center gap-1 font-medium ${battling ? "text-yellow-300 animate-pulse" : "text-red-200"}`}>
            {battling && <span>⚡</span>}
            <span>{locationLabel}</span>
          </span>
        )}

        {money > 0 && (
          <span className="text-yellow-200">₽{money.toLocaleString()}</span>
        )}

        {playTime > 0 && (
          <span className="text-red-200 font-mono">⏱ {formatTime(playTime)}</span>
        )}
      </div>

      <div className="flex items-center gap-1.5 text-xs">
        <div className={`w-2 h-2 rounded-full ${emuOk ? "bg-green-400" : "bg-gray-500"}`} />
        <span className={emuOk ? "text-green-200" : "text-gray-400"}>
          {emuOk ? "MelonDS" : "Waiting..."}
        </span>
        <div className={`w-2 h-2 rounded-full ml-1 ${wsOk ? "bg-blue-300" : "bg-gray-500"}`} />
        <span className={wsOk ? "text-blue-200" : "text-gray-400"}>
          {status === "connecting" ? "Connecting..." : wsOk ? "Live" : "Disconnected"}
        </span>
      </div>
    </div>
  );
}
