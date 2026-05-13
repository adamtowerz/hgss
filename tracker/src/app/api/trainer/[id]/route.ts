import { NextRequest, NextResponse } from "next/server";
import { fetchTrainerFromMelonDS } from "@/lib/hgssRomApi";
import { readTrainerFromRom, BATTLES_BY_ID } from "@/lib/hgssTrainers";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: idStr } = await params;
  const id = parseInt(idStr, 10);
  if (isNaN(id)) return NextResponse.json({ error: "invalid id" }, { status: 400 });

  const meta = BATTLES_BY_ID[id];

  // Try live MelonDS ROM API first, fall back to file-based ROM reader
  let trainer = await fetchTrainerFromMelonDS(id);
  if (!trainer) trainer = readTrainerFromRom(id);

  if (!trainer && !meta) return NextResponse.json({ error: "not found" }, { status: 404 });

  return NextResponse.json({ meta: meta ?? null, trainer });
}
