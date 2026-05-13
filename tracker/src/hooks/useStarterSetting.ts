"use client";

import { useState, useEffect } from "react";
import type { PlayerStarter } from "@/lib/hgssData";

const KEY = "hgss-player-starter";
const DEFAULT: PlayerStarter = "totodile";

export function useStarterSetting(): [PlayerStarter, (s: PlayerStarter) => void] {
  const [starter, setStarterState] = useState<PlayerStarter>(DEFAULT);

  useEffect(() => {
    const stored = localStorage.getItem(KEY);
    if (stored === "chikorita" || stored === "cyndaquil" || stored === "totodile") {
      setStarterState(stored);
    }
  }, []);

  function setStarter(s: PlayerStarter) {
    localStorage.setItem(KEY, s);
    setStarterState(s);
  }

  return [starter, setStarter];
}
