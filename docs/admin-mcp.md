# Admin MCP server

`apps/mcp` lets an AI assistant do what an administrator does to the games at `/admin`: show and
hide them, reorder, rename and describe them, turn the bot stand-in on or off, and read, check,
publish and restore their configs. Rooms, matches and player accounts are not in it.

It runs on your own machine, speaks MCP over standard input and output, and calls the same
`/api/admin/*` endpoints as the web pages, signed in as an administrator. It holds no rules of
its own: the server checks every request, and records what is changed under that account.

## Setting it up

```bash
pnpm install
pnpm turbo run build --filter=@bgp/mcp
```

| Variable             | Meaning                                                       |
| -------------------- | ------------------------------------------------------------- |
| `BGP_ADMIN_USERNAME` | The administrator to sign in as (the API's `ADMIN_USERNAME`). |
| `BGP_ADMIN_PASSWORD` | Their password.                                               |
| `BGP_API_URL`        | Where the platform is. `http://localhost:3000` when left out. |

`BGP_API_URL` is the site's address without `/api`, and has to be `https` for anything but this
machine, because the password is sent there. In Claude Code:

```bash
claude mcp add board-games \
  --env BGP_API_URL=https://games.example \
  --env BGP_ADMIN_USERNAME=... \
  --env BGP_ADMIN_PASSWORD=... \
  -- node /absolute/path/to/apps/mcp/dist/main.js
```

That stores the password in Claude Code's own settings on your machine. Do not add
`--scope project`: it would write it to a `.mcp.json` in the repository.

## Tools

| Tool                        | What it does                                                      |
| --------------------------- | ----------------------------------------------------------------- |
| `list_games`                | Every game in lobby order, and how each is offered.               |
| `update_game`               | Name, descriptions, hidden, bot stand-in. Only the fields given.  |
| `reorder_games`             | Puts the named games first; the rest keep their order.            |
| `get_game_config`           | The config in force, or an earlier version.                       |
| `get_default_game_config`   | The config the game ships with.                                   |
| `list_game_config_versions` | The history: who published what, and why.                         |
| `validate_game_config`      | Checks a config without publishing it.                            |
| `get_config_replay_impact`  | How many finished matches a publish would leave without a replay. |
| `publish_game_config`       | Publishes a config as the next version.                           |
| `restore_game_config`       | Publishes an earlier version again.                               |

Changes are live at once. The tools that only read are marked as such, and the two that end
replays are marked destructive, so a client can ask before running them.
