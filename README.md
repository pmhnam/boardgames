# Board Game Platform

An online platform for turn-based board games. The platform (auth, rooms, matches, realtime,
persistence, replay) is generic; each game is an isolated package that owns its own state,
rules, scoring and visibility.

- **API** — NestJS, Socket.IO, Drizzle ORM, PostgreSQL
- **Web** — React, Vite, React Router, TanStack Query, Zustand
- **Games** — pure TypeScript packages with no framework dependencies

## Getting started

Requires Node 22.12+ and pnpm 11.

```bash
pnpm install
pnpm dev
```

Open http://localhost:5173. Enter a username to create or return to the same player (ignoring
case and surrounding whitespace). All tabs share a persistent session in `localStorage`.
To play as different people on one device, use separate browser profiles or browsers.
Finished match history and replays are deleted after 24 hours; active matches and usernames remain.

With no `DATABASE_URL`, the API runs on embedded Postgres (PGlite) stored in
`apps/api/.data/pglite` — no Docker needed. To use a real PostgreSQL:

```bash
docker compose up -d
cp .env.example apps/api/.env   # then set DATABASE_URL
```

To use the admin area at `/admin` (which games are offered, in what order and under what name,
game configs, rooms and matches, players), also set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `apps/api/.env`. That administrator is created when the
API starts.

Migrations are applied on boot. After changing `apps/api/src/infrastructure/database/schema.ts`,
run `pnpm db:generate`.

## Commands

| Command          | What it does                                   |
| ---------------- | ---------------------------------------------- |
| `pnpm dev`       | API on :3000, web on :5173, packages in watch  |
| `pnpm test`      | Engine unit tests + API end-to-end tests       |
| `pnpm typecheck` | `tsc --noEmit` everywhere                      |
| `pnpm lint`      | ESLint, including the package dependency rules |
| `pnpm build`     | Production build of every package and app      |

## Layout

```text
apps/
  api/                 NestJS: auth, rooms, matches, realtime gateway, game registry, admin
  web/                 React: lobby, room, match, replay, per-game renderers, admin area
  mcp/                 MCP server: lets an AI assistant manage games and configs as the admin
packages/
  game-core/           Engine contract, seeded PRNG, test helpers
  game-avalon/         Avalon: hidden roles, team votes, quests, the assassination
  game-harmonies/      Harmonies: hex boards, token stacking, animal cards
  game-splendor/       Splendor: gem tokens, development cards, nobles
  game-catan/          CATAN: hex island, dice, robber, trading, development cards
  game-werewolf/       Ma Sói (Werewolf): secret roles, nights, votes
  game-bang/           BANG!: secret roles, hidden hands, cards that ask for an answer
  game-cap-so/         Cặp Số: pair equal numbers or ones that make ten
  game-caro/           Caro: five in a row, with a host-chosen blocked-ends rule
  game-o-an-quan/      Ô Ăn Quan: sowing pebbles round a chalked board, with a host-chosen quan non rule
  game-tim-so/         Tìm Số: a race to find 1, 2, 3… on a sheet of scattered numbers
  game-ban-tau/        Bắn Tàu: hide a fleet on a grid and sink the other player's first
  game-noi-tu/         Nối Từ: chain two-syllable Vietnamese words against the clock
  game-xep-so/         Xếp Số: number tiles in runs and groups, on a table anyone may rearrange
  game-demo/           Grid Claim: a tiny 5x5 game used to exercise the platform
  shared-types/        REST and WebSocket contracts shared by API and web
deploy/                Dockerfile, production compose, nginx config, server script
docs/
  architecture.md      How the pieces fit
  adding-a-game.md     The checklist for a new game
  deployment.md        How main gets to the server
  admin-mcp.md         Managing games from an AI assistant
  adr/                 Decisions and their reasons
```

## Games

**Harmonies** (2–4 players) implements the published game's rules: take three tokens from the
central board, stack them into trees, mountains, fields, buildings and water on your own hex
board, and place animals on matching habitats. Two caveats:

- The default deck is the 32 animal cards of the base set (habitats and scores). Their
  Vietnamese names were chosen for this project; the source data has none. Cards are part of
  the game's config, so they can be changed without touching code (see below).
- A habitat only counts when every cell is in its exact place around the animal, at its exact
  height, in one of six rotations. Mirror images do not count.
- There are two maps, like the two sides of the printed board, and the room's host picks one
  when creating the room. Each map carries its own water scoring: side A (23 cells) scores the
  longest river, side B (25 cells) scores 5 points per island.
- A player may hold at most three unfinished animal cards; a card stops counting once all its
  animals are placed.
- Harmonies is a commercial game. Its name, artwork and card set belong to its publisher; get a
  licence before shipping this beyond private use.

**Splendor** (2–4 players) implements the base game: take three different gems or two of one
colour, reserve a card for a gold, or buy a card with gems, gold and the bonuses of the cards
already bought; nobles visit whoever has the bonuses they ask for. The first to 15 points ends
the game once the round is complete.

- The default config is the 90 development cards and 10 nobles of the base set. The room's host
  picks the winning score from the ones the config offers (10, 15 or 20).
- Three different gems means three, unless the bank has fewer colours left. Payment is worked
  out for the player: gems first, gold only for what is still short.
- A card reserved from the top of a deck is hidden from everyone but its owner, in play and in
  the replay. It is the one game here where players see different things.
- If nobody can take, reserve or buy, players pass; a whole round of passes ends the game.
- Splendor is a commercial game. Its name and card set belong to its publisher; get a licence
  before shipping this beyond private use. No artwork from the game is used.

**Ma Sói** (Werewolf, 5–16 players) is played with the app as the moderator and the talking
done out loud, around a table or on a call. Ten roles: villager, werewolf, alpha werewolf, seer,
bodyguard, witch, hunter, cupid, elder and idiot.

- The room's host picks the cast: the config's suggestion for however many are seated, or a
  count for each special role, with villagers taking the seats that are left. A cast that does
  not fit the table (too many roles, a pack of half the players) is refused when the host starts.
- At night every living player sends one action, the ones with nothing to do included, so
  that tapping a phone gives no role away. The witch is woken after the pack has chosen.
- By day the vote opens once more than half of the living say they are done talking. Votes
  stay secret until all are in; a tie executes nobody.
- A role leaves the server only for its owner, a werewolf's packmates, or once it is revealed
  to the table. Anyone watching, and the replay, see no roles until the match is over.
- There are no timers: a phase ends when everyone it waits for has acted.

**Avalon** (5–10 players) implements The Resistance: Avalon: a leader proposes a team, everyone
votes on it, the team plays Success or Fail in secret, and the side with three quests takes the
game, unless the Assassin then names Merlin.

- Every player is dealt a role only they can see. Merlin and the Assassin are always in play; the
  room's host may add Percival, Morgana, Mordred and Oberon, and the Lady of the Lake. Roles take
  seats on their side, so some choices need a larger table: the room says so, and a match that
  cannot seat them does not start.
- Team sizes, the number of evil players, the quests that need two Fails and the five-rejection
  limit follow the published tables for each player count. They are part of the game's config.
- Votes and quest cards are cast by everyone at once. A vote is shown once all are in; of the
  quest cards only the number of Fails is ever announced. Roles, cards and what the Lady showed
  are revealed to all when the game ends; the replay shows what a watcher saw.
- There are no computer players for Avalon, and no chat: the talking happens wherever the group
  already talks.
- Avalon is a commercial game. Its name belongs to its publisher; get a licence before shipping
  this beyond private use. No artwork from the game is used.

**CATAN** (3–4 players) implements the base game as the 6th edition rulebook gives it: settle
the corners of a hex island and collect what the dice produce, build roads, settlements and
cities, buy development cards, and trade with the supply or with the other players. The first
to 10 points on their own turn wins.

- The room's host picks one of the rulebook's two setups. The variable setup places the hexes
  at random, lays the number discs in their letter order from a corner of the island inwards,
  skipping the desert, and shuffles the six pieces of the sea frame, so the ports move too. The
  fixed setup is the rulebook's first game: its island, its ports, and every player's two
  settlements and roads already on the board, so play starts with the first roll.
- A 7 makes every hand of more than seven cards discard half, all at the same time. A trade
  offer is answered out of turn in the same way, and the player who made it picks whom to trade
  with or withdraws it.
  The rulebook also lets the others make counteroffers; here they can only accept or decline.
- Hands and development cards are hidden from the other players, and a Victory Point card
  stays hidden until the game is over. Dice and robbery are drawn from the match's seed as they
  happen, so a replay rolls the same dice.
- The island, the frame and its ports, the number discs, the fixed setup, the decks, the costs,
  the pieces and the thresholds for Longest Route, Largest Army and discarding are config.
- Names follow the 6th edition: wheat, ports, the Invention card and Longest Route.
- CATAN is a commercial game. Its name and rules belong to its publisher; get a licence before
  shipping this beyond private use. No artwork from the game is used.

**BANG!** (4–7 players) is the base game: sheriff, deputies, outlaws and a renegade, the 80
playing cards and the 16 characters. No expansions, and no three-player variant.

- One player is asked at a time. A card that needs an answer (a BANG!, a duel, the Indians, a
  general store) puts the match on hold for whoever owes it, round the table in turn order.
- What has only one sensible answer is done without asking: a barrel is tried, a beer is drunk
  by a player who would otherwise be eliminated, the two cards of a turn are drawn. Characters
  with a real choice (Jesse Jones, Pedro Ramirez, Kit Carlson, Sid Ketchum) are asked.
- A role leaves the server only for its owner, for the sheriff, or once its player is
  eliminated; a hand only for its owner, as a count for everyone else. A card taken from a
  hand is named to the two players involved and to nobody else.
- BANG! is a commercial game. Its name, cards and characters belong to its publisher; get a
  licence before shipping this beyond private use. No artwork from the game is used.

**Cặp Số** (2–4 players) is a number-pairing race on a board nine wide. On a turn a player
clears two numbers that are equal or add up to ten, lined up across, down or diagonally with
only cleared cells between them; rows run on from the end of one to the start of the next.
Instead, a player may copy the numbers left onto the end of the board, from a pool of adds the
table shares (the host sets it). Most pairs wins. Bots: **Dễ** notices about half the pairs,
**Thường** takes any, **Khó** leaves the next player the fewest.

**Caro** (2 players) is five in a row on a 15×15 board, the way it is played on squared paper
in Vietnam. Rows longer than five win too. The host picks whether a row whose two ends are both
held by the opponent wins; the board's edge never counts as a block. Either player may resign at
any point, on either turn, and the other wins. Board size and row length are config. Bots: **Dễ** plays next to any stone, **Thường** takes or blocks a win and otherwise
lengthens its line, **Khó** weighs open and half-open threats on both sides.

**Ô Ăn Quan** (2 players) is the Vietnamese sowing game: ten squares of five dân each, and a quan
worth ten at either end. Lift one of your squares and sow it either way; a filled square after
your last stone is lifted and sown on, an empty pit lets you take the one after it (and so on
while empty and full alternate), and a quan pit or two empty pits end the move. A side left
empty is refilled from its owner's captures, borrowing what they do not cover. The match ends
when both quan pits are empty, each player keeping the dân on their own side; one match is one
round. The host picks whether a young quan (fewer than five dân beside it) may be taken. Board
size, stones, the quan's value and a turn limit are config. Bots: **Dễ** sows anything,
**Thường** takes the biggest capture on offer, **Khó** looks four turns ahead.

**Tìm Số** (2–4 players) is the schoolroom number hunt: the numbers from 1 up are scattered over
a sheet, and everyone looks for the same one at once, in order. There are no turns: whoever taps
the next number first circles it in their colour, a wrong tap costs nothing, and when the sheet
is done the most numbers wins (a tie is shared). The host picks the sheet, 1 to 100 or a quick
1 to 50; the sheets on offer and their widths are config. It has no bots.

**Bắn Tàu** (2 players) is the pencil-and-paper sea battle: both players hide a fleet on a 10×10
grid at the same time (ships may touch, never share a square), then take turns firing at a square
of the other's waters. Each shot is called a miss, a hit or a sinking, and whoever sinks the
whole enemy fleet first wins. The host picks whether a hit earns another shot. Board size and the
fleet's ship lengths are config. Bots hide their fleet at random; **Dễ** fires anywhere,
**Thường** finishes off a ship it has hit and otherwise searches a checkerboard, **Khó** fires
where the ships still afloat are most likely to be.

**Nối Từ** (2–8 players) is the word-chain game: in turn, each player says a two-syllable word
that starts with the last syllable of the word before (con mèo → mèo con → con cá), against a
clock the host sets per turn and the server keeps. A word may be said once per match. Words in
the bundled dictionary (Viet74K, GPL-2.0, filtered to two-syllable words) count at once; any
other is put to the rest of the table's vote, and a refused speaker carries on, dictionary words
only. Running out of time or giving up puts a player out, and the next starts from a freshly
drawn word; the last one left wins. Turn lengths, the vote's length and words to add to or strike
from the dictionary are config. Bots know the dictionary: **Dễ** picks any word and now and then
blanks, **Thường** picks any, **Khó** picks the word that leaves the next player fewest ways on.
On a vote, Dễ and Thường accept a word whose two syllables are real ones (the dictionary lacks
many everyday pairs such as "con mèo"); Khó accepts only dictionary words.

**Xếp Số** (2–4 players) is a tile-rummy game with its own name, suits and look. There are 106
tiles: 1 to 13 in four suits, twice over, and two stars that stand for any tile. On a turn a
player lays tiles from their rack or draws one. A set is a run of three or more numbers of one
suit, or a group of three or four tiles of one number in different suits.

- A first play uses the player's own tiles only and must be worth enough points (0, 30 or 50, the
  host picks). After that a player may add to and rearrange every set on the table, as long as
  each is valid at the end of the turn and nothing on the table goes back to a rack.
- The client sends the table as it should end up, and the server judges that alone. A turn being
  put together is seen by nobody else.
- The first empty rack wins what the others still hold; a star left over costs 30. If the pool
  is empty and everyone passes in a row, the lightest rack wins.
- The host picks the time per turn, or none. Running out of time draws a tile.
- Tile counts, rack size, a star's cost, and the opening and turn options are config.

**Grid Claim** (2 players) is an original, deliberately small game kept as a second
implementation of the engine contract.

## Computer players

A room's host can fill empty seats with computer players, at three levels. In Harmonies:

- **Dễ** plays any legal move.
- **Thường** places each token where it looks best right now.
- **Khó** plans the whole hand before placing, stacks rather than spreads when the board is
  about to fill up, and puts each animal where it blocks the least.

In Splendor, **Dễ** plays a random legal move but buys whenever it can, **Thường** makes the
move that leaves its own position best, and **Khó** plans three turns ahead and takes or
reserves the card an opponent is about to buy.

In Ma Sói a bot cannot talk, so it is a seat-filler: **Dễ** plays any legal move, **Thường**
spares its pack and its lover and votes for a werewolf its seer has found, and **Khó** also
follows where the last vote leaned.

In CATAN, **Dễ** plays a random legal move but builds whenever it can and trades with the
supply when it cannot, **Thường** settles where the dice roll most and saves for the nearest
thing it can build, and **Khó** also counts ports and the resources it lacks, trades with the
supply towards its plan, and robs and refuses to trade with whoever is nearest to winning. All
three discard and answer trade offers out of turn; none makes offers of its own.

In BANG!, **Dễ** plays any legal card, **Thường** plays its role against whoever has gone after
the sheriff, and **Khó** also counts the roles still hidden to tell how likely a stranger is
to be on its side, and goes for whoever is closest to elimination.

In Xếp Số, **Dễ** lays only sets it holds whole and sometimes misses them, **Thường** also adds
single tiles to the sets on the table, and **Khó** finds the rearrangement of the whole table
that gets the most tiles down, moving no more sets than that takes.

Bots are algorithmic, not an LLM: they run inside the API, cost nothing and answer at once
(`BOT_ACTION_DELAY_MS`, 700 by default, paces them so people can follow). A bot sees only what
a person in its seat would see, and its moves go through the same checks as anyone's.

## Game configuration

Each game's tunable data lives in the database, not in code. For Harmonies that is the list of
maps (each with its shape and water scoring), the animal cards and the number of tokens of each
colour. The first boot seeds version 1
from the engine's defaults; after that the database is the source of truth.

```bash
curl localhost:3000/api/games/harmonies/config
```

Configs are changed from the admin area (`/admin`, the Configs section): edit the JSON, have the
engine check it, publish. The same can be done over HTTP as an administrator:

```bash
TOKEN=$(curl -s localhost:3000/api/auth/admin/login \
  -H 'content-type: application/json' \
  -d '{ "username": "<ADMIN_USERNAME>", "password": "<ADMIN_PASSWORD>" }' | jq -r .accessToken)

curl localhost:3000/api/admin/games/harmonies/configs \
  -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' \
  -d '{ "config": { "maps": [], "tokenCounts": {}, "cards": [] }, "note": "why", "expectedVersion": 1 }'
```

Send a complete config: the game's engine validates it as a whole and rejects anything it could
not play, with the reason. Publishing adds a new version; it never edits an old one, and restoring
an old version publishes its document again as the newest. `expectedVersion` is the version the
edit started from: if someone else has published since, the request is refused rather than
undoing their change.

- New matches use the newest version.
- Matches in progress keep the config they started with.
- Matches that finished under an older version can no longer be replayed. Their result and move
  list are still available.

## Admin area

`/admin`, for whoever signs in at `/admin/login` with `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
Everything it does goes through `/api/admin/*`, which only an administrator's token opens.

- **Game configs.** Each game's version history, an editor that has the engine check a draft,
  publishing, and restoring an earlier version (see above).
- **Rooms.** Every room, private and closed ones included; remove a member, or close a room.
- **Matches.** Every match still kept, without its state. A match in progress can be ended with
  no winner, which is the way out when one is stuck and holding its room.
- **Players.** Search, see someone's rooms and recent matches, disable or enable an account.
  Disabling ends their sessions at once; since players sign in with a name alone, it locks out
  the name rather than the person.

## What is not built yet

Chat, an LLM opponent, matchmaking, rankings, timers, refresh tokens, a player abandoning their
own match (an administrator can end one), managing administrators from the admin area, and
Redis (only needed once there is more than one API instance). See `docs/architecture.md`.
