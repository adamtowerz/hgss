// Server-only: fetch trainer data from the MelonDS ROM HTTP API.
// This replaces file-based ROM reading — no HGSS_ROM_PATH needed.

import type { TrainerMon, TrainerData } from "./hgssData";
import { BATTLES_BY_ID } from "./hgssData";

const MELON = process.env.MELON_API ?? "http://127.0.0.1:8765";

// ── Precomputed NARC offsets (verified against live ROM) ──────────────────────
// trdata NARC (a/0/5/5): trainer headers, 20 bytes each
const TRDATA_BASE = 0x02EBAF44;
// trpoke NARC (a/0/5/6): trainer parties, variable length
const TRPOKE_FAT_BASE  = 0x02EBEA1C;  // FAT entries (8 bytes each)
const TRPOKE_DATA_BASE = 0x02EC0144;  // actual party data

// ── HTTP helpers ──────────────────────────────────────────────────────────────

async function romRead(offset: number, len: number): Promise<Uint8Array> {
  const res = await fetch(`${MELON}/rom/read?offset=${offset}&len=${len}`);
  if (!res.ok) throw new Error(`MelonDS ROM read error ${res.status}`);
  const { data } = await res.json() as { data: string };
  const bytes = new Uint8Array(data.length / 2);
  for (let i = 0; i < bytes.length; i++)
    bytes[i] = parseInt(data.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

function u16le(buf: Uint8Array, off: number) {
  return buf[off] | (buf[off + 1] << 8);
}

function u32le(buf: Uint8Array, off: number) {
  return (buf[off] | (buf[off+1]<<8) | (buf[off+2]<<16) | (buf[off+3]<<24)) >>> 0;
}

// ── Trainer parser ────────────────────────────────────────────────────────────

function parseParty(flags: number, partyBuf: Uint8Array, partyCount: number): TrainerMon[] {
  const hasMoves = (flags & 1) !== 0;
  const hasItems = (flags & 2) !== 0;
  const bytesPerMon = 8 + (hasMoves ? 8 : 0) + (hasItems ? 2 : 0);

  const mons: TrainerMon[] = [];
  for (let i = 0; i < partyCount; i++) {
    const o = i * bytesPerMon;
    if (o + 8 > partyBuf.length) break;

    const level   = u16le(partyBuf, o + 2);
    const species = u16le(partyBuf, o + 4);

    let moves: number[] | undefined;
    if (hasMoves && o + 16 <= partyBuf.length) {
      moves = [
        u16le(partyBuf, o + 8),
        u16le(partyBuf, o + 10),
        u16le(partyBuf, o + 12),
        u16le(partyBuf, o + 14),
      ].filter(m => m > 0);
    }

    let item: number | undefined;
    if (hasItems) {
      const itemOff = o + 8 + (hasMoves ? 8 : 0);
      if (itemOff + 2 <= partyBuf.length) {
        const itemId = u16le(partyBuf, itemOff);
        if (itemId > 0) item = itemId;
      }
    }

    if (species > 0 && species <= 493) mons.push({ species, level, item, moves });
  }
  return mons;
}

// ── Public API ────────────────────────────────────────────────────────────────

export async function fetchTrainerFromMelonDS(trainerId: number): Promise<TrainerData | null> {
  try {
    // 1. Read the 20-byte trdata header
    const header = await romRead(TRDATA_BASE + trainerId * 20, 20);
    const flags        = header[0];
    const trainerClass = header[1];
    const partyCount   = header[3];

    if (partyCount === 0) return null;

    // 2. Read the trpoke FAT entry to get party data offset + size
    const fatEntry = await romRead(TRPOKE_FAT_BASE + trainerId * 8, 8);
    const partyStart = u32le(fatEntry, 0);
    const partyEnd   = u32le(fatEntry, 4);
    const partyLen   = partyEnd - partyStart;

    if (partyLen === 0) return null;

    // 3. Read the party data
    const partyBuf = await romRead(TRPOKE_DATA_BASE + partyStart, partyLen);

    // 4. Parse
    const party = parseParty(flags, partyBuf, partyCount);
    const name  = BATTLES_BY_ID[trainerId]?.name ?? `Trainer #${trainerId}`;
    return { id: trainerId, name, trainerClass, party };

  } catch (e) {
    console.warn(`[hgssRomApi] fetchTrainer(${trainerId}) failed:`, e);
    return null;
  }
}
