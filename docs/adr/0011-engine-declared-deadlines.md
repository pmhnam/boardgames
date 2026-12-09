# 0011 — Time limits declared by the engine, kept by the server

**Decision.** An engine with time limits implements the optional `getDeadline(state)`, returning
when the current limit ends, whose it is and what action to apply then. The server keeps one
timer per match and, when it fires, applies that action through `GameActionService` on the
named player's behalf. Setup is given the match's start time (`CreateInitialStateInput.now`) so a
first turn can have a deadline.

**Why.**

- A clock the client keeps can be stopped by closing the tab; the person stalling is the one
  whose client would have to report it.
- Going through the action pipeline gives the timeout the version check, the action log and
  replay for free; the engine keeps every rule, including refusing a timeout before it is due.
- The deadline lives in the state, from `context.now`, so engines stay clock-free and a replay
  of the stored actions with their stored times rebuilds the same states.

**Consequences.**

- `GameActionService` gained a second way in, `executeOnDeadline`, whose actor is the player
  the engine names rather than an authenticated user. It re-checks the deadline against the
  saved state, and its request id is derived from the match version, so a timer firing twice,
  late, or on two servers applies at most once.
- Timers live in the process. A restart re-reads every match in progress of a game with
  deadlines; one that came due meanwhile is settled at once.
- Clients get `deadline` and `serverNow` with every state message, to count down with.
