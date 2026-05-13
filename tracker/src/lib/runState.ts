// Persistent run state — survives server restarts.
// Only stores data that can't be read from the live game (encounters, graveyard).

import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { join } from "path";
import { z } from "zod";

// ── Zod schemas ───────────────────────────────────────────────────────────────

const StatBlockSchema = z.object({
  hp: z.number(), atk: z.number(), def: z.number(),
  spe: z.number(), spa: z.number(), spd: z.number(),
});

const PokemonSchema = z.object({
  slot: z.number(),
  species: z.number(),
  name: z.string(),
  nickname: z.string(),
  level: z.number(),
  hp: z.number(),
  maxHp: z.number(),
  status: z.enum(["alive", "fainted", "not_caught"]),
  types: z.array(z.string()),
  moves: z.array(z.number()),
  isEgg: z.boolean(),
  caughtLocation: z.string(),
  gender: z.enum(["M", "F", "N"]),
  nature: z.number(),
  ivs: StatBlockSchema,
  evs: StatBlockSchema,
  stats: StatBlockSchema,
});

export const RunStateSchema = z.object({
  version: z.literal(1),
  // locationName → dexId: positive = caught, -1 = missed
  encounters: z.record(z.string(), z.number()),
  // Fainted pokemon graveyard
  dead: z.array(PokemonSchema),
});

export type RunState = z.infer<typeof RunStateSchema>;

// ── Storage ───────────────────────────────────────────────────────────────────

const FILE = join(process.cwd(), "data", "runState.json");

const EMPTY: RunState = { version: 1, encounters: {}, dead: [] };

let state: RunState = EMPTY;
let corrupt = false;

export function isRunStateCorrupt(): boolean {
  return corrupt;
}

export function loadRunState(): void {
  try {
    const raw = readFileSync(FILE, "utf8");
    const parsed = RunStateSchema.safeParse(JSON.parse(raw));
    if (parsed.success) {
      state = parsed.data;
      console.log(`[run-state] Loaded — ${Object.keys(state.encounters).length} encounters, ${state.dead.length} dead`);
    } else {
      corrupt = true;
      console.error("[run-state] CORRUPT — schema validation failed:", parsed.error.format());
      console.error("[run-state] Using empty state. Fix or delete data/runState.json to clear.");
    }
  } catch (e: unknown) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") {
      state = EMPTY;
      console.log("[run-state] No saved state found — starting fresh");
    } else {
      corrupt = true;
      console.error("[run-state] CORRUPT — failed to parse:", e);
    }
  }
}

function persist() {
  try {
    mkdirSync(join(process.cwd(), "data"), { recursive: true });
    writeFileSync(FILE, JSON.stringify(state, null, 2));
  } catch (e) {
    console.error("[run-state] Failed to save:", e);
  }
}

// ── Mutations ─────────────────────────────────────────────────────────────────

export function getRunState(): RunState {
  return state;
}

export function recordEncounter(locationName: string, dexId: number): void {
  if (state.encounters[locationName] !== undefined) return; // don't overwrite
  state.encounters[locationName] = dexId;
  persist();
}

// Misses are stored as -(species) so e.g. -11 = missed Metapod.
// species=0 or omitted → stored as -1 (unknown species).
export function markMissed(locationName: string, species?: number): void {
  if (state.encounters[locationName] !== undefined) return;
  state.encounters[locationName] = (species && species > 0) ? -species : -1;
  persist();
}

export function recordDeath(pokemon: z.infer<typeof PokemonSchema>): void {
  const already = state.dead.some(
    d => d.species === pokemon.species && d.caughtLocation === pokemon.caughtLocation
  );
  if (already) return;
  state.dead.push({ ...pokemon, status: "fainted" });
  persist();
}
