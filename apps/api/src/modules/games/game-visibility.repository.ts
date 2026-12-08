import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DatabaseConnection } from '../../infrastructure/database/database.connection.js';
import { gameVisibility } from '../../infrastructure/database/schema.js';

@Injectable()
export class GameVisibilityRepository {
  constructor(private readonly connection: DatabaseConnection) {}

  /** The games currently hidden. A game with no row is shown. */
  async listHidden(): Promise<Set<string>> {
    const rows = await this.connection.db
      .select({ gameType: gameVisibility.gameType })
      .from(gameVisibility)
      .where(eq(gameVisibility.hidden, true));
    return new Set(rows.map((row) => row.gameType));
  }

  async isHidden(gameType: string): Promise<boolean> {
    const [row] = await this.connection.db
      .select({ hidden: gameVisibility.hidden })
      .from(gameVisibility)
      .where(eq(gameVisibility.gameType, gameType))
      .limit(1);
    return row?.hidden ?? false;
  }

  async set(gameType: string, hidden: boolean, updatedBy: string): Promise<void> {
    const values = { hidden, updatedBy, updatedAt: new Date() };
    await this.connection.db
      .insert(gameVisibility)
      .values({ gameType, ...values })
      .onConflictDoUpdate({ target: gameVisibility.gameType, set: values });
  }
}
