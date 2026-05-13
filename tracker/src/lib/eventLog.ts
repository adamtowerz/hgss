// Append-only JSONL event log at data/events.jsonl
// Each line is a JSON object: { ts, event, ...fields }

import { appendFileSync, mkdirSync } from "fs";
import { join } from "path";

const FILE = join(process.cwd(), "data", "events.jsonl");

type LogEvent =
  | { event: "battle_start"; wild: boolean; encounterIdx: number | null; enemySpecies: number | null }
  | { event: "battle_end";   wild: boolean; encounterIdx: number | null; enemySpecies: number | null }
  | { event: "catch";        location: string; species: number }
  | { event: "miss";         location: string; species: number | null; encounterIdx: number | null }
  | { event: "miss_ambiguous"; encounterIdx: number | null }
  | { event: "death";        species: number; nickname: string; level: number; location: string }
  | { event: "manual_miss";  location: string };

export function logEvent(e: LogEvent): void {
  try {
    mkdirSync(join(process.cwd(), "data"), { recursive: true });
    appendFileSync(FILE, JSON.stringify({ ts: new Date().toISOString(), ...e }) + "\n");
  } catch {
    // best-effort; never crash the server
  }
}
