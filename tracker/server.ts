// Custom Next.js server with WebSocket support for live tracker updates
// WebSocket runs on WS_PORT (3001 by default) separately from Next.js HTTP
import { createServer } from "http";
import next from "next";
import { WebSocketServer, WebSocket } from "ws";
import { readGameState } from "./src/lib/gameStateReader";
import {
  loadRunState, getRunState, isRunStateCorrupt,
  recordEncounter, markMissed as persistMarkMissed, recordDeath,
} from "./src/lib/runState";
import { getMissLocation, LOCATION_NAME_SET } from "./src/lib/hgssEncounters";
import { logEvent } from "./src/lib/eventLog";
import type { GameState } from "./src/types/hgss";
import type { WsClientMessage } from "./src/types/hgss";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port    = parseInt(process.env.PORT    ?? "3000", 10);
const wsPort  = parseInt(process.env.WS_PORT ?? "3001", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Live game state (no encounters/dead — those come from runState)
let liveState: GameState | null = null;
const clients = new Set<WebSocket>();
const POLL_INTERVAL_MS = 1000;

/** Merge live game state with persisted run state for broadcast */
function buildBroadcastState(live: GameState): GameState {
  const run = getRunState();
  return {
    ...live,
    encounters: { ...run.encounters },
    dead: [...run.dead],
    stateCorrupt: isRunStateCorrupt() ? true : undefined,
  };
}

function broadcast(state: GameState) {
  const msg = JSON.stringify({ type: "state", data: state });
  for (const ws of clients) {
    if (ws.readyState === WebSocket.OPEN) ws.send(msg);
  }
}

async function pollGameState() {
  try {
    const live = await readGameState(liveState);
    const prev = liveState;
    liveState = live;

    if (live.connected) {
      const run = getRunState();

      // Battle transition logging
      if (!prev?.battling && live.battling) {
        logEvent({ event: "battle_start", wild: live.wildBattle, encounterIdx: live.currentEncounterIdx, enemySpecies: live.wildSpecies });
      }
      if (prev?.battling && !live.battling) {
        logEvent({ event: "battle_end", wild: prev.wildBattle, encounterIdx: prev.currentEncounterIdx, enemySpecies: prev.wildSpecies });
      }

      // Record new catches from party — only in overworld (not during battle transitions)
      // and only for known nuzlocke locations (ignore towns, gifts, eggs, etc.)
      if (!live.battling) {
        for (const p of live.party) {
          if (
            p.caughtLocation &&
            LOCATION_NAME_SET.has(p.caughtLocation) &&
            !(p.caughtLocation in run.encounters)
          ) {
            recordEncounter(p.caughtLocation, p.species);
            console.log(`[tracker] catch recorded: ${p.caughtLocation} = #${p.species}`);
            logEvent({ event: "catch", location: p.caughtLocation, species: p.species });
          }
        }
      }

      // Dead detection: pokemon that were fainted last tick and are now gone from party
      if (prev?.connected) {
        for (const prevPoke of prev.party) {
          if (prevPoke.status === "fainted") {
            const stillInParty = live.party.some(
              p => p.slot === prevPoke.slot && p.species === prevPoke.species
            );
            if (!stillInParty) {
              recordDeath(prevPoke);
              console.log(`[tracker] death recorded: #${prevPoke.species} ${prevPoke.nickname}`);
              logEvent({ event: "death", species: prevPoke.species, nickname: prevPoke.nickname, level: prevPoke.level, location: prevPoke.caughtLocation });
            }
          }
        }
      }

      // Miss detection: wild battle just ended
      if (prev?.battling && prev.wildBattle && !live.battling) {
        const missLoc = prev.currentEncounterIdx != null
          ? getMissLocation(prev.currentEncounterIdx)
          : null;
        if (missLoc && !(missLoc in run.encounters)) {
          persistMarkMissed(missLoc, prev.wildSpecies ?? undefined);
          console.log(`[tracker] miss at ${missLoc} species=${prev.wildSpecies} (encounterIdx=${prev.currentEncounterIdx})`);
          logEvent({ event: "miss", location: missLoc, species: prev.wildSpecies ?? null, encounterIdx: prev.currentEncounterIdx });
        } else if (!missLoc) {
          logEvent({ event: "miss_ambiguous", encounterIdx: prev.currentEncounterIdx ?? null });
          console.log(`[tracker] miss unresolved — encounterIdx=${prev.currentEncounterIdx}`);
        }
      }
    }

    broadcast(buildBroadcastState(live));
  } catch (err) {
    console.error("[tracker] poll error:", err);
  }
  setTimeout(pollGameState, POLL_INTERVAL_MS);
}

loadRunState();

app.prepare().then(() => {
  // Next.js HTTP server
  const httpServer = createServer((req, res) => {
    handle(req, res);
  });
  httpServer.listen(port, () => {
    console.log(`> HGSS Tracker: http://${hostname}:${port}`);
  });

  // Dedicated WebSocket server
  const wsServer = createServer();
  const wss = new WebSocketServer({ server: wsServer });

  wss.on("connection", (ws) => {
    clients.add(ws);
    // Send current state immediately on connect
    if (liveState) ws.send(JSON.stringify({ type: "state", data: buildBroadcastState(liveState) }));

    ws.on("close", () => clients.delete(ws));

    ws.on("message", (data) => {
      try {
        const msg = JSON.parse(data.toString()) as WsClientMessage;
        if (msg.type === "ping") {
          ws.send(JSON.stringify({ type: "ping" }));
        } else if (msg.type === "markMissed") {
          const run = getRunState();
          if (!(msg.location in run.encounters)) {
            persistMarkMissed(msg.location);
            console.log(`[tracker] manual miss: ${msg.location}`);
            logEvent({ event: "manual_miss", location: msg.location });
            if (liveState) broadcast(buildBroadcastState(liveState));
          }
        }
      } catch {}
    });
  });

  wsServer.listen(wsPort, () => {
    console.log(`> WebSocket: ws://${hostname}:${wsPort}`);
    pollGameState();
  });
});
