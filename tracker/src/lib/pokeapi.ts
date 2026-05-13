// PokeAPI integration via pokedex-promise-v2 (handles caching automatically)

import Pokedex from "pokedex-promise-v2";

// Single instance — pokedex-promise-v2 caches all responses internally
const P = new Pokedex({
  cacheLimit: 100 * 1000, // 100 seconds
  timeout: 10 * 1000,
});

export { P as pokedex };

// Sprites served via jsDelivr CDN from github.com/PokeAPI/sprites
const CDN = "https://cdn.jsdelivr.net/gh/PokeAPI/sprites@master/sprites/pokemon";
export const SPRITE_BASE      = CDN;
export const SPRITE_BASE_HGSS = `${CDN}/versions/generation-iv/heartgold-soulsilver`;

export interface SpeciesInfo {
  id: number;
  name: string;           // raw API name (e.g. "bulbasaur")
  displayName: string;    // English display name (e.g. "Bulbasaur")
  types: string[];        // e.g. ["grass", "poison"]
  sprite: string;         // HGSS Gen 4 front sprite
  spriteFront: string;    // same (HGSS)
  spriteShiny: string;    // HGSS shiny front
  spriteArtwork: string;  // official artwork fallback
  color: string;          // e.g. "green"
  baseStats: { hp: number; atk: number; def: number; spa: number; spd: number; spe: number };
}

export interface MoveInfo {
  id: number;
  name: string;
  displayName: string;
  type: string;
  pp: number;
  power: number | null;
  accuracy: number | null;
  damageClass: string;
}

export async function fetchSpeciesInfo(dexId: number): Promise<SpeciesInfo> {
  const [poke, species] = await Promise.all([
    P.getPokemonByName(dexId),
    P.getPokemonSpeciesByName(dexId),
  ]);

  const displayName =
    (species.names as { name: string; language: { name: string } }[])
      .find(n => n.language.name === "en")?.name ?? poke.name;

  const types = (poke.types as { slot: number; type: { name: string } }[])
    .sort((a, b) => a.slot - b.slot)
    .map(t => t.type.name);

  type Sprites = {
    front_default: string;
    front_shiny: string;
    other?: { "official-artwork"?: { front_default: string } };
    versions?: { "generation-iv"?: { "heartgold-soulsilver"?: { front_default: string; front_shiny: string } } };
  };
  const sprites = poke.sprites as Sprites;

  const hgssSprite = sprites.versions?.["generation-iv"]?.["heartgold-soulsilver"]?.front_default
    ?? `${SPRITE_BASE_HGSS}/${dexId}.png`;
  const hgssSpriteShiny = sprites.versions?.["generation-iv"]?.["heartgold-soulsilver"]?.front_shiny
    ?? `${SPRITE_BASE_HGSS}/shiny/${dexId}.png`;
  const artworkUrl =
    sprites.other?.["official-artwork"]?.front_default
    ?? `${SPRITE_BASE}/${dexId}.png`;

  const statsMap = Object.fromEntries(
    (poke.stats as { base_stat: number; stat: { name: string } }[])
      .map(s => [s.stat.name, s.base_stat])
  );

  return {
    id: dexId,
    name: poke.name,
    displayName,
    types,
    sprite: hgssSprite,
    spriteFront: hgssSprite,
    spriteShiny: hgssSpriteShiny,
    spriteArtwork: artworkUrl,
    color: (species.color as { name: string }).name,
    baseStats: {
      hp:  statsMap["hp"]              ?? 0,
      atk: statsMap["attack"]          ?? 0,
      def: statsMap["defense"]         ?? 0,
      spa: statsMap["special-attack"]  ?? 0,
      spd: statsMap["special-defense"] ?? 0,
      spe: statsMap["speed"]           ?? 0,
    },
  };
}

export async function fetchMoveInfo(moveId: number): Promise<MoveInfo> {
  const move = await P.getMoveByName(moveId);

  const displayName =
    (move.names as { name: string; language: { name: string } }[])
      .find(n => n.language.name === "en")?.name ?? move.name;

  return {
    id: moveId,
    name: move.name,
    displayName,
    type: (move.type as { name: string }).name,
    pp: move.pp ?? 0,
    power: move.power ?? null,
    accuracy: move.accuracy ?? null,
    damageClass: (move.damage_class as { name: string }).name,
  };
}

export function getHgssSprite(dexId: number, shiny = false): string {
  if (shiny) return `${SPRITE_BASE_HGSS}/shiny/${dexId}.png`;
  return `${SPRITE_BASE_HGSS}/${dexId}.png`;
}

export function getOfficialArtUrl(dexId: number): string {
  return `${SPRITE_BASE}/other/official-artwork/${dexId}.png`;
}

// Type colors (PokeAPI lowercase type names)
export const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  normal:   { bg: "#A8A878", text: "#fff" },
  fire:     { bg: "#F08030", text: "#fff" },
  water:    { bg: "#6890F0", text: "#fff" },
  electric: { bg: "#F8D030", text: "#333" },
  grass:    { bg: "#78C850", text: "#fff" },
  ice:      { bg: "#98D8D8", text: "#333" },
  fighting: { bg: "#C03028", text: "#fff" },
  poison:   { bg: "#A040A0", text: "#fff" },
  ground:   { bg: "#E0C068", text: "#333" },
  flying:   { bg: "#A890F0", text: "#fff" },
  psychic:  { bg: "#F85888", text: "#fff" },
  bug:      { bg: "#A8B820", text: "#fff" },
  rock:     { bg: "#B8A038", text: "#fff" },
  ghost:    { bg: "#705898", text: "#fff" },
  dragon:   { bg: "#7038F8", text: "#fff" },
  dark:     { bg: "#705848", text: "#fff" },
  steel:    { bg: "#B8B8D0", text: "#333" },
  fairy:    { bg: "#EE99AC", text: "#fff" },
};
