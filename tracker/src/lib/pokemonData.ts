// HGSS-specific game data — locations, gyms, badges

export const LOCATION_NAMES: Record<number, string> = {
  // HGSS met-location IDs (confirmed empirically: 299 = Route 29 from Sentret catch)
  // These IDs differ from the old DPPt-style numbering below
  // Johto towns
  270: "New Bark Town", 271: "Cherrygrove City", 272: "Violet City",
  273: "Azalea Town",   274: "Goldenrod City",   275: "Ecruteak City",
  276: "Olivine City",  277: "Cianwood City",    278: "Mahogany Town",
  279: "Blackthorn City",
  // Johto routes (confirmed: 299 = Route 29)
  299: "Route 29", 300: "Route 30", 301: "Route 31", 302: "Route 32",
  303: "Route 33", 304: "Route 34", 305: "Route 35", 306: "Route 36",
  307: "Route 37", 308: "Route 38", 309: "Route 39", 310: "Route 40",
  311: "Route 41", 312: "Route 42", 313: "Route 43", 314: "Route 44",
  315: "Route 45", 316: "Route 46", 317: "Route 47", 318: "Route 48",
  // Johto dungeons/landmarks
  319: "Dark Cave",      320: "Sprout Tower",   321: "Ruins of Alph",
  322: "Union Cave",     323: "Slowpoke Well",  324: "Ilex Forest",
  325: "National Park",  326: "Burned Tower",   327: "Bell Tower",
  328: "Whirl Islands",  329: "Mt. Mortar",     330: "Ice Path",
  331: "Cliff Cave",     332: "Mt. Silver Cave",
  // Kanto towns
  333: "Pallet Town",   334: "Viridian City",  335: "Pewter City",
  336: "Cerulean City", 337: "Lavender Town",  338: "Vermilion City",
  339: "Celadon City",  340: "Fuchsia City",   341: "Saffron City",
  342: "Cinnabar Island", 343: "Indigo Plateau",
  // Kanto routes
  344: "Route 1",  345: "Route 2",  346: "Route 3",  347: "Route 4",
  348: "Route 5",  349: "Route 6",  350: "Route 7",  351: "Route 8",
  352: "Route 9",  353: "Route 10", 354: "Route 11", 355: "Route 12",
  356: "Route 13", 357: "Route 14", 358: "Route 15", 359: "Route 16",
  360: "Route 17", 361: "Route 18", 362: "Route 19", 363: "Route 20",
  364: "Route 21", 365: "Route 22", 366: "Route 23", 367: "Route 24",
  368: "Route 25", 369: "Route 26", 370: "Route 27", 371: "Route 28",
  // Kanto dungeons
  372: "Viridian Forest", 373: "Mt. Moon", 374: "Rock Tunnel",
  375: "Power Plant",     376: "Safari Zone", 377: "Seafoam Islands",
  378: "Victory Road",    379: "Mt. Silver",
  // Special
  254: "Pokémon Day Care",  // egg hatched/day care
};

export interface GymLeaderData {
  name: string;
  location: string;
  badge: string;
  aceLevel: number;
  types: string[];     // PokeAPI type names (lowercase)
  badgeIndex: number;  // 0-15 (0-7 johto, 8-15 kanto)
  region: "johto" | "kanto";
}

export const GYM_LEADERS: GymLeaderData[] = [
  { name: "Falkner",   location: "Violet City",    badge: "Zephyr Badge",   aceLevel: 17, types: ["flying"],          badgeIndex: 0,  region: "johto" },
  { name: "Bugsy",     location: "Azalea Town",     badge: "Hive Badge",     aceLevel: 17, types: ["bug"],             badgeIndex: 1,  region: "johto" },
  { name: "Whitney",   location: "Goldenrod City",  badge: "Plain Badge",    aceLevel: 20, types: ["normal"],          badgeIndex: 2,  region: "johto" },
  { name: "Morty",     location: "Ecruteak City",   badge: "Fog Badge",      aceLevel: 25, types: ["ghost"],           badgeIndex: 3,  region: "johto" },
  { name: "Chuck",     location: "Cianwood City",   badge: "Storm Badge",    aceLevel: 30, types: ["fighting"],        badgeIndex: 4,  region: "johto" },
  { name: "Jasmine",   location: "Olivine City",    badge: "Mineral Badge",  aceLevel: 35, types: ["steel"],           badgeIndex: 5,  region: "johto" },
  { name: "Pryce",     location: "Mahogany Town",   badge: "Glacier Badge",  aceLevel: 35, types: ["ice"],             badgeIndex: 6,  region: "johto" },
  { name: "Clair",     location: "Blackthorn City", badge: "Rising Badge",   aceLevel: 45, types: ["dragon"],          badgeIndex: 7,  region: "johto" },
  { name: "Brock",     location: "Pewter City",     badge: "Boulder Badge",  aceLevel: 51, types: ["rock"],            badgeIndex: 8,  region: "kanto" },
  { name: "Misty",     location: "Cerulean City",   badge: "Cascade Badge",  aceLevel: 54, types: ["water"],           badgeIndex: 9,  region: "kanto" },
  { name: "Lt. Surge", location: "Vermilion City",  badge: "Thunder Badge",  aceLevel: 53, types: ["electric"],        badgeIndex: 10, region: "kanto" },
  { name: "Erika",     location: "Celadon City",    badge: "Rainbow Badge",  aceLevel: 56, types: ["grass"],           badgeIndex: 11, region: "kanto" },
  { name: "Janine",    location: "Fuchsia City",    badge: "Soul Badge",     aceLevel: 53, types: ["poison"],          badgeIndex: 12, region: "kanto" },
  { name: "Sabrina",   location: "Saffron City",    badge: "Marsh Badge",    aceLevel: 58, types: ["psychic"],         badgeIndex: 13, region: "kanto" },
  { name: "Blaine",    location: "Cinnabar Island", badge: "Volcano Badge",  aceLevel: 58, types: ["fire"],            badgeIndex: 14, region: "kanto" },
  { name: "Blue",      location: "Viridian City",   badge: "Earth Badge",    aceLevel: 58, types: ["normal"],          badgeIndex: 15, region: "kanto" },
];

export function getLocationName(id: number): string {
  return LOCATION_NAMES[id] ?? `Area #${id}`;
}

// Nuzlocke rules: first encounter per route only
export function isNewLocation(
  locationId: number,
  encounters: Record<string, number>
): boolean {
  return !(String(locationId) in encounters);
}
