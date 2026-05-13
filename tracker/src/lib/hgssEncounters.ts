// HGSS Nuzlocke encounter locations — ordered by game progression.
//
// encounterIdx: the u32 value at *(BATTLE_ACTIVE_PTR + 0x28) during a wild battle (battle_ctrl zone field).
// Each zone has a unique encounter_idx in HGSS US v1.0. Values confirmed empirically
// and cross-referenced from the HGSS zone table (projectpokemon.org/home/docs/gen-4/hgss-map-list-r27/).
//
// species: the 1-3 most common daytime grass/cave encounters.
//   HG-exclusive species listed first; SS-exclusive after "/".

export interface NuzlockeLocation {
  name: string;         // matches getLocationName() output for caughtLocation linking
  encounterIdx?: number[]; // encounter table indices for this zone (one per floor/area)
  region: "johto" | "kanto";
  species: number[];    // dex IDs of common encounters
  surfOnly?: boolean;   // true = encounter via surfing, not walking
}

// Ordered by typical progression
export const NUZLOCKE_LOCATIONS: NuzlockeLocation[] = [
  // ── Johto ────────────────────────────────────────────────────────────────────
  { name: "Route 29",      encounterIdx: [1],       region: "johto", species: [161, 16, 19]          }, // Sentret, Pidgey, Rattata
  { name: "Route 46",      encounterIdx: [68],      region: "johto", species: [74, 19, 21]            }, // Geodude, Rattata, Spearow
  { name: "Route 30",      encounterIdx: [3],       region: "johto", species: [10, 13, 16, 163]       }, // Caterpie/Weedle, Pidgey, Hoothoot
  { name: "Route 31",      encounterIdx: [14],      region: "johto", species: [69, 43, 10, 13]        }, // Bellsprout/Oddish, Caterpie/Weedle
  { name: "Dark Cave",     encounterIdx: [40],      region: "johto", species: [41, 74, 202]           }, // Zubat, Geodude, Wobbuffet
  { name: "Violet City",                            region: "johto", species: []                      }, // no wild grass
  { name: "Sprout Tower",                           region: "johto", species: [69, 43]                }, // Bellsprout/Oddish
  { name: "Union Cave",                             region: "johto", species: [19, 74, 95, 194]       }, // Rattata, Geodude, Onix, Wooper
  { name: "Slowpoke Well",                          region: "johto", species: [79, 41]                }, // Slowpoke, Zubat
  { name: "Route 33",      encounterIdx: [17],      region: "johto", species: [19, 23, 27]            }, // Rattata, Ekans/Sandshrew
  { name: "Ilex Forest",   encounterIdx: [20],      region: "johto", species: [10, 13, 43, 69, 54]   }, // Caterpie/Weedle, Oddish/Bellsprout, Psyduck
  { name: "Route 34",      encounterIdx: [21],      region: "johto", species: [96, 19, 63]            }, // Drowzee, Rattata, Abra
  { name: "Route 35",      encounterIdx: [22],      region: "johto", species: [96, 29, 32]            }, // Drowzee, Nidoran♀/♂
  { name: "National Park",                          region: "johto", species: [10, 13, 191]           }, // Caterpie/Weedle, Sunkern
  { name: "Route 36",      encounterIdx: [25],      region: "johto", species: [29, 32, 58, 37, 234]  }, // Nidoran, Growlithe/Vulpix, Stantler
  { name: "Route 37",      encounterIdx: [26],      region: "johto", species: [234, 58, 37, 163]     }, // Stantler, Growlithe/Vulpix, Hoothoot
  { name: "Burned Tower",  encounterIdx: [28],      region: "johto", species: [19, 41, 109]          }, // Rattata, Zubat, Koffing
  { name: "Route 38",      encounterIdx: [38],      region: "johto", species: [128, 241, 81]         }, // Tauros, Miltank, Magnemite
  { name: "Route 39",      encounterIdx: [39],      region: "johto", species: [128, 241, 81]         }, // Tauros, Miltank, Magnemite
  { name: "Route 40",      encounterIdx: [41],      region: "johto", species: [72, 73],       surfOnly: true }, // Tentacool, Tentacruel
  { name: "Whirl Islands", encounterIdx: [43],      region: "johto", species: [86, 41, 116]          }, // Seel, Zubat, Horsea
  { name: "Route 41",      encounterIdx: [42],      region: "johto", species: [72, 226, 73],  surfOnly: true }, // Tentacool, Mantine, Tentacruel
  { name: "Route 42",      encounterIdx: [52],      region: "johto", species: [179, 180, 183]        }, // Mareep, Flaaffy, Marill
  { name: "Mt. Mortar",    encounterIdx: [53],      region: "johto", species: [19, 74, 66, 183]      }, // Rattata, Geodude, Machop, Marill
  { name: "Route 43",      encounterIdx: [57],      region: "johto", species: [203, 29, 32]          }, // Girafarig, Nidoran♀/♂
  { name: "Lake of Rage",  encounterIdx: [85],      region: "johto", species: [129, 130],    surfOnly: true }, // Magikarp, (shiny) Gyarados event
  { name: "Route 44",      encounterIdx: [59],      region: "johto", species: [70, 108]              }, // Weepinbell, Lickitung
  { name: "Ice Path",      encounterIdx: [60],      region: "johto", species: [124, 41, 220]         }, // Jynx, Zubat, Swinub
  { name: "Dragon's Den",                           region: "johto", species: [129, 147],    surfOnly: true }, // Magikarp, Dratini
  { name: "Route 45",      encounterIdx: [67],      region: "johto", species: [74, 75, 111]          }, // Geodude, Graveler, Rhyhorn
  { name: "Route 47",      encounterIdx: [71],      region: "johto", species: [164, 241, 22]         }, // Noctowl, Miltank, Fearow
  { name: "Route 48",      encounterIdx: [102],     region: "johto", species: [128, 22, 114]         }, // Tauros, Fearow, Tangela
  { name: "Cliff Cave",                             region: "johto", species: [74, 41, 217]          }, // Geodude, Zubat, Ursaring
  { name: "Ruins of Alph", encounterIdx: [9],       region: "johto", species: [201]                  }, // Unown
  { name: "Mt. Silver",                             region: "johto", species: [42, 246, 77]          }, // Golbat, Larvitar, Ponyta
  { name: "Mt. Silver Cave", encounterIdx: [86],    region: "johto", species: [41, 74]               }, // Zubat, Geodude

  // ── Kanto ────────────────────────────────────────────────────────────────────
  { name: "Route 27",      encounterIdx: [104],     region: "kanto", species: [128, 72]              }, // Tauros, Tentacool
  { name: "Route 26",      encounterIdx: [103],     region: "kanto", species: [128, 59, 38]          }, // Tauros, Arcanine/Ninetales
  { name: "Route 28",      encounterIdx: [105],     region: "kanto", species: [74, 59, 38]           }, // Geodude, Arcanine/Ninetales
  { name: "Route 22",      encounterIdx: [129],     region: "kanto", species: [56, 21]               }, // Mankey, Spearow
  { name: "Viridian Forest", encounterIdx: [143],   region: "kanto", species: [10, 13, 25]           }, // Caterpie/Weedle, Pikachu
  { name: "Route 2",       encounterIdx: [112],     region: "kanto", species: [10, 13, 16]           }, // Caterpie/Weedle, Pidgey
  { name: "Route 3",       encounterIdx: [113],     region: "kanto", species: [21, 39, 16]           }, // Spearow, Jigglypuff, Pidgey
  { name: "Mt. Moon",      encounterIdx: [106],     region: "kanto", species: [41, 74, 35]           }, // Zubat, Geodude, Clefairy
  { name: "Route 4",       encounterIdx: [114],     region: "kanto", species: [21, 23, 27]           }, // Spearow, Ekans/Sandshrew
  { name: "Route 24",      encounterIdx: [130],     region: "kanto", species: [10, 13, 63]           }, // Caterpie/Weedle, Abra
  { name: "Route 25",      encounterIdx: [131],     region: "kanto", species: [10, 13, 63]           }, // Caterpie/Weedle, Abra
  { name: "Route 5",       encounterIdx: [115],     region: "kanto", species: [16, 39, 43, 69]       }, // Pidgey, Jigglypuff, Oddish/Bellsprout
  { name: "Route 6",       encounterIdx: [116],     region: "kanto", species: [16, 96]               }, // Pidgey, Drowzee
  { name: "Route 9",       encounterIdx: [119],     region: "kanto", species: [19, 21]               }, // Rattata, Spearow
  { name: "Route 10",      encounterIdx: [120],     region: "kanto", species: [100, 81]              }, // Voltorb, Magnemite
  { name: "Rock Tunnel",   encounterIdx: [108],     region: "kanto", species: [41, 74, 66]           }, // Zubat, Geodude, Machop
  { name: "Route 7",       encounterIdx: [117],     region: "kanto", species: [58, 37, 19]           }, // Growlithe/Vulpix, Rattata
  { name: "Route 8",       encounterIdx: [118],     region: "kanto", species: [58, 37, 19]           }, // Growlithe/Vulpix, Rattata
  { name: "Route 11",      encounterIdx: [121],     region: "kanto", species: [23, 27, 96]           }, // Ekans/Sandshrew, Drowzee
  { name: "Route 12",      encounterIdx: [92],      region: "kanto", species: [16, 23, 27]           }, // Pidgey, Ekans/Sandshrew
  { name: "Route 13",      encounterIdx: [122],     region: "kanto", species: [203, 132, 19]         }, // Girafarig, Ditto, Rattata
  { name: "Route 14",      encounterIdx: [123],     region: "kanto", species: [132, 16]              }, // Ditto, Pidgey
  { name: "Route 15",      encounterIdx: [124],     region: "kanto", species: [44, 70, 132]          }, // Gloom/Weepinbell, Ditto
  { name: "Route 16",                               region: "kanto", species: [20, 84]               }, // Raticate, Doduo
  { name: "Route 17",      encounterIdx: [126],     region: "kanto", species: [19, 84]               }, // Rattata, Doduo
  { name: "Route 18",      encounterIdx: [127],     region: "kanto", species: [19, 84]               }, // Rattata, Doduo
  { name: "Route 21",      encounterIdx: [128],     region: "kanto", species: [114, 20]              }, // Tangela, Raticate
  { name: "Route 23",                               region: "kanto", species: [23, 27, 22]           }, // Ekans/Sandshrew, Fearow
  { name: "Victory Road",  encounterIdx: [110],     region: "kanto", species: [74, 95, 66]           }, // Geodude, Onix, Machop
];

export const LOCATION_NAME_SET = new Set(NUZLOCKE_LOCATIONS.map(l => l.name));

// Flat lookup: encounter_idx → location name, built at module load time
const ENCOUNTER_IDX_MAP: Map<number, string> = new Map(
  NUZLOCKE_LOCATIONS.flatMap(l =>
    (l.encounterIdx ?? []).map(idx => [idx, l.name] as [number, string])
  )
);

/** Find a location by its encounter_idx (the zone identifier read from battle ctrl). */
export function getLocationByEncounterIdx(idx: number): NuzlockeLocation | undefined {
  const name = ENCOUNTER_IDX_MAP.get(idx);
  return name ? NUZLOCKE_LOCATIONS.find(l => l.name === name) : undefined;
}

/**
 * Returns the location name for a given encounter_idx, or [] if unknown.
 * Always returns 0 or 1 entries since each encounter_idx is unique per zone.
 */
export function getLocationsForEncounterIdx(idx: number): string[] {
  const loc = getLocationByEncounterIdx(idx);
  return loc ? [loc.name] : [];
}

/**
 * Resolve which nuzlocke location a missed wild battle occurred at.
 * Returns the location name, or null if the encounter_idx is unrecognised.
 */
export function getMissLocation(
  encounterIdx: number,
): string | null {
  return getLocationByEncounterIdx(encounterIdx)?.name ?? null;
}
