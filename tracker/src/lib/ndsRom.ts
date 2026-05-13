// NDS ROM file system navigator + NARC archive parser
// Used server-side to read trainer data directly from the HGSS ROM file.

import fs from "fs";
import os from "os";
import path from "path";

// ── Buffer helpers ────────────────────────────────────────────────────────────
function u8(b: Buffer, o: number)  { return b[o]; }
function u16(b: Buffer, o: number) { return b.readUInt16LE(o); }
function u32(b: Buffer, o: number) { return b.readUInt32LE(o); }

// ── NDS ROM file-system navigator ─────────────────────────────────────────────
export class NdsRom {
  private readonly rom: Buffer;
  private readonly fntBase: number;
  private readonly fatBase: number;

  constructor(rom: Buffer) {
    this.rom    = rom;
    this.fntBase = u32(rom, 0x40);
    this.fatBase = u32(rom, 0x48);
  }

  static open(romPath: string): NdsRom {
    return new NdsRom(fs.readFileSync(romPath));
  }

  /** Return raw bytes of the file at the given slash-separated ROM path. */
  getFile(filePath: string): Buffer {
    const id = this.resolveId(filePath.split("/").filter(Boolean), 0xF000, 0);
    if (id < 0) throw new Error(`ROM file not found: ${filePath}`);
    return this.readById(id);
  }

  private dirEntry(dirId: number) {
    const base = this.fntBase + (dirId & 0x0FFF) * 8;
    return { subtableOff: u32(this.rom, base), firstFileId: u16(this.rom, base + 4) };
  }

  private resolveId(parts: string[], dirId: number, depth: number): number {
    const { subtableOff, firstFileId } = this.dirEntry(dirId);
    let pos = this.fntBase + subtableOff;
    let fileId = firstFileId;

    while (true) {
      const typeLen = u8(this.rom, pos++);
      if (typeLen === 0) return -1;

      const isDir = (typeLen & 0x80) !== 0;
      const len   = typeLen & 0x7F;
      const name  = this.rom.slice(pos, pos + len).toString("ascii");
      pos += len;

      if (isDir) {
        const childId = u16(this.rom, pos);
        pos += 2;
        if (name === parts[depth])
          return depth === parts.length - 1
            ? -1
            : this.resolveId(parts, childId, depth + 1);
      } else {
        if (name === parts[depth] && depth === parts.length - 1) return fileId;
        fileId++;
      }
    }
  }

  private readById(fileId: number): Buffer {
    const base  = this.fatBase + fileId * 8;
    const start = u32(this.rom, base);
    const end   = u32(this.rom, base + 4);
    return this.rom.slice(start, end);
  }
}

// ── NARC archive (Nintendo ARChive) ───────────────────────────────────────────
// Each NARC contains N sub-files indexed 0..N-1.
export class Narc {
  private readonly data: Buffer;
  private readonly fatBase: number;
  private readonly dataBase: number;
  readonly fileCount: number;

  constructor(data: Buffer) {
    if (data.slice(0, 4).toString("ascii") !== "NARC")
      throw new Error("Not a NARC archive");

    // BTAF section starts at 0x10
    const btafSize    = u32(data, 0x14);
    this.fileCount    = u16(data, 0x18);
    this.fatBase      = 0x1C; // FAT entries start right after BTAF header

    // BTNF section immediately after BTAF
    const btnfOff  = 0x10 + btafSize;
    const btnfSize = u32(data, btnfOff + 4);

    // GMIF section: file data starts 8 bytes into the section
    const gmifOff  = btnfOff + btnfSize;
    this.dataBase  = gmifOff + 8;
    this.data      = data;
  }

  /** Get the bytes of sub-file at the given 0-based index. */
  get(index: number): Buffer {
    if (index < 0 || index >= this.fileCount)
      throw new RangeError(`NARC index ${index} out of range (${this.fileCount} files)`);
    const base  = this.fatBase + index * 8;
    const start = u32(this.data, base);
    const end   = u32(this.data, base + 4);
    return this.data.slice(this.dataBase + start, this.dataBase + end);
  }
}

// ── ROM path discovery ────────────────────────────────────────────────────────
/** Try to locate the HGSS ROM via env var or MelonDS config. */
export function findRomPath(): string | null {
  // 1. Explicit env override
  if (process.env.HGSS_ROM_PATH) {
    const p = process.env.HGSS_ROM_PATH;
    if (fs.existsSync(p)) return p;
  }

  // 2. Scan MelonDS config for recently opened ROMs
  const cfgCandidates = [
    path.join(os.homedir(), "Library", "Application Support", "melonDS", "melonDS.ini"),
    path.join(os.homedir(), ".config", "melonDS", "melonDS.ini"),
    path.join(process.env["APPDATA"] ?? "", "melonDS", "melonDS.ini"),
  ];

  for (const cfg of cfgCandidates) {
    if (!fs.existsSync(cfg)) continue;
    const text = fs.readFileSync(cfg, "utf8");
    // RecentROM0 / RecentROMN entries
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^RecentROM\d+\s*=\s*(.+)$/);
      if (m) {
        const p = m[1].trim();
        if (fs.existsSync(p)) return p;
      }
    }
  }

  return null;
}
