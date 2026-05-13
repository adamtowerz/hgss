#!/usr/bin/env tsx
/**
 * HGSS development MCP server.
 *
 * Tools:
 *   melon_status          — check if MelonDS is running
 *   melon_read_memory     — read N bytes from a DS memory address
 *   melon_read_memory_batch — read multiple regions in one round-trip
 *   trainer_info          — fetch trainer party data from the ROM via the tracker API
 *   game_state            — fetch current live game state from the tracker WS poll endpoint
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const MELON  = "http://127.0.0.1:8765";
const TRACKER = "http://127.0.0.1:3000";

// ── helpers ───────────────────────────────────────────────────────────────────

function hexToBytes(hex: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < hex.length; i += 2)
    out.push(parseInt(hex.slice(i, i + 2), 16));
  return out;
}

function fmtBytes(bytes: number[]): string {
  const hex  = bytes.map(b => b.toString(16).padStart(2, "0")).join(" ");
  const ascii = bytes.map(b => b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : ".").join("");
  const rows: string[] = [];
  for (let i = 0; i < bytes.length; i += 16) {
    const chunk = bytes.slice(i, i + 16);
    const h = chunk.map(b => b.toString(16).padStart(2, "0")).join(" ").padEnd(47);
    const a = chunk.map(b => b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : ".").join("");
    rows.push(`${(i).toString(16).padStart(4, "0")}  ${h}  ${a}`);
  }
  return rows.join("\n");
}

async function melonFetch(path: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(`${MELON}${path}`, init);
  if (!res.ok) throw new Error(`MelonDS API error ${res.status}: ${await res.text()}`);
  return res.json();
}

// ── server ────────────────────────────────────────────────────────────────────

const server = new McpServer({
  name: "hgss-dev",
  version: "1.0.0",
});

// melon_status
server.tool(
  "melon_status",
  "Check whether MelonDS is running and HGSS is loaded",
  {},
  async () => {
    try {
      const j = await melonFetch("/status") as { running: boolean; game?: string };
      return { content: [{ type: "text", text: JSON.stringify(j, null, 2) }] };
    } catch (e) {
      return { content: [{ type: "text", text: `MelonDS unreachable: ${e}` }] };
    }
  }
);

// melon_read_memory
server.tool(
  "melon_read_memory",
  "Read bytes from DS memory. addr is hex (e.g. '0227c284') or decimal. Returns a hex dump.",
  {
    addr: z.string().describe("Memory address as hex string (e.g. '0227c284') or decimal"),
    len:  z.number().int().min(1).max(4096).describe("Number of bytes to read (max 4096)"),
  },
  async ({ addr, len }) => {
    const addrNum = addr.startsWith("0x") || /^[0-9a-fA-F]+$/.test(addr)
      ? parseInt(addr, 16) : parseInt(addr, 10);
    try {
      const j = await melonFetch(`/memory/read?addr=${addrNum}&len=${len}`) as { data: string };
      const bytes = hexToBytes(j.data);
      return { content: [{ type: "text", text: fmtBytes(bytes) }] };
    } catch (e) {
      return { content: [{ type: "text", text: `Error: ${e}` }] };
    }
  }
);

// melon_read_memory_batch
server.tool(
  "melon_read_memory_batch",
  "Read multiple memory regions in one call. Each region has addr (hex or decimal) and len.",
  {
    reads: z.array(z.object({
      addr:  z.string().describe("Address as hex or decimal string"),
      len:   z.number().int().min(1).max(4096),
      label: z.string().optional().describe("Optional label for the region"),
    })).min(1).max(32),
  },
  async ({ reads }) => {
    const normalized = reads.map(r => ({
      addr: r.addr.startsWith("0x") || /^[0-9a-fA-F]+$/.test(r.addr)
        ? parseInt(r.addr, 16) : parseInt(r.addr, 10),
      len: r.len,
    }));
    try {
      const j = await melonFetch("/memory/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reads: normalized }),
      }) as { results: { addr: number; data: string }[] };

      const parts = j.results.map((r, i) => {
        const label = reads[i].label ?? `0x${r.addr.toString(16).padStart(8, "0")}`;
        const bytes = hexToBytes(r.data);
        return `=== ${label} (${bytes.length} bytes) ===\n${fmtBytes(bytes)}`;
      });
      return { content: [{ type: "text", text: parts.join("\n\n") }] };
    } catch (e) {
      return { content: [{ type: "text", text: `Error: ${e}` }] };
    }
  }
);

// trainer_info
server.tool(
  "trainer_info",
  "Fetch trainer party data parsed from the HGSS ROM. Use the trainer ID (NARC index) or a known slug like 'lance', 'whitney', 'rival-azalea'.",
  {
    id: z.union([
      z.number().int().min(0).describe("Trainer ID (NARC index)"),
      z.string().describe("Trainer slug, e.g. 'lance', 'whitney'"),
    ]),
  },
  async ({ id }) => {
    try {
      // Resolve slug → numeric ID via the static data
      let numId: number;
      if (typeof id === "string") {
        const res = await fetch(`${TRACKER}/api/trainer/slug/${encodeURIComponent(id)}`);
        if (!res.ok) {
          // Fall back: look up in the known list by fetching the battles index
          // Just pass through to /api/trainer/:id with the slug as a slug lookup
          return { content: [{ type: "text", text: `Unknown slug '${id}'. Use numeric trainer ID or a known slug from IMPORTANT_BATTLES.` }] };
        }
        numId = ((await res.json()) as { id: number }).id;
      } else {
        numId = id;
      }

      const res = await fetch(`${TRACKER}/api/trainer/${numId}`);
      if (!res.ok) {
        const err = await res.text();
        return { content: [{ type: "text", text: `Tracker API error ${res.status}: ${err}` }] };
      }
      const data = await res.json();
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    } catch (e) {
      return { content: [{ type: "text", text: `Error: ${e}` }] };
    }
  }
);

// melon_rom_info
server.tool(
  "melon_rom_info",
  "Get info about the inserted NDS cart ROM (size, whether inserted).",
  {},
  async () => {
    try {
      const j = await melonFetch("/rom/info") as { inserted: boolean; size: number };
      return { content: [{ type: "text", text: JSON.stringify(j, null, 2) }] };
    } catch (e) {
      return { content: [{ type: "text", text: `Error: ${e}` }] };
    }
  }
);

// melon_read_rom
server.tool(
  "melon_read_rom",
  "Read bytes from the NDS ROM at a given file offset. offset is decimal or hex (0x…). Returns a hex dump.",
  {
    offset: z.string().describe("ROM file offset as hex (e.g. '0x1000') or decimal"),
    len:    z.number().int().min(1).max(65536).describe("Number of bytes to read (max 65536)"),
  },
  async ({ offset, len }) => {
    const off = offset.startsWith("0x") || /^[0-9a-fA-F]{5,}$/.test(offset)
      ? parseInt(offset, 16) : parseInt(offset, 10);
    try {
      const j = await melonFetch(`/rom/read?offset=${off}&len=${len}`) as { data: string };
      const bytes = hexToBytes(j.data);
      return { content: [{ type: "text", text: fmtBytes(bytes) }] };
    } catch (e) {
      return { content: [{ type: "text", text: `Error: ${e}` }] };
    }
  }
);

// melon_read_rom_batch
server.tool(
  "melon_read_rom_batch",
  "Read multiple ROM regions in one call. Each region has offset (hex or decimal), len, and optional label.",
  {
    reads: z.array(z.object({
      offset: z.string().describe("ROM file offset as hex or decimal string"),
      len:    z.number().int().min(1).max(65536),
      label:  z.string().optional().describe("Optional label for the region"),
    })).min(1).max(32),
  },
  async ({ reads }) => {
    const normalized = reads.map(r => ({
      offset: r.offset.startsWith("0x") || /^[0-9a-fA-F]{5,}$/.test(r.offset)
        ? parseInt(r.offset, 16) : parseInt(r.offset, 10),
      len: r.len,
    }));
    try {
      const j = await melonFetch("/rom/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reads: normalized }),
      }) as { results: { offset: number; len: number; data: string }[] };

      const parts = j.results.map((r, i) => {
        const label = reads[i].label ?? `offset 0x${r.offset.toString(16).padStart(8, "0")}`;
        const bytes = hexToBytes(r.data);
        return `=== ${label} (${bytes.length} bytes @ 0x${r.offset.toString(16)}) ===\n${fmtBytes(bytes)}`;
      });
      return { content: [{ type: "text", text: parts.join("\n\n") }] };
    } catch (e) {
      return { content: [{ type: "text", text: `Error: ${e}` }] };
    }
  }
);

// ── Gen 4 PKME decryption (mirrored from tracker/src/lib/hgssMemory.ts) ───────

const BLOCK_ORDERS: readonly [number,number,number,number][] = [
  [0,1,2,3],[0,1,3,2],[0,2,1,3],[0,3,1,2],[0,2,3,1],[0,3,2,1],
  [1,0,2,3],[1,0,3,2],[2,0,1,3],[3,0,1,2],[2,0,3,1],[3,0,2,1],
  [1,2,0,3],[1,3,0,2],[2,1,0,3],[3,1,0,2],[2,3,0,1],[3,2,0,1],
  [1,2,3,0],[1,3,2,0],[2,1,3,0],[3,1,2,0],[2,3,1,0],[3,2,1,0],
];

function gen4Prng(seed: number): number {
  return (Math.imul(0x41C64E6D, seed) + 0x6073) >>> 0;
}

function u16(buf: Uint8Array, off: number) { return buf[off] | (buf[off+1] << 8); }
function u32(buf: Uint8Array, off: number) { return (buf[off] | (buf[off+1]<<8) | (buf[off+2]<<16) | (buf[off+3]<<24)) >>> 0; }

function decryptBlocks(data: Uint8Array, checksum: number): Uint8Array {
  const out = new Uint8Array(data);
  let seed = checksum;
  for (let i = 0; i < 0x40; i++) {
    seed = gen4Prng(seed);
    const key = (seed >>> 16) & 0xFFFF;
    const off = i * 2;
    const w = out[off] | (out[off+1] << 8);
    const d = w ^ key;
    out[off] = d & 0xFF; out[off+1] = (d >> 8) & 0xFF;
  }
  return out;
}

function decryptBattle(data: Uint8Array, pid: number): Uint8Array {
  const out = new Uint8Array(data);
  let seed = pid;
  for (let i = 0; i < 0x32; i++) {
    seed = gen4Prng(seed);
    const key = (seed >>> 16) & 0xFFFF;
    const off = i * 2;
    const w = out[off] | (out[off+1] << 8);
    const d = w ^ key;
    out[off] = d & 0xFF; out[off+1] = (d >> 8) & 0xFF;
  }
  return out;
}

const GEN4_CHARS: Record<number,string> = { 0xFFFF: "", 0x0000: "", 0x01FF: " " };
for (let i = 0; i < 26; i++) { GEN4_CHARS[0x012B+i] = String.fromCharCode(65+i); GEN4_CHARS[0x0145+i] = String.fromCharCode(97+i); }
for (let i = 0; i < 10; i++) GEN4_CHARS[0x0121+i] = String.fromCharCode(48+i);
GEN4_CHARS[0x014F] = "é";

function gen4Str(buf: Uint8Array, off: number, maxChars: number): string {
  let s = "";
  for (let i = 0; i < maxChars; i++) {
    const c = u16(buf, off + i*2);
    if (c === 0xFFFF) break;
    s += GEN4_CHARS[c] ?? `[${c.toString(16)}]`;
  }
  return s;
}

const NATURE_NAMES = ["Hardy","Lonely","Brave","Adamant","Naughty","Bold","Docile","Relaxed","Impish","Lax","Timid","Hasty","Serious","Jolly","Naive","Modest","Mild","Quiet","Bashful","Rash","Calm","Gentle","Sassy","Careful","Quirky"];

function parsePkme(buf: Uint8Array): Record<string, unknown> | null {
  if (buf.length < 0xEC) return null;
  const pid = u32(buf, 0x00);
  const checksum = u16(buf, 0x06);
  if (pid === 0 && checksum === 0) return null;

  const dec = decryptBlocks(buf.slice(0x08, 0x88), checksum);
  const orderIdx = ((pid >> 13) & 0x1F) % 24;
  const order = BLOCK_ORDERS[orderIdx];
  const blocks = [0,1,2,3].map(i => dec.slice(i*0x20, (i+1)*0x20));
  const A = blocks[order[0]], B = blocks[order[1]], C = blocks[order[2]], D = blocks[order[3]];
  const bs = decryptBattle(buf.slice(0x88, 0xEC), pid);

  const species = u16(A, 0x00);
  if (species === 0 || species > 493) return { raw_pid: `0x${pid.toString(16)}`, raw_checksum: `0x${checksum.toString(16)}`, species_raw: species, note: "invalid species" };

  const ivBits = u32(B, 0x10);
  return {
    species,
    nickname: gen4Str(C, 0x00, 10),
    level:    buf[0x88 + 0x04],  // unencrypted level byte at 0x8C
    nature:   NATURE_NAMES[pid % 25] ?? pid % 25,
    gender:   ((u32(A, 0x00+0x18) >> 30) & 0x3),  // ability/gender bits in A
    hp:       u16(bs, 0x06), maxHp: u16(bs, 0x08),
    moves:    [u16(B,0x00), u16(B,0x02), u16(B,0x04), u16(B,0x06)].filter(m=>m>0),
    metLocId: u16(D, 0x00),
    ivs: { hp:(ivBits)&0x1F, atk:(ivBits>>5)&0x1F, def:(ivBits>>10)&0x1F, spe:(ivBits>>15)&0x1F, spa:(ivBits>>20)&0x1F, spd:(ivBits>>25)&0x1F },
    evs: { hp:A[0x18], atk:A[0x19], def:A[0x1A], spe:A[0x1B], spa:A[0x1C], spd:A[0x1D] },
    pid: `0x${pid.toString(16)}`, checksum: `0x${checksum.toString(16)}`,
  };
}

// melon_read_pkme — read, decrypt, and parse a Gen 4 party slot from any address
server.tool(
  "melon_read_pkme",
  "Read, decrypt, and parse a Gen 4 PKME party slot (0xEC bytes) from the given RAM address. Returns species, nickname, level, moves, IVs, EVs, met-location, etc.",
  {
    addr: z.string().describe("RAM address of the 0xEC party slot (hex e.g. '0227c288' or decimal)"),
  },
  async ({ addr }) => {
    const addrNum = addr.startsWith("0x") || /^[0-9a-fA-F]+$/.test(addr)
      ? parseInt(addr, 16) : parseInt(addr, 10);
    try {
      const j = await melonFetch(`/memory/read?addr=${addrNum}&len=${0xEC}`) as { data: string };
      const bytes = new Uint8Array(hexToBytes(j.data));
      const parsed = parsePkme(bytes);
      if (!parsed) return { content: [{ type: "text", text: "Slot is empty (pid=0, checksum=0)" }] };
      return { content: [{ type: "text", text: JSON.stringify(parsed, null, 2) }] };
    } catch (e) {
      return { content: [{ type: "text", text: `Error: ${e}` }] };
    }
  }
);

// ── start ─────────────────────────────────────────────────────────────────────

const transport = new StdioServerTransport();
await server.connect(transport);
