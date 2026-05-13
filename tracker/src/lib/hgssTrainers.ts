// Server-only: ROM trainer reader.
// Static battle data lives in hgssData.ts (client-safe).

import { NdsRom, Narc, findRomPath } from "./ndsRom";
export type { TrainerMon, TrainerData, BattleEntry, BattleKind } from "./hgssData";
export { IMPORTANT_BATTLES, BATTLES_BY_SLUG, BATTLES_BY_ID } from "./hgssData";
import { BATTLES_BY_ID } from "./hgssData";
import type { TrainerMon, TrainerData } from "./hgssData";

// ── ROM trainer reader ────────────────────────────────────────────────────────

let _rom:          NdsRom | null = null;
let _trainerNarc:  Narc   | null = null;
let _partyNarc:    Narc   | null = null;
let _romLoaded = false;

function loadRom() {
  if (_romLoaded) return;
  _romLoaded = true;
  const romPath = findRomPath();
  if (!romPath) return;
  try {
    _rom         = NdsRom.open(romPath);
    _trainerNarc = new Narc(_rom.getFile("a/0/5/5"));
    _partyNarc   = new Narc(_rom.getFile("a/0/5/6"));
    console.log(`[trainer] Loaded ROM: ${romPath} (${_trainerNarc.fileCount} trainers)`);
  } catch (e) {
    console.warn("[trainer] ROM load failed:", e);
  }
}

/** Read trainer data for a given trainer ID from the ROM. Returns null if ROM unavailable. */
export function readTrainerFromRom(trainerId: number): TrainerData | null {
  loadRom();
  if (!_trainerNarc || !_partyNarc) return null;

  try {
    const header = _trainerNarc.get(trainerId);
    const party  = _partyNarc.get(trainerId);
    return parseTrainer(trainerId, header, party);
  } catch (e) {
    console.warn(`[trainer] Failed to read trainer ${trainerId}:`, e);
    return null;
  }
}

// ── Trainer data format (HGSS) ────────────────────────────────────────────────
// Header sub-file (20 bytes):
//   0x00  u8   trainer_type  bit0=has_custom_moves  bit1=has_held_items_per_mon
//   0x01  u8   trainer_class
//   0x02  u8   bgm
//   0x03  u8   party_count   ← NOT at 0x0C
//   0x04  u16×4 trainer_items (items the trainer uses during battle)
//   0x0C  u8   ai_flags
//   0x0D–0x13  padding
//
// Party sub-file entry sizes (bytes per Pokémon):
//   type 0 (no moves, no items): 8 bytes
//     0x00  u16  ivs_difficulty
//     0x02  u16  level
//     0x04  u16  species
//     0x06  u16  form
//   type 1 (has_moves): 16 bytes — adds u16×4 moves after form
//   type 2 (has_items): 10 bytes — adds u16 held_item after form
//   type 3 (has_moves + has_items): 18 bytes — moves then held_item

function parseTrainer(id: number, header: Buffer, partyBuf: Buffer): TrainerData {
  const flags        = header[0];
  const hasMoves     = (flags & 1) !== 0;  // bit 0
  const hasItems     = (flags & 2) !== 0;  // bit 1
  const trainerClass = header[1];
  const partyCount   = header[3];          // byte 3, not byte 12
  const bytesPerMon  = 8 + (hasMoves ? 8 : 0) + (hasItems ? 2 : 0);

  const mons: TrainerMon[] = [];
  for (let i = 0; i < partyCount; i++) {
    const o       = i * bytesPerMon;
    if (o + 8 > partyBuf.length) break;
    const level   = partyBuf.readUInt16LE(o + 2);
    const species = partyBuf.readUInt16LE(o + 4);

    let moves: number[] | undefined;
    if (hasMoves && o + 16 <= partyBuf.length) {
      moves = [
        partyBuf.readUInt16LE(o + 8),
        partyBuf.readUInt16LE(o + 10),
        partyBuf.readUInt16LE(o + 12),
        partyBuf.readUInt16LE(o + 14),
      ].filter(m => m > 0);
    }

    // held item comes after moves (or after form if no moves)
    let item: number | undefined;
    if (hasItems) {
      const itemOff = o + 8 + (hasMoves ? 8 : 0);
      if (itemOff + 2 <= partyBuf.length) {
        const itemId = partyBuf.readUInt16LE(itemOff);
        if (itemId > 0) item = itemId;
      }
    }

    if (species > 0 && species <= 493) mons.push({ species, level, item, moves });
  }

  return { id, name: BATTLES_BY_ID[id]?.name ?? `Trainer #${id}`, trainerClass, party: mons };
}
