// Usage: npx tsx scripts/diff-battle-snaps.ts <snap1.json> <snap2.json>
// Diffs two battle-start snapshots and prints bytes that differ,
// grouped by region. Use this to find the battle-type flag.

import { readFileSync } from "fs";

const [,, f1, f2] = process.argv;
if (!f1 || !f2) {
  console.error("Usage: npx tsx scripts/diff-battle-snaps.ts <snap1.json> <snap2.json>");
  process.exit(1);
}

const s1 = JSON.parse(readFileSync(f1, "utf8")) as { snapIndex: number; regions: Record<string, string> };
const s2 = JSON.parse(readFileSync(f2, "utf8")) as { snapIndex: number; regions: Record<string, string> };

console.log(`Diffing snap ${s1.snapIndex} vs snap ${s2.snapIndex}\n`);

const SNAP_REGIONS = [
  { label: "battle-flag-wide",    addr: 0x022374A0 },
  { label: "battle-engine-setup", addr: 0x021DD380 },
  { label: "enemy-ptr-area",      addr: 0x022A6B00 },
  { label: "base-ptr-area",       addr: 0x0226F200 },
  { label: "trainer-block",       addr: 0x0227C1F0 },
];

for (const { label, addr } of SNAP_REGIONS) {
  const hex1 = s1.regions[label] ?? "";
  const hex2 = s2.regions[label] ?? "";
  const b1 = Buffer.from(hex1, "hex");
  const b2 = Buffer.from(hex2, "hex");
  const len = Math.min(b1.length, b2.length);

  const diffs: { offset: number; v1: number; v2: number }[] = [];
  for (let i = 0; i < len; i++) {
    if (b1[i] !== b2[i]) diffs.push({ offset: i, v1: b1[i], v2: b2[i] });
  }

  if (diffs.length === 0) {
    console.log(`[${label}] identical`);
    continue;
  }

  console.log(`[${label}] ${diffs.length} byte(s) differ:`);
  for (const { offset, v1, v2 } of diffs) {
    const absAddr = (addr + offset).toString(16).toUpperCase().padStart(8, "0");
    const ctx1 = b1.slice(Math.max(0, offset - 2), offset + 6).toString("hex").match(/../g)!.join(" ");
    const ctx2 = b2.slice(Math.max(0, offset - 2), offset + 6).toString("hex").match(/../g)!.join(" ");
    console.log(`  0x${absAddr}  snap1=0x${v1.toString(16).padStart(2,"0")}  snap2=0x${v2.toString(16).padStart(2,"0")}  [${ctx1}] vs [${ctx2}]`);
  }
  console.log();
}
