// Static battle roster and types — safe to import in client components.
// ROM-reading code lives in hgssTrainers.ts (server-only).

export interface TrainerMon {
  species: number;
  level: number;
  item?: number;
  moves?: number[];
}

export interface TrainerData {
  id: number;
  name: string;
  trainerClass: number;
  party: TrainerMon[];
}

export type BattleKind = "rival" | "gym" | "e4" | "champion" | "rocket" | "story" | "red";

export type PlayerStarter = "chikorita" | "cyndaquil" | "totodile";

export interface BattleEntry {
  id: number;
  slug: string;
  name: string;
  title: string;
  location: string;
  kind: BattleKind;
  region: "johto" | "kanto" | "shared";
  badgeIndex?: number;
  aceLevel: number;
  aceSpecies: number;
  types: string[];
  playerStarter?: PlayerStarter;
}

export const IMPORTANT_BATTLES: BattleEntry[] = [
  // ── Rival (Silver) — 3 variants per fight based on player's starter ────────
  // playerStarter = the starter the *player* chose (Silver picks the counter)
  //   totodile  → Silver has Chikorita → Bayleef  → Meganium
  //   chikorita → Silver has Cyndaquil → Quilava  → Typhlosion
  //   cyndaquil → Silver has Totodile  → Croconaw → Feraligatr

  // Fight 1 – Cherrygrove City (Route 29)
  { id: 265, slug: "rival-cherrygrove-totodile",  playerStarter: "totodile",  name: "Silver", title: "Rival", location: "Cherrygrove City", kind: "rival", region: "johto", aceLevel:  5, aceSpecies: 152, types: ["grass"]  },
  { id:   2, slug: "rival-cherrygrove-chikorita", playerStarter: "chikorita", name: "Silver", title: "Rival", location: "Cherrygrove City", kind: "rival", region: "johto", aceLevel:  5, aceSpecies: 155, types: ["fire"]   },
  { id:   3, slug: "rival-cherrygrove-cyndaquil", playerStarter: "cyndaquil", name: "Silver", title: "Rival", location: "Cherrygrove City", kind: "rival", region: "johto", aceLevel:  5, aceSpecies: 158, types: ["water"]  },

  // Fight 2 – Azalea Town
  { id:   1, slug: "rival-azalea-totodile",  playerStarter: "totodile",  name: "Silver", title: "Rival", location: "Azalea Town", kind: "rival", region: "johto", aceLevel: 18, aceSpecies: 153, types: ["grass"]  },
  { id: 266, slug: "rival-azalea-chikorita", playerStarter: "chikorita", name: "Silver", title: "Rival", location: "Azalea Town", kind: "rival", region: "johto", aceLevel: 18, aceSpecies: 156, types: ["fire"]   },
  { id: 269, slug: "rival-azalea-cyndaquil", playerStarter: "cyndaquil", name: "Silver", title: "Rival", location: "Azalea Town", kind: "rival", region: "johto", aceLevel: 18, aceSpecies: 159, types: ["water"]  },

  // Fight 3 – Burned Tower
  { id: 263, slug: "rival-burned-totodile",  playerStarter: "totodile",  name: "Silver", title: "Rival", location: "Burned Tower", kind: "rival", region: "johto", aceLevel: 22, aceSpecies: 153, types: ["grass"]  },
  { id: 267, slug: "rival-burned-chikorita", playerStarter: "chikorita", name: "Silver", title: "Rival", location: "Burned Tower", kind: "rival", region: "johto", aceLevel: 22, aceSpecies: 156, types: ["fire"]   },
  { id: 270, slug: "rival-burned-cyndaquil", playerStarter: "cyndaquil", name: "Silver", title: "Rival", location: "Burned Tower", kind: "rival", region: "johto", aceLevel: 22, aceSpecies: 159, types: ["water"]  },

  // Fight 4 – Radio Tower (Goldenrod City)
  { id: 288, slug: "rival-radio-tower-totodile",  playerStarter: "totodile",  name: "Silver", title: "Rival", location: "Radio Tower", kind: "rival", region: "johto", aceLevel: 34, aceSpecies: 154, types: ["grass"]  },
  { id: 289, slug: "rival-radio-tower-chikorita", playerStarter: "chikorita", name: "Silver", title: "Rival", location: "Radio Tower", kind: "rival", region: "johto", aceLevel: 34, aceSpecies: 157, types: ["fire"]   },
  { id: 271, slug: "rival-radio-tower-cyndaquil", playerStarter: "cyndaquil", name: "Silver", title: "Rival", location: "Radio Tower", kind: "rival", region: "johto", aceLevel: 32, aceSpecies: 160, types: ["water"]  },

  // Fight 5 – Victory Road
  { id: 264, slug: "rival-victory-rd-totodile",  playerStarter: "totodile",  name: "Silver", title: "Rival", location: "Victory Road", kind: "rival", region: "johto", aceLevel: 40, aceSpecies: 154, types: ["grass"]  },
  { id: 268, slug: "rival-victory-rd-chikorita", playerStarter: "chikorita", name: "Silver", title: "Rival", location: "Victory Road", kind: "rival", region: "johto", aceLevel: 40, aceSpecies: 157, types: ["fire"]   },
  { id: 272, slug: "rival-victory-rd-cyndaquil", playerStarter: "cyndaquil", name: "Silver", title: "Rival", location: "Victory Road", kind: "rival", region: "johto", aceLevel: 40, aceSpecies: 160, types: ["water"]  },

  // Fight 6 – Mt. Moon (Kanto, Monday nights)
  { id: 285, slug: "rival-mt-moon-totodile",  playerStarter: "totodile",  name: "Silver", title: "Rival", location: "Mt. Moon", kind: "rival", region: "kanto", aceLevel: 50, aceSpecies: 154, types: ["grass"]  },
  { id: 286, slug: "rival-mt-moon-chikorita", playerStarter: "chikorita", name: "Silver", title: "Rival", location: "Mt. Moon", kind: "rival", region: "kanto", aceLevel: 50, aceSpecies: 157, types: ["fire"]   },
  { id: 287, slug: "rival-mt-moon-cyndaquil", playerStarter: "cyndaquil", name: "Silver", title: "Rival", location: "Mt. Moon", kind: "rival", region: "kanto", aceLevel: 50, aceSpecies: 160, types: ["water"]  },

  // ── Johto Gym Leaders ───────────────────────────────────────────────────────
  { id:  20, slug: "falkner",  name: "Falkner",  title: "Gym Leader", location: "Violet City",     kind: "gym", region: "johto", badgeIndex:  0, aceLevel: 13, aceSpecies:  17, types: ["flying"]   },
  { id:  21, slug: "bugsy",    name: "Bugsy",     title: "Gym Leader", location: "Azalea Town",     kind: "gym", region: "johto", badgeIndex:  1, aceLevel: 17, aceSpecies: 123, types: ["bug"]      },
  { id:  30, slug: "whitney",  name: "Whitney",   title: "Gym Leader", location: "Goldenrod City",  kind: "gym", region: "johto", badgeIndex:  2, aceLevel: 19, aceSpecies: 241, types: ["normal"]   },
  { id:  31, slug: "morty",    name: "Morty",     title: "Gym Leader", location: "Ecruteak City",   kind: "gym", region: "johto", badgeIndex:  3, aceLevel: 25, aceSpecies:  94, types: ["ghost"]    },
  { id:  34, slug: "chuck",    name: "Chuck",     title: "Gym Leader", location: "Cianwood City",   kind: "gym", region: "johto", badgeIndex:  4, aceLevel: 30, aceSpecies:  62, types: ["fighting"] },
  { id:  33, slug: "jasmine",  name: "Jasmine",   title: "Gym Leader", location: "Olivine City",    kind: "gym", region: "johto", badgeIndex:  5, aceLevel: 35, aceSpecies: 208, types: ["steel"]    },
  { id:  32, slug: "pryce",    name: "Pryce",     title: "Gym Leader", location: "Mahogany Town",   kind: "gym", region: "johto", badgeIndex:  6, aceLevel: 34, aceSpecies: 221, types: ["ice"]      },
  { id:  35, slug: "clair",    name: "Clair",     title: "Gym Leader", location: "Blackthorn City", kind: "gym", region: "johto", badgeIndex:  7, aceLevel: 41, aceSpecies: 230, types: ["dragon"]   },

  // ── Rocket Executives ──────────────────────────────────────────────────────
  { id: 486, slug: "proton-slowpoke",  name: "Proton",  title: "Team Rocket", location: "Slowpoke Well",  kind: "rocket", region: "johto", aceLevel: 16, aceSpecies:  42, types: ["poison"]  },
  { id: 487, slug: "petrel-radio",     name: "Petrel",  title: "Team Rocket", location: "Radio Tower",    kind: "rocket", region: "johto", aceLevel: 30, aceSpecies: 110, types: ["poison"]  },
  { id: 478, slug: "ariana-mahogany",  name: "Ariana",  title: "Team Rocket", location: "Mahogany HQ",    kind: "rocket", region: "johto", aceLevel: 30, aceSpecies:  24, types: ["poison"]  },
  { id: 485, slug: "archer-radio",     name: "Archer",  title: "Team Rocket", location: "Radio Tower",    kind: "rocket", region: "johto", aceLevel: 38, aceSpecies: 229, types: ["poison"]  },

  // ── Elite Four + Lance ──────────────────────────────────────────────────────
  { id: 245, slug: "will",    name: "Will",    title: "Elite Four",  location: "Indigo Plateau", kind: "e4",       region: "shared", aceLevel: 42, aceSpecies: 178, types: ["psychic"]  },
  { id: 247, slug: "koga",    name: "Koga",    title: "Elite Four",  location: "Indigo Plateau", kind: "e4",       region: "shared", aceLevel: 44, aceSpecies: 169, types: ["poison"]   },
  { id: 418, slug: "bruno",   name: "Bruno",   title: "Elite Four",  location: "Indigo Plateau", kind: "e4",       region: "shared", aceLevel: 46, aceSpecies:  68, types: ["fighting"] },
  { id: 246, slug: "karen",   name: "Karen",   title: "Elite Four",  location: "Indigo Plateau", kind: "e4",       region: "shared", aceLevel: 47, aceSpecies: 229, types: ["dark"]     },
  { id: 244, slug: "lance",   name: "Lance",   title: "Champion",    location: "Indigo Plateau", kind: "champion", region: "shared", aceLevel: 50, aceSpecies: 149, types: ["dragon"]   },

  // ── Kanto Gym Leaders ───────────────────────────────────────────────────────
  { id: 253, slug: "brock",    name: "Brock",     title: "Gym Leader", location: "Pewter City",     kind: "gym", region: "kanto", badgeIndex:  8, aceLevel: 55, aceSpecies: 464, types: ["rock"]     },
  { id: 254, slug: "misty",    name: "Misty",     title: "Gym Leader", location: "Cerulean City",   kind: "gym", region: "kanto", badgeIndex:  9, aceLevel: 60, aceSpecies: 121, types: ["water"]    },
  { id: 255, slug: "lt-surge", name: "Lt. Surge", title: "Gym Leader", location: "Vermilion City",  kind: "gym", region: "kanto", badgeIndex: 10, aceLevel: 53, aceSpecies:  26, types: ["electric"] },
  { id: 256, slug: "erika",    name: "Erika",     title: "Gym Leader", location: "Celadon City",    kind: "gym", region: "kanto", badgeIndex: 11, aceLevel: 53, aceSpecies: 182, types: ["grass"]    },
  { id: 257, slug: "janine",   name: "Janine",    title: "Gym Leader", location: "Fuchsia City",    kind: "gym", region: "kanto", badgeIndex: 12, aceLevel: 50, aceSpecies: 169, types: ["poison"]   },
  { id: 258, slug: "sabrina",  name: "Sabrina",   title: "Gym Leader", location: "Saffron City",    kind: "gym", region: "kanto", badgeIndex: 13, aceLevel: 53, aceSpecies: 196, types: ["psychic"]  },
  { id: 259, slug: "blaine",   name: "Blaine",    title: "Gym Leader", location: "Cinnabar Island", kind: "gym", region: "kanto", badgeIndex: 14, aceLevel: 57, aceSpecies: 467, types: ["fire"]     },
  { id: 261, slug: "blue",     name: "Blue",      title: "Gym Leader", location: "Viridian City",   kind: "gym", region: "kanto", badgeIndex: 15, aceLevel: 58, aceSpecies:  18, types: ["normal"]   },

  // ── Red ─────────────────────────────────────────────────────────────────────
  { id: 260, slug: "red", name: "Red", title: "Pokémon Trainer", location: "Mt. Silver", kind: "red", region: "kanto", aceLevel: 88, aceSpecies: 25, types: ["fire", "water", "grass"] },
];

export const BATTLES_BY_SLUG = Object.fromEntries(IMPORTANT_BATTLES.map(b => [b.slug, b]));
export const BATTLES_BY_ID   = Object.fromEntries(IMPORTANT_BATTLES.map(b => [b.id,   b]));
