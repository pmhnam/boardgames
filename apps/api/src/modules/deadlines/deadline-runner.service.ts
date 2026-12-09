import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ErrorCodes } from '@bgp/shared-types';
import { AppError } from '../../common/errors/app-error.js';
import {
  PlatformEvents,
  type MatchFinishedEvent,
  type MatchStartedEvent,
  type MatchStateChangedEvent,
} from '../../common/events/platform-events.js';
import { GameRegistry } from '../games/game-registry.js';
import { GameActionService } from '../matches/game-action.service.js';
import { MatchRepository, type MatchRecord } from '../matches/match.repository.js';

interface Timer {
  version: number;
  handle: ReturnType<typeof setTimeout>;
}

/** Longest single wait setTimeout takes; a later deadline is waited for in steps. */
const MAX_WAIT_MS = 2_147_483_647;

/**
 * Keeps the clock for games that have one. An engine declares, through `getDeadline`, when its
 * current time limit runs out; when it does, the declared action goes through GameActionService
 * like any other. One timer per match, set again whenever the match changes.
 *
 * Nothing here decides anything: the action service checks the deadline again against the
 * saved state, and the engine refuses the action if it is early. A timer that fires on a match
 * that has moved on simply finds nothing due.
 */
@Injectable()
export class DeadlineRunnerService implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(DeadlineRunnerService.name);
  private readonly timers = new Map<string, Timer>();
  private stopped = false;

  constructor(
    private readonly matches: MatchRepository,
    private readonly registry: GameRegistry,
    private readonly actions: GameActionService,
  ) {}

  /** A restart must not leave a clock stopped: every running match with one is timed again. */
  async onApplicationBootstrap(): Promise<void> {
    const timed = this.registry
      .list()
      .filter((game) => game.engine.getDeadline)
      .map((game) => game.definition.gameType);
    for (const match of await this.matches.listPlayingOfTypes(timed)) this.schedule(match);
  }

  onApplicationShutdown(): void {
    this.stopped = true;
    for (const timer of this.timers.values()) clearTimeout(timer.handle);
    this.timers.clear();
  }

  @OnEvent(PlatformEvents.MatchStarted)
  async onMatchStarted(event: MatchStartedEvent): Promise<void> {
    if (!this.registry.get(event.gameType).engine.getDeadline) return;
    await this.reload(event.matchId);
  }

  @OnEvent(PlatformEvents.MatchStateChanged)
  async onMatchStateChanged(event: MatchStateChangedEvent): Promise<void> {
    if (event.snapshot) {
      this.schedule(event.snapshot.match);
      return;
    }
    await this.reload(event.matchId);
  }

  @OnEvent(PlatformEvents.MatchFinished)
  onMatchFinished(event: MatchFinishedEvent): void {
    this.clear(event.matchId);
  }

  private async reload(matchId: string): Promise<void> {
    const match = await this.matches.findById(matchId);
    if (match) this.schedule(match);
    else this.clear(matchId);
  }

  /** Sets the match's timer to the deadline its state declares, or clears it if none. */
  schedule(match: MatchRecord): void {
    if (this.stopped) return;
    const existing = this.timers.get(match.id);
    // An older state arriving late must not replace the timer of a newer one.
    if (existing && existing.version > match.stateVersion) return;
    this.clear(match.id);
    if (match.status !== 'playing') return;

    const game = this.registry.get(match.gameType);
    if (!game.engine.getDeadline || game.engine.engineVersion !== match.engineVersion) return;
    const deadline = game.engine.getDeadline(match.state);
    if (!deadline) return;

    const wait = Math.max(0, Date.parse(deadline.at) - Date.now());
    const handle = setTimeout(
      () => {
        if (wait > MAX_WAIT_MS) {
          this.timers.delete(match.id);
          this.schedule(match);
          return;
        }
        void this.fire(match.id, match.stateVersion);
      },
      Math.min(wait, MAX_WAIT_MS),
    );
    handle.unref?.();
    this.timers.set(match.id, { version: match.stateVersion, handle });
  }

  private clear(matchId: string): void {
    const timer = this.timers.get(matchId);
    if (!timer) return;
    clearTimeout(timer.handle);
    this.timers.delete(matchId);
  }

  private async fire(matchId: string, version: number): Promise<void> {
    if (this.timers.get(matchId)?.version === version) this.timers.delete(matchId);
    if (this.stopped) return;
    try {
      const accepted = await this.actions.executeOnDeadline({
        matchId,
        expectedVersion: version,
        now: new Date(),
      });
      // Timers can run a little early; nothing was due yet, so look again from the saved state.
      if (accepted === null) await this.retryLater(matchId, version);
    } catch (error) {
      if (isOvertaken(error) || this.stopped) return;
      this.logger.error(
        `Deadline in match ${matchId} at version ${version} failed: ${
          error instanceof Error ? (error.stack ?? error.message) : String(error)
        }`,
      );
    }
  }

  private async retryLater(matchId: string, version: number): Promise<void> {
    const match = await this.matches.findById(matchId);
    if (match && match.stateVersion === version && !this.timers.has(matchId)) {
      this.schedule(match);
    }
  }
}

/** Someone acted first, or the match ended: whatever is due now comes with that change. */
function isOvertaken(error: unknown): boolean {
  return (
    error instanceof AppError &&
    (error.code === ErrorCodes.GameVersionConflict ||
      error.code === ErrorCodes.GameControlChanged ||
      error.code === ErrorCodes.MatchNotPlaying ||
      error.code === ErrorCodes.MatchNotFound)
  );
}
