"use client";

import { createContext, useContext } from "react";
import type { Pokemon } from "@/types/hgss";

export interface TeamContextValue {
  /** Max of any single stat value across the whole team — used to normalize stat bars */
  maxStat: number;
}

export const TeamContext = createContext<TeamContextValue | null>(null);

export function useTeamContext(): TeamContextValue | null {
  return useContext(TeamContext);
}

/** Compute maxStat from a list of Pokemon */
export function teamMaxStat(party: Pokemon[]): number {
  let max = 1;
  for (const p of party) {
    if (!p.stats) continue;
    for (const v of Object.values(p.stats)) {
      if (v > max) max = v;
    }
  }
  return max;
}
