"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { TypeBadge } from "./TypeBadge";
import { IMPORTANT_BATTLES, type BattleEntry, type PlayerStarter } from "@/lib/hgssData";
import { getHgssSprite } from "@/lib/pokeapi";

function FrozenSprite({ src, alt, className, style }: {
  src: string; alt: string; className?: string; style?: React.CSSProperties;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width  = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext("2d")?.drawImage(img, 0, 0);
    };
    img.src = src;
  }, [src]);

  return <canvas ref={canvasRef} aria-label={alt} className={className} style={style} />;
}

const KIND_COLOR: Record<string, string> = {
  gym:      "#4fc3f7",
  e4:       "#ce93d8",
  champion: "#ffd54f",
  rival:    "#ef5350",
  rocket:   "#f44336",
  story:    "#81c784",
  red:      "#ff7043",
};

// Bulbapedia HGSS VS trainer sprites
const TRAINER_SPRITES: Record<string, string> = {
  "Silver":    "https://archives.bulbagarden.net/media/upload/9/95/Spr_HGSS_Silver.png",
  "Falkner":   "https://archives.bulbagarden.net/media/upload/2/2b/Spr_HGSS_Falkner.png",
  "Bugsy":     "https://archives.bulbagarden.net/media/upload/b/b6/Spr_HGSS_Bugsy.png",
  "Whitney":   "https://archives.bulbagarden.net/media/upload/f/fc/Spr_HGSS_Whitney.png",
  "Morty":     "https://archives.bulbagarden.net/media/upload/c/ca/Spr_HGSS_Morty.png",
  "Chuck":     "https://archives.bulbagarden.net/media/upload/f/fd/Spr_HGSS_Chuck.png",
  "Jasmine":   "https://archives.bulbagarden.net/media/upload/4/44/Spr_HGSS_Jasmine.png",
  "Pryce":     "https://archives.bulbagarden.net/media/upload/4/43/Spr_HGSS_Pryce.png",
  "Clair":     "https://archives.bulbagarden.net/media/upload/d/d7/Spr_HGSS_Clair.png",
  "Proton":    "https://archives.bulbagarden.net/media/upload/8/8f/Spr_HGSS_Proton.png",
  "Petrel":    "https://archives.bulbagarden.net/media/upload/9/96/Spr_HGSS_Petrel.png",
  "Ariana":    "https://archives.bulbagarden.net/media/upload/2/20/Spr_HGSS_Ariana.png",
  "Archer":    "https://archives.bulbagarden.net/media/upload/3/3b/Spr_HGSS_Archer.png",
  "Will":      "https://archives.bulbagarden.net/media/upload/f/fd/Spr_HGSS_Will.png",
  "Koga":      "https://archives.bulbagarden.net/media/upload/1/18/Spr_HGSS_Koga.png",
  "Bruno":     "https://archives.bulbagarden.net/media/upload/e/ee/Spr_HGSS_Bruno.png",
  "Karen":     "https://archives.bulbagarden.net/media/upload/a/a2/Spr_HGSS_Karen.png",
  "Lance":     "https://archives.bulbagarden.net/media/upload/1/1f/Spr_HGSS_Lance.png",
  "Brock":     "https://archives.bulbagarden.net/media/upload/3/30/Spr_HGSS_Brock.png",
  "Misty":     "https://archives.bulbagarden.net/media/upload/d/d1/Spr_HGSS_Misty.png",
  "Lt. Surge": "https://archives.bulbagarden.net/media/upload/1/1d/Spr_HGSS_Lt_Surge.png",
  "Erika":     "https://archives.bulbagarden.net/media/upload/c/c7/Spr_HGSS_Erika.png",
  "Janine":    "https://archives.bulbagarden.net/media/upload/2/21/Spr_HGSS_Janine.png",
  "Sabrina":   "https://archives.bulbagarden.net/media/upload/d/dc/Spr_HGSS_Sabrina.png",
  "Blaine":    "https://archives.bulbagarden.net/media/upload/7/78/Spr_HGSS_Blaine.png",
  "Blue":      "https://archives.bulbagarden.net/media/upload/f/fd/Spr_HGSS_Blue.png",
  "Red":       "https://archives.bulbagarden.net/media/upload/e/e8/Spr_HGSS_Red.png",
};

const STARTER_BY_DEX: Record<number, PlayerStarter> = {
  152: "chikorita", 153: "chikorita", 154: "chikorita",
  155: "cyndaquil", 156: "cyndaquil", 157: "cyndaquil",
  158: "totodile",  159: "totodile",  160: "totodile",
};

interface Props {
  badges: boolean[];
  party: { level: number }[];
  starterDex: number | null;
}

export function BattleList({ badges, party, starterDex }: Props) {
  const maxPartyLevel = Math.max(0, ...party.map(p => p.level));

  const starter: PlayerStarter = (starterDex != null && STARTER_BY_DEX[starterDex]) || "totodile";

  const battles = IMPORTANT_BATTLES.filter(b =>
    b.playerStarter === undefined || b.playerStarter === starter
  );

  const johto  = battles.filter(b => b.region === "johto");
  const shared = battles.filter(b => b.region === "shared");
  const kanto  = battles.filter(b => b.region === "kanto");

  return (
    <div className="flex flex-col flex-1 overflow-hidden bg-[#12122a] border border-[#2a2a5e] rounded-xl">
      <div className="px-3 py-2 border-b border-[#2a2a5e] flex items-center gap-2 shrink-0">
        <h3 className="text-[#4fc3f7] text-xs font-bold uppercase tracking-widest">Battles</h3>
      </div>
      <div className="divide-y divide-[#1a1a3e] overflow-y-auto flex-1">
        {johto.length  > 0 && <Section label="Johto"  battles={johto}  badges={badges} maxPartyLevel={maxPartyLevel} />}
        {shared.length > 0 && <Section label="E4"     battles={shared} badges={badges} maxPartyLevel={maxPartyLevel} />}
        {kanto.length  > 0 && <Section label="Kanto"  battles={kanto}  badges={badges} maxPartyLevel={maxPartyLevel} />}
      </div>
    </div>
  );
}

function Section({ label, battles, badges, maxPartyLevel }: {
  label: string;
  battles: BattleEntry[];
  badges: boolean[];
  maxPartyLevel: number;
}) {
  return (
    <div>
      <div className="px-3 py-1 bg-[#0d0d1a]">
        <span className="text-[9px] font-bold uppercase tracking-widest text-gray-600">{label}</span>
      </div>
      {battles.map(b => (
        <BattleRow
          key={b.slug}
          battle={b}
          defeated={b.badgeIndex !== undefined ? badges[b.badgeIndex] : false}
          maxPartyLevel={maxPartyLevel}
        />
      ))}
    </div>
  );
}

function BattleRow({ battle, defeated, maxPartyLevel }: {
  battle: BattleEntry;
  defeated: boolean;
  maxPartyLevel: number;
}) {
  const levelDiff  = battle.aceLevel - maxPartyLevel;
  const levelColor = levelDiff > 5 ? "text-red-400" : levelDiff > 0 ? "text-orange-400" : "text-green-400";
  const kindColor  = KIND_COLOR[battle.kind] ?? "#9e9e9e";
  const trainerSrc = TRAINER_SPRITES[battle.name];
  const aceSrc     = getHgssSprite(battle.aceSpecies);

  return (
    <Link
      href={`/battle/${battle.slug}`}
      className={`flex items-center gap-2 px-2 py-1 transition-colors group
        ${defeated ? "opacity-35" : "hover:bg-[#1e2a3e]"}`}
    >
      {/* Trainer portrait */}
      <div className="w-9 h-9 shrink-0 flex items-end justify-center overflow-hidden">
        {trainerSrc ? (
          <FrozenSprite
            src={trainerSrc}
            alt={battle.name}
            className="h-full w-full object-contain object-bottom"
            style={{ imageRendering: "pixelated" }}
          />
        ) : (
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold"
            style={{ backgroundColor: kindColor + "33", color: kindColor }}>
            {battle.name[0]}
          </div>
        )}
      </div>

      {/* Name + location */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1 min-w-0">
          <span className="text-xs font-semibold truncate">{battle.name}</span>
          {defeated && <span className="text-[9px] text-green-400 shrink-0">✓</span>}
        </div>
        <div className="flex items-center gap-1 mt-px">
          <span
            className="text-[8px] uppercase tracking-wide shrink-0"
            style={{ color: kindColor }}
          >
            {battle.title}
          </span>
          {battle.types.slice(0, 1).map(t => <TypeBadge key={t} type={t} small />)}
        </div>
      </div>

      {/* Ace sprite + level */}
      <div className="shrink-0 flex flex-col items-center gap-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={aceSrc}
          alt={`#${battle.aceSpecies}`}
          className="w-8 h-8 object-contain"
          style={{ imageRendering: "pixelated" }}
        />
        <span className={`text-[10px] font-mono font-bold leading-none ${levelColor}`}>
          {battle.aceLevel}
        </span>
      </div>
    </Link>
  );
}
