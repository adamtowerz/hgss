// Server-side HGSS game state reader — polls MelonDS memory API

import {
  readMemoryBatch,
  checkEmulatorStatus,
  readU8, readU16, readU32,
  readGen4String,
  decryptPartySlot,
  PARTY_COUNT_ADDR, PARTY_BASE_ADDR, PARTY_SLOT_SIZE,
  PLAYER_NAME_ADDR, MONEY_ADDR, PLAY_TIME_ADDR, BADGES_ADDR, STARTER_ADDR,
  BATTLE_ACTIVE_PTR, BATTLE_PLAYER_SLOT_PTR, BATTLE_ENEMY_SLOT_PTR, BATTLE_SLOT_PKME_OFF,
  BATTLE_CTRL_ZONE_OFF,
  FIELD_PTR_ADDR, FIELD_TRAINER_PARTY_OFF,
  OFF_SPECIES,
  OFF_MOVE1, OFF_MOVE2, OFF_MOVE3, OFF_MOVE4,
  OFF_IV_BITS,
  OFF_EV_HP, OFF_EV_ATK, OFF_EV_DEF, OFF_EV_SPE, OFF_EV_SPA, OFF_EV_SPD,
  OFF_NICKNAME,
  OFF_MET_LOCATION,
  OFF_LEVEL, OFF_STATUS, OFF_CURRENT_HP, OFF_MAX_HP,
  OFF_STAT_ATK, OFF_STAT_DEF, OFF_STAT_SPE, OFF_STAT_SPA, OFF_STAT_SPD,
} from "./hgssMemory";
import { getLocationName, GYM_LEADERS } from "./pokemonData";
import type { GameState, Pokemon, StatBlock } from "../types/hgss";

function parsePartySlot(buf: Uint8Array, slot: number): Pokemon | null {
  const slot_ = decryptPartySlot(buf);
  if (!slot_) return null;

  const { pid, checksum, blockA, blockB, blockC, blockD, battleStats } = slot_;

  const species = readU16(blockA, OFF_SPECIES);
  if (species === 0 || species > 493) return null;

  // Debug log
  const orderIdx = ((pid >>> 13) & 0x1F) % 24;
  console.log(`[slot${slot}] pid=0x${pid.toString(16)} csum=0x${checksum.toString(16)} orderIdx=${orderIdx} species=${species} move1=${readU16(blockB, OFF_MOVE1)} nick0=0x${readU16(blockC, OFF_NICKNAME).toString(16)} level=${readU8(battleStats, OFF_LEVEL)} hp=${readU16(battleStats, OFF_CURRENT_HP)}/${readU16(battleStats, OFF_MAX_HP)}`);

  const nickname = readGen4String(blockC, OFF_NICKNAME, 10);
  const level    = readU8(battleStats, OFF_LEVEL);
  const statusWord = readU32(battleStats, OFF_STATUS);
  const hp       = readU16(battleStats, OFF_CURRENT_HP);
  const maxHp    = readU16(battleStats, OFF_MAX_HP);
  const metLocId = readU16(blockD, OFF_MET_LOCATION);
  // 0xFFFF = unset (e.g. egg not yet hatched, or location data not decoded)

  const moves = [
    readU16(blockB, OFF_MOVE1),
    readU16(blockB, OFF_MOVE2),
    readU16(blockB, OFF_MOVE3),
    readU16(blockB, OFF_MOVE4),
  ].filter(m => m > 0);

  // EVs from block A
  const evs: StatBlock = {
    hp:  readU8(blockA, OFF_EV_HP),
    atk: readU8(blockA, OFF_EV_ATK),
    def: readU8(blockA, OFF_EV_DEF),
    spe: readU8(blockA, OFF_EV_SPE),
    spa: readU8(blockA, OFF_EV_SPA),
    spd: readU8(blockA, OFF_EV_SPD),
  };

  // IVs from block B bitfield
  const ivBits = readU32(blockB, OFF_IV_BITS);
  const ivs: StatBlock = {
    hp:  (ivBits)       & 0x1F,
    atk: (ivBits >> 5)  & 0x1F,
    def: (ivBits >> 10) & 0x1F,
    spe: (ivBits >> 15) & 0x1F,
    spa: (ivBits >> 20) & 0x1F,
    spd: (ivBits >> 25) & 0x1F,
  };

  // Computed stats from battle stats
  const stats: StatBlock = {
    hp:  maxHp,
    atk: readU16(battleStats, OFF_STAT_ATK),
    def: readU16(battleStats, OFF_STAT_DEF),
    spe: readU16(battleStats, OFF_STAT_SPE),
    spa: readU16(battleStats, OFF_STAT_SPA),
    spd: readU16(battleStats, OFF_STAT_SPD),
  };

  // Nature = PID % 25
  const nature = pid % 25;

  let status: Pokemon["status"] = "alive";
  if (hp === 0) status = "fainted";

  return {
    slot,
    species,
    name: `#${species}`,
    nickname: nickname || `#${species}`,
    level,
    hp,
    maxHp,
    status,
    types: [],
    moves,
    isEgg: species === 360 || statusWord === 0xFFFF,
    caughtLocation: metLocId === 0xFFFF ? "" : getLocationName(metLocId),
    gender: "N",
    nature,
    ivs,
    evs,
    stats,
  };
}

export async function readGameState(
  prev: GameState | null
): Promise<GameState> {
  const connected = await checkEmulatorStatus();
  if (!connected) {
    return {
      connected: false,
      playerName: prev?.playerName ?? "",
      location: prev?.location ?? "",
      locationId: prev?.locationId ?? 0,
      badges: prev?.badges ?? new Array(16).fill(false),
      party: prev?.party ?? [],
      box: prev?.box ?? [],
      dead: [],
      encounters: {},
      gyms: prev?.gyms ?? [],
      money: prev?.money ?? 0,
      playTime: prev?.playTime ?? 0,
      starter: prev?.starter ?? null,
      currentEncounterIdx: null,
      battling: false,
      wildBattle: false,
      wildSpecies: null,
      battleEnemy: null,
    };
  }

  const reads = [
    { addr: PARTY_COUNT_ADDR, len: 4 },   // [0]
    { addr: PLAYER_NAME_ADDR, len: 16 },  // [1]
    { addr: MONEY_ADDR, len: 4 },         // [2]
    { addr: PLAY_TIME_ADDR, len: 5 },     // [3]
    { addr: BADGES_ADDR, len: 4 },        // [4]
    { addr: STARTER_ADDR, len: 2 },       // [5]
    { addr: BATTLE_ACTIVE_PTR,        len: 4 }, // [6] non-zero = in battle
    { addr: BATTLE_PLAYER_SLOT_PTR,   len: 4 }, // [7] player slot wrapper ptr
    { addr: BATTLE_ENEMY_SLOT_PTR,    len: 4 }, // [8] enemy slot wrapper ptr
    { addr: FIELD_PTR_ADDR,           len: 4 }, // [9] pointer to field system
    ...Array.from({ length: 6 }, (_, i) => ({
      addr: PARTY_BASE_ADDR + i * PARTY_SLOT_SIZE,
      len: PARTY_SLOT_SIZE,
    })),                                  // [10..15]
  ];

  const results = await readMemoryBatch(reads);

  const partyCount = Math.min(readU8(results[0], 0), 6);
  const playerName = readGen4String(results[1], 0, 8);
  const money      = readU32(results[2], 0);
  const playTime   = 0;
  const locationId = 0;
  const location   = "";
  const badges     = new Array(16).fill(false);
  const starterDex = readU16(results[5], 0);
  const starter    = starterDex > 0 ? starterDex : null;
  const battleCtrlPtr = readU32(results[6], 0);
  const battling      = battleCtrlPtr !== 0;
  let currentEncounterIdx: number | null = prev?.currentEncounterIdx ?? null;

  let wildBattle = false;
  let wildSpecies: number | null = null;
  let battleEnemy: Pokemon | null = null;

  if (battling) {
    const enemySlotPtr = readU32(results[8], 0);
    const fieldPtr     = readU32(results[9], 0);

    const secondaryReads: { addr: number; len: number }[] = [
      { addr: fieldPtr + FIELD_TRAINER_PARTY_OFF, len: 4 },
      { addr: battleCtrlPtr + BATTLE_CTRL_ZONE_OFF, len: 4 },
      ...(enemySlotPtr > 0 ? [{ addr: enemySlotPtr + BATTLE_SLOT_PKME_OFF, len: PARTY_SLOT_SIZE }] : []),
    ];
    const [trainerPtrBuf, zoneBuf, enemyPkmeBuf] = await readMemoryBatch(secondaryReads);

    wildBattle = readU32(trainerPtrBuf, 0) === 0;
    currentEncounterIdx = readU32(zoneBuf, 0);

    if (enemyPkmeBuf) {
      const parsed = parsePartySlot(enemyPkmeBuf, -1);
      if (parsed) {
        battleEnemy = parsed;
        wildSpecies = parsed.species;
      }
    }
  }

  const party: Pokemon[] = [];
  for (let i = 0; i < partyCount; i++) {
    const p = parsePartySlot(results[10 + i], i);
    if (p) party.push(p);
  }

  const gyms = GYM_LEADERS.map(g => ({
    name: g.name,
    location: g.location,
    badge: g.badge,
    defeated: badges[g.badgeIndex],
    level: g.aceLevel,
    types: g.types,
  }));

  return {
    connected: true,
    playerName,
    location,
    locationId,
    badges,
    party,
    box: prev?.box ?? [],
    dead: [],
    encounters: {},
    gyms,
    money,
    playTime,
    starter,
    currentEncounterIdx,
    battling,
    wildBattle,
    wildSpecies,
    battleEnemy,
  };
}
