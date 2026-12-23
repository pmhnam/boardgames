import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DatabaseConnection } from '../../infrastructure/database/database.connection.js';
import { gameListings } from '../../infrastructure/database/schema.js';

export type GameListingRecord = typeof gameListings.$inferSelect;

export type GameListingChanges = Partial<
  Pick<
    GameListingRecord,
    'hidden' | 'displayName' | 'descriptionVi' | 'descriptionEn' | 'autoplayEnabled'
  >
>;

@Injectable()
export class GameListingRepository {
  constructor(private readonly connection: DatabaseConnection) {}

  /** The games an administrator has changed anything about. */
  list(): Promise<GameListingRecord[]> {
    return this.connection.db.select().from(gameListings);
  }

  async find(gameType: string): Promise<GameListingRecord | null> {
    const [row] = await this.connection.db
      .select()
      .from(gameListings)
      .where(eq(gameListings.gameType, gameType))
      .limit(1);
    return row ?? null;
  }

  /** Writes only what is named, so two people changing different things do not undo each other. */
  async update(gameType: string, changes: GameListingChanges, updatedBy: string): Promise<void> {
    const values = { ...changes, updatedBy, updatedAt: new Date() };
    await this.connection.db
      .insert(gameListings)
      .values({ gameType, ...values })
      .onConflictDoUpdate({ target: gameListings.gameType, set: values });
  }

  /** Gives every game its place, all or none. */
  async setOrder(gameTypes: readonly string[], updatedBy: string): Promise<void> {
    await this.connection.db.transaction(async (tx) => {
      // Always locked in the same order, so two reorders at once cannot wait on each other.
      const places = gameTypes
        .map((gameType, position) => ({ gameType, position }))
        .sort((a, b) => (a.gameType < b.gameType ? -1 : 1));
      for (const { gameType, position } of places) {
        const values = { position, updatedBy, updatedAt: new Date() };
        await tx
          .insert(gameListings)
          .values({ gameType, ...values })
          .onConflictDoUpdate({ target: gameListings.gameType, set: values });
      }
    });
  }
}
