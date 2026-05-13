// HGSS NDS RAM addresses (ARM9 main RAM base: 0x02000000)
// Addresses verified empirically against HG/SS (US) v1.0 running in MelonDS
// Trainer block base: 0x0227c1f0 (found by searching for starting money = 3000)

export const MELON_API = "http://127.0.0.1:8765";

// ── Trainer block ─────────────────────────────────────────────────────────────
export const TRAINER_BLOCK_BASE = 0x0227c1f0;

// ── Party ─────────────────────────────────────────────────────────────────────
// Each slot is 0xEC bytes (full party struct, includes battle stats — all encrypted)
export const PARTY_COUNT_ADDR = 0x0227c284; // TRAINER_BLOCK_BASE + 0x94, u32
export const PARTY_BASE_ADDR  = 0x0227c288; // TRAINER_BLOCK_BASE + 0x98
export const PARTY_SLOT_SIZE  = 0xEC;

// ── PC Box ────────────────────────────────────────────────────────────────────
// 18 boxes × 30 slots, each 0x88 bytes (no battle stats block)
// These addresses are still unverified — zeroed until confirmed
export const BOX_BASE_ADDR    = 0x02267660;
export const BOX_SLOT_SIZE    = 0x88;
export const BOX_COUNT        = 18;
export const BOX_SLOTS        = 30;

// ── Player info ───────────────────────────────────────────────────────────────
export const PLAYER_NAME_ADDR = 0x0227c254; // TRAINER_BLOCK_BASE + 0x64, 8 chars Gen4-encoded
export const MONEY_ADDR       = 0x0227c268; // TRAINER_BLOCK_BASE + 0x78, u32
// These remain unverified; read but not shown until confirmed
export const PLAY_TIME_ADDR   = 0x0227c1fe; // hours(2) + min(1) + sec(1) + frames(1)
export const BADGES_ADDR      = 0x0227c26c; // u32 bitmask: bits 0-7 Johto, 8-15 Kanto
export const STARTER_ADDR     = 0x0227c1f0 + 0xE44; // u16 Pokédex number of chosen starter (save offset 0xE44)

// ── Battle detection ──────────────────────────────────────────────────────────
// 0x022A6B10: null (0) in overworld, non-null pointer during any battle.
// Confirmed empirically — this is the reliable in-battle flag.
export const BATTLE_ACTIVE_PTR      = 0x022A6B10; // u32 → non-zero = in battle
// Slot pointer table: each u32 → 8-byte wrapper header + 0xEC PKME slot.
// Slot 0 = player active, slot 1 = enemy active (wild or trainer lead).
// These pointers PERSIST after battle ends — only use when BATTLE_ACTIVE_PTR is non-zero.
export const BATTLE_PLAYER_SLOT_PTR = 0x022A6B2C; // u32 → player slot wrapper addr
export const BATTLE_ENEMY_SLOT_PTR  = 0x022A6B30; // u32 → enemy slot wrapper addr
export const BATTLE_SLOT_PKME_OFF   = 0x08;       // PKME starts 8 bytes into the wrapper

// Pointer to the field/battle system base struct (stable global)
export const FIELD_PTR_ADDR   = 0x0211186C; // u32 pointer
// At field_ptr + 0x37970: trainer party pointer. NULL (0) during wild battle,
// non-zero pointer during trainer battle. Confirmed via battle-start snapshots.
export const FIELD_TRAINER_PARTY_OFF = 0x37970;

// ── Map / location ────────────────────────────────────────────────────────────
// Encounter zone ID: u32 at battle_ctrl_ptr + 0x28. battle_ctrl_ptr is the value
// stored at BATTLE_ACTIVE_PTR (non-zero only during battle).
// Confirmed: Route 31 = 14, Dark Cave = 40. Route 29=1, Route 30=3 empirical (need recheck).
export const BATTLE_CTRL_ZONE_OFF = 0x28; // u32 — encounter zone ID within battle_ctrl struct

// ── Pokemon struct field offsets (within full 0xEC party slot, post-decryption) ──
// Header (unencrypted, bytes 0x00-0x07):
//   0x00: PID (u32)
//   0x04: 0x0000 padding (u16)
//   0x06: checksum (u16)
//
// Blocks A/B/C/D (each 0x20 bytes, bytes 0x08-0x87), shuffled+encrypted
// Battle stats (bytes 0x88-0xEB), also encrypted
//
// Block A field offsets (within the 0x20-byte block A):
export const OFF_SPECIES    = 0x00; // u16
export const OFF_HELD_ITEM  = 0x02; // u16
export const OFF_EXP        = 0x04; // u32
export const OFF_EV_HP      = 0x0C; // u8
export const OFF_EV_ATK     = 0x0D; // u8
export const OFF_EV_DEF     = 0x0E; // u8
export const OFF_EV_SPE     = 0x0F; // u8
export const OFF_EV_SPA     = 0x10; // u8
export const OFF_EV_SPD     = 0x11; // u8

// Block B field offsets (within the 0x20-byte block B):
export const OFF_MOVE1      = 0x00; // u16 ×4
export const OFF_MOVE2      = 0x02;
export const OFF_MOVE3      = 0x04;
export const OFF_MOVE4      = 0x06;
// IV bitfield at 0x10: bits 0-4 HP, 5-9 ATK, 10-14 DEF, 15-19 SPE, 20-24 SPA, 25-29 SPD
export const OFF_IV_BITS    = 0x10; // u32

// Block C offsets:
export const OFF_NICKNAME   = 0x00; // 10 u16 chars

// Block D offsets:
// Empirically confirmed: Route 29 Sentret shows 0x012b=299 at offset 0x00, 0xFFFF at 0x06
export const OFF_MET_LOCATION = 0x00; // u16 — met-at location ID

// Battle stats offsets (from start of decrypted battle-stats slice):
export const OFF_STATUS     = 0x00; // u32
export const OFF_LEVEL      = 0x04; // u8
export const OFF_CURRENT_HP = 0x06; // u16
export const OFF_MAX_HP     = 0x08; // u16
export const OFF_STAT_ATK   = 0x0A; // u16
export const OFF_STAT_DEF   = 0x0C; // u16
export const OFF_STAT_SPE   = 0x0E; // u16
export const OFF_STAT_SPA   = 0x10; // u16
export const OFF_STAT_SPD   = 0x12; // u16

// ── Gen 4 block order table ───────────────────────────────────────────────────
// Indexed by (PID >> 13) & 0x1F, value is [A,B,C,D] block positions
// Block order is which block is at position 0,1,2,3 in the 0x80 data region
export const BLOCK_ORDERS: readonly [number, number, number, number][] = [
  [0,1,2,3],[0,1,3,2],[0,2,1,3],[0,3,1,2],[0,2,3,1],[0,3,2,1],
  [1,0,2,3],[1,0,3,2],[2,0,1,3],[3,0,1,2],[2,0,3,1],[3,0,2,1],
  [1,2,0,3],[1,3,0,2],[2,1,0,3],[3,1,0,2],[2,3,0,1],[3,2,0,1],
  [1,2,3,0],[1,3,2,0],[2,1,3,0],[3,1,2,0],[2,3,1,0],[3,2,1,0],
];

// ── Gen 4 decryption ──────────────────────────────────────────────────────────

function gen4Prng(seed: number): number {
  // Returns next seed; use upper 16 bits as key word
  return (Math.imul(0x41C64E6D, seed) + 0x6073) >>> 0;
}

// Decrypt a 128-byte (0x80) data region (blocks A-D) in-place using checksum as seed
function decryptBlocks(data: Uint8Array, checksum: number): Uint8Array {
  const out = new Uint8Array(data);
  let seed = checksum;
  for (let i = 0; i < 0x40; i++) {
    seed = gen4Prng(seed);
    const key = (seed >>> 16) & 0xFFFF;
    const off = i * 2;
    const word = out[off] | (out[off + 1] << 8);
    const dec = word ^ key;
    out[off]     = dec & 0xFF;
    out[off + 1] = (dec >> 8) & 0xFF;
  }
  return out;
}

// Decrypt battle stats (0x58 bytes, i.e. 0xEC - 0x88 = 0x64, but we only need first 0x58 u16 pairs)
// Battle stats use PID as seed
function decryptBattleStats(data: Uint8Array, pid: number): Uint8Array {
  const out = new Uint8Array(data);
  let seed = pid;
  // 0x64 bytes = 0x32 u16 words
  for (let i = 0; i < 0x32; i++) {
    seed = gen4Prng(seed);
    const key = (seed >>> 16) & 0xFFFF;
    const off = i * 2;
    const word = out[off] | (out[off + 1] << 8);
    const dec = word ^ key;
    out[off]     = dec & 0xFF;
    out[off + 1] = (dec >> 8) & 0xFF;
  }
  return out;
}

export interface DecryptedSlot {
  pid: number;
  checksum: number;
  blockA: Uint8Array; // 0x20 bytes: species, item, exp, ...
  blockB: Uint8Array; // 0x20 bytes: moves, evs, ...
  blockC: Uint8Array; // 0x20 bytes: nickname, OT
  blockD: Uint8Array; // 0x20 bytes: met location, etc.
  battleStats: Uint8Array; // 0x64 bytes decrypted
}

export function decryptPartySlot(buf: Uint8Array): DecryptedSlot | null {
  if (buf.length < 0xEC) return null;

  const pid      = readU32(buf, 0x00);
  const checksum = readU16(buf, 0x06);

  if (pid === 0 && checksum === 0) return null;

  // Decrypt the 0x80 block data (offsets 0x08-0x87)
  const encBlocks = buf.slice(0x08, 0x88);
  const decBlocks = decryptBlocks(encBlocks, checksum);

  // Unshuffle blocks A/B/C/D
  const orderIdx = ((pid >> 13) & 0x1F) % 24;
  const order = BLOCK_ORDERS[orderIdx]; // order[i] = which block is at position i
  // order[i] tells us: slot position i contains block order[i]
  // We want blockA = the 0x20 bytes for block A (index 0)
  const blocks: Uint8Array[] = [0,1,2,3].map(i => decBlocks.slice(i * 0x20, (i+1) * 0x20));
  // order[i] = shuffled position of block i (A=0,B=1,C=2,D=3)
  const blockA = blocks[order[0]];
  const blockB = blocks[order[1]];
  const blockC = blocks[order[2]];
  const blockD = blocks[order[3]];

  // Decrypt battle stats (0x08 to 0x6C bytes from offset 0x88)
  const encBattle = buf.slice(0x88, 0xEC);
  const battleStats = decryptBattleStats(encBattle, pid);

  return { pid, checksum, blockA, blockB, blockC, blockD, battleStats };
}

// ── Gen 4 character encoding ──────────────────────────────────────────────────

// Printable range: 0x0121-0x01DA covers A-Z, a-z, 0-9, punctuation
// Full table lookup for common chars
const GEN4_CHAR_TABLE: Record<number, string> = {
  0xFFFF: "",
  0x0000: "",
};
// A-Z: 0x012B-0x0144
for (let i = 0; i < 26; i++) GEN4_CHAR_TABLE[0x012B + i] = String.fromCharCode(65 + i);
// a-z: 0x0145-0x015E
for (let i = 0; i < 26; i++) GEN4_CHAR_TABLE[0x0145 + i] = String.fromCharCode(97 + i);
// 0-9: 0x0121-0x012A
for (let i = 0; i < 10; i++) GEN4_CHAR_TABLE[0x0121 + i] = String.fromCharCode(48 + i);
// Common punctuation
GEN4_CHAR_TABLE[0x014F] = "é";
GEN4_CHAR_TABLE[0x0000] = "";
GEN4_CHAR_TABLE[0x01FF] = " "; // space in some contexts
GEN4_CHAR_TABLE[0x0000] = "";

export function readGen4String(buf: Uint8Array, off: number, maxChars: number): string {
  let s = "";
  for (let i = 0; i < maxChars; i++) {
    const code = readU16(buf, off + i * 2);
    if (code === 0xFFFF || code === 0x0000) break;
    const ch = GEN4_CHAR_TABLE[code];
    if (ch !== undefined) s += ch;
    else s += "?";
  }
  return s;
}

// ── Memory read helpers ───────────────────────────────────────────────────────

export async function readMemory(addr: number, len: number): Promise<Uint8Array> {
  const res = await fetch(`${MELON_API}/memory/read?addr=${addr}&len=${len}`);
  if (!res.ok) throw new Error(`Memory read failed: ${res.status}`);
  const json = await res.json() as { data: string };
  return hexToBytes(json.data);
}

export async function readMemoryBatch(reads: { addr: number; len: number }[]): Promise<Uint8Array[]> {
  const res = await fetch(`${MELON_API}/memory/read`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reads }),
  });
  if (!res.ok) throw new Error(`Batch memory read failed: ${res.status}`);
  const json = await res.json() as { results: { addr: number; data: string }[] };
  return json.results.map(r => hexToBytes(r.data));
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++)
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

export function readU8(buf: Uint8Array, off: number): number {
  return buf[off];
}

export function readU16(buf: Uint8Array, off: number): number {
  return buf[off] | (buf[off + 1] << 8);
}

export function readU32(buf: Uint8Array, off: number): number {
  return (buf[off] | (buf[off+1] << 8) | (buf[off+2] << 16) | (buf[off+3] << 24)) >>> 0;
}

export async function checkEmulatorStatus(): Promise<boolean> {
  try {
    const res = await fetch(`${MELON_API}/status`, { signal: AbortSignal.timeout(500) });
    if (!res.ok) return false;
    const j = await res.json() as { running: boolean };
    return j.running;
  } catch {
    return false;
  }
}
