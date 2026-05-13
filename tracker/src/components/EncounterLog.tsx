"use client";

import { useEffect, useState } from "react";
import { getHgssSprite, fetchSpeciesInfo } from "@/lib/pokeapi";
import { NUZLOCKE_LOCATIONS, getLocationsForEncounterIdx } from "@/lib/hgssEncounters";
import type { NuzlockeLocation } from "@/lib/hgssEncounters";

interface Props {
  encounters: Record<string, number>; // positive = caught dexId, -1 = missed, 0 = seen/no result
  currentEncounterIdx: number | null;
  battling: boolean;
  onMarkMissed?: (locationName: string) => void;
}

export function EncounterLog({ encounters, currentEncounterIdx, battling, onMarkMissed }: Props) {
  const currentLocationNames = currentEncounterIdx != null
    ? new Set(getLocationsForEncounterIdx(currentEncounterIdx))
    : new Set<string>();

  const johto = NUZLOCKE_LOCATIONS.filter(l => l.region === "johto");
  const kanto = NUZLOCKE_LOCATIONS.filter(l => l.region === "kanto");

  const caught  = Object.values(encounters).filter(v => v > 0).length;
  const missed  = Object.values(encounters).filter(v => v < 0).length;
  const total   = NUZLOCKE_LOCATIONS.filter(l => l.species.length > 0).length;

  return (
    <div className="space-y-3">
      {/* Header stats */}
      <div className="flex items-center gap-3 px-1">
        <div className="flex gap-2 text-[10px] font-mono">
          <span className="text-green-400">{caught} caught</span>
          <span className="text-gray-600">·</span>
          <span className="text-red-400">{missed} missed</span>
          <span className="text-gray-600">·</span>
          <span className="text-gray-500">{total - caught - missed} left</span>
        </div>
        {battling && currentLocationNames.size > 0 && (
          <span className="ml-auto text-[10px] font-bold text-yellow-400 animate-pulse">
            ⚡ BATTLE — {[...currentLocationNames].join(" / ")}
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-[#12122a] rounded-full overflow-hidden flex">
        <div className="h-full bg-green-500 transition-all duration-700"
          style={{ width: `${(caught / total) * 100}%` }} />
        <div className="h-full bg-red-700 transition-all duration-700"
          style={{ width: `${(missed / total) * 100}%` }} />
      </div>

      <RegionSection
        label="Johto"
        locations={johto}
        encounters={encounters}
        currentLocationNames={currentLocationNames}
        battling={battling}
        onMarkMissed={onMarkMissed}
      />
      <RegionSection
        label="Kanto"
        locations={kanto}
        encounters={encounters}
        currentLocationNames={currentLocationNames}
        battling={battling}
        onMarkMissed={onMarkMissed}
      />
    </div>
  );
}

function RegionSection({ label, locations, encounters, currentLocationNames, battling, onMarkMissed }: {
  label: string;
  locations: NuzlockeLocation[];
  encounters: Record<string, number>;
  currentLocationNames: Set<string>;
  battling: boolean;
  onMarkMissed?: (name: string) => void;
}) {
  return (
    <div className="bg-[#12122a] border border-[#2a2a5e] rounded-xl overflow-hidden">
      <div className="px-3 py-1.5 bg-[#0d0d1a] border-b border-[#2a2a5e]">
        <span className="text-[9px] font-bold uppercase tracking-widest text-gray-600">{label}</span>
      </div>
      <div className="divide-y divide-[#1a1a3e]">
        {locations.map(loc => {
          const result = encounters[loc.name];
          const isCurrent = currentLocationNames.has(loc.name);
          const isInBattle = isCurrent && battling;
          return (
            <EncounterRow
              key={loc.name}
              location={loc}
              result={result}
              isCurrent={isCurrent}
              isInBattle={isInBattle}
              onMarkMissed={onMarkMissed}
            />
          );
        })}
      </div>
    </div>
  );
}

function EncounterRow({ location, result, isCurrent, isInBattle, onMarkMissed }: {
  location: NuzlockeLocation;
  result: number | undefined;
  isCurrent: boolean;
  isInBattle: boolean;
  onMarkMissed?: (name: string) => void;
}) {
  const [caughtName, setCaughtName] = useState<string | null>(null);

  const caught        = result !== undefined && result > 0;
  // misses are stored as negative: -1 = unknown species, -(dexId) = known species
  const missed        = result !== undefined && result < 0;
  const missedSpecies = missed && result! < -1 ? -result! : null;
  const available     = !caught && !missed && location.species.length > 0;
  const noEncounters  = location.species.length === 0;

  const [missedName, setMissedName] = useState<string | null>(null);

  useEffect(() => {
    if (caught && result > 0) {
      fetchSpeciesInfo(result).then(i => setCaughtName(i.displayName)).catch(() => null);
    }
  }, [caught, result]);

  useEffect(() => {
    if (missedSpecies) {
      fetchSpeciesInfo(missedSpecies).then(i => setMissedName(i.displayName)).catch(() => null);
    }
  }, [missedSpecies]);

  let rowBg = "";
  if (isInBattle)  rowBg = "bg-yellow-950/40 border-l-2 border-yellow-400";
  else if (isCurrent) rowBg = "bg-[#1a2a3a]";
  else if (caught) rowBg = "opacity-40";
  else if (missed) rowBg = "opacity-50";

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 ${rowBg}`}>
      {/* Status indicator */}
      <div className="w-4 shrink-0 flex items-center justify-center">
        {isInBattle ? (
          <span className="text-yellow-400 text-xs animate-pulse">⚡</span>
        ) : caught ? (
          <span className="text-green-400 text-[10px]">✓</span>
        ) : missed ? (
          <span className="text-red-500 text-[10px]">✗</span>
        ) : noEncounters ? (
          <span className="text-gray-700 text-[10px]">–</span>
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400/60 block" />
        )}
      </div>

      {/* Location name */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1">
          <span className="text-[11px] font-medium truncate">{location.name}</span>
          {location.surfOnly && (
            <span className="text-[8px] text-blue-400 shrink-0">surf</span>
          )}
        </div>
        {/* Available species sprites */}
        {available && location.species.length > 0 && (
          <div className="flex gap-0.5 mt-0.5">
            {location.species.slice(0, 4).map(dex => (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                key={dex}
                src={getHgssSprite(dex)}
                alt={`#${dex}`}
                title={`#${dex}`}
                className="w-5 h-5 object-contain opacity-60"
                style={{ imageRendering: "pixelated" }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Caught result */}
      {caught && result! > 0 && (
        <div className="shrink-0 flex items-center gap-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getHgssSprite(result!)}
            alt={caughtName ?? `#${result}`}
            className="w-6 h-6 object-contain"
            style={{ imageRendering: "pixelated" }}
          />
          <span className="text-[10px] text-green-300 font-medium">{caughtName ?? `#${result}`}</span>
        </div>
      )}

      {/* Missed result */}
      {missed && (
        <div className="shrink-0 flex items-center gap-1">
          {missedSpecies && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={getHgssSprite(missedSpecies)}
              alt={missedName ?? `#${missedSpecies}`}
              className="w-6 h-6 object-contain opacity-60 grayscale"
              style={{ imageRendering: "pixelated" }}
            />
          )}
          <span className="text-[10px] text-red-400">
            {missedSpecies ? (missedName ?? `#${missedSpecies}`) : "missed"}
          </span>
        </div>
      )}

      {/* Mark missed button (available locations only) */}
      {available && !isInBattle && onMarkMissed && (
        <button
          onClick={() => onMarkMissed(location.name)}
          className="shrink-0 text-[8px] text-gray-600 hover:text-red-400 transition-colors px-1 py-0.5 rounded border border-transparent hover:border-red-900"
          title="Mark as missed"
        >
          miss
        </button>
      )}
    </div>
  );
}
