// HGSS game state types for Nuzlocke tracker

export type PokemonStatus = "alive" | "fainted" | "not_caught";

export interface StatBlock {
  hp: number; atk: number; def: number; spe: number; spa: number; spd: number;
}

export interface Pokemon {
  slot: number;
  species: number;       // National dex number
  name: string;          // Pokemon species name
  nickname: string;
  level: number;
  hp: number;
  maxHp: number;
  status: PokemonStatus;
  types: string[];
  moves: number[];        // Move IDs
  isEgg: boolean;
  caughtLocation: string;
  gender: "M" | "F" | "N";
  nature: number;         // 0-24
  ivs: StatBlock;
  evs: StatBlock;
  stats: StatBlock;       // Current calculated stats
}

export interface BoxPokemon extends Pokemon {
  box: number;
  boxSlot: number;
}

export interface GymLeader {
  name: string;
  location: string;
  badge: string;
  defeated: boolean;
  level: number;         // Ace pokemon level
  types: string[];
}

export interface GameState {
  connected: boolean;
  playerName: string;
  location: string;
  locationId: number;
  badges: boolean[];     // 8 johto + 8 kanto = 16
  party: Pokemon[];
  box: BoxPokemon[];
  dead: Pokemon[];       // Fainted/dead (nuzlocke graveyard)
  // locationName -> dex ID: positive = caught, -1 = explicitly missed, 0 = visited/no result
  encounters: Record<string, number>;
  gyms: GymLeader[];
  money: number;
  playTime: number;      // seconds
  starter: number | null; // Pokédex number from save offset 0xE44 (152/155/158), null if unread
  currentEncounterIdx: number | null; // encounter table index from battle_ctrl+0x48 (null = not in battle)
  battling: boolean;                // true while battle flag is 0xFF (any battle)
  wildBattle: boolean;              // true only for wild encounters (trainer party ptr == null)
  wildSpecies: number | null;       // dex ID of the wild pokemon currently in battle
  battleEnemy: Pokemon | null;      // fully parsed enemy pokemon during battle (null in overworld)
  stateCorrupt?: boolean;           // true if data/runState.json failed Zod validation
}

export type WsMessage =
  | { type: "state"; data: GameState }
  | { type: "error"; message: string }
  | { type: "ping" };

// Client → server messages
export type WsClientMessage =
  | { type: "ping" }
  | { type: "markMissed"; location: string };
