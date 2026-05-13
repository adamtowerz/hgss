# HGSS Nuzlocke Tracker

Automatic web-based tracker for a Pokémon HeartGold/SoulSilver Nuzlocke run using MelonDS.

## Architecture

```
melonDS/ ──► REST API (port 8765) ──► tracker/server.ts ──► WebSocket (ws://localhost:3000/ws)
                                              │
                                              └──► Next.js frontend (http://localhost:3000)
```

- **melonDS** — forked to expose `GET/POST /memory/read` on `http://127.0.0.1:8765`
- **tracker** — Next.js 16 + TailwindCSS 4 server that polls melonDS every 1s, pushes game state over WebSocket to the browser
- **Frontend** — Pokedex-inspired dark UI with party, PC box, gym progress, encounters, and nuzlocke graveyard tabs

## Building MelonDS

```bash
cd melonDS
cmake -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build -j$(nproc)
```

The modified melonDS will listen on `http://127.0.0.1:8765` when running.

### REST API endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/status` | Check if emulator + ROM is running |
| GET | `/memory/read?addr=0x02000000&len=256` | Read N bytes from address |
| POST | `/memory/read` | Batch read: `{"reads":[{"addr":N,"len":N},...]}` |

## Running the tracker

```bash
cd tracker
npm install
npm run dev   # starts http://localhost:3000
```

The tracker will automatically connect to melonDS. Open `http://localhost:3000` in your browser.

## Memory layout (HGSS US v1.0)

| Address | Contents |
|---------|----------|
| `0x02234A04` | Party count (u8) |
| `0x02234A08` | Party slot 0 (0xEC bytes, unencrypted) |
| `0x02237048` | Player name (UTF-16LE, 16 bytes) |
| `0x02237798` | Money (u32) |
| `0x022375B2` | Current map header ID (u16) |
| `0x02237748` | Johto badge bitmask (u8) |
| `0x02237749` | Kanto badge bitmask (u8) |

## Nuzlocke rules tracked

- First encounter per route/area only (tracked via caught location)
- Fainted Pokémon are moved to the "Fallen" graveyard tab
- Gym leader levels shown vs. your max party level with color coding
