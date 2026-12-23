import type { BotLevel, UserRole } from '@bgp/shared-types';
import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  index,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

/** Raw engine state: always a JSON object, otherwise opaque to the platform. */
export type OpaqueGameState = Record<string, unknown>;

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey(),
    displayName: text('display_name').notNull(),
    avatarUrl: text('avatar_url'),
    /** Computer players are users too, so rooms, matches and history treat them like anyone. */
    isBot: boolean('is_bot').notNull().default(false),
    role: text('role').$type<UserRole>().notNull().default('player'),
    /** Set only for accounts that sign in with a password. Never sent to clients. */
    passwordHash: text('password_hash'),
    /** Set while an administrator has locked the account out. */
    disabledAt: timestamp('disabled_at', { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('users_human_username_unique')
      .on(sql`lower(btrim(${table.displayName}))`)
      .where(sql`${table.isBot} = false`),
    check('users_role_valid', sql`${table.role} in ('player', 'admin')`),
    // Username-only login must never reach an administrator, so one always has a password.
    check(
      'users_admin_has_password',
      sql`${table.role} = 'player' or (${table.passwordHash} is not null and ${table.isBot} = false)`,
    ),
  ],
);

/**
 * Append-only. Each row is one complete, validated configuration of a game; the highest
 * version per game is the one new matches are set up with.
 */
export const gameConfigs = pgTable(
  'game_configs',
  {
    gameType: text('game_type').notNull(),
    version: integer('version').notNull(),
    /** Shaped by the game's engine; opaque to the platform. */
    config: jsonb('config').$type<unknown>().notNull(),
    note: text('note'),
    /** The administrator who published it. Null for versions the server seeded itself. */
    createdBy: uuid('created_by').references(() => users.id),
    createdAt: createdAt(),
  },
  (table) => [primaryKey({ columns: [table.gameType, table.version] })],
);

/**
 * How a game is offered to players. One row per game an administrator has ever changed; a game
 * with no row is shown as it ships. Unlike `game_configs` this is platform state, not the
 * game's data, so the row is updated in place. The table keeps the name it had when hiding was
 * all it did, so a server rolled back a version can still read it.
 */
export const gameListings = pgTable('game_visibility', {
  gameType: text('game_type').primaryKey(),
  hidden: boolean('hidden').notNull().default(false),
  /** Place in the list. Games without one come after those with one, in the order they ship. */
  position: integer('position'),
  /** Null: the name the game ships with. */
  displayName: text('display_name'),
  descriptionVi: text('description_vi'),
  descriptionEn: text('description_en'),
  autoplayEnabled: boolean('autoplay_enabled').notNull().default(true),
  updatedBy: uuid('updated_by').references(() => users.id),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const rooms = pgTable(
  'rooms',
  {
    id: uuid('id').primaryKey(),
    code: text('code').notNull().unique(),
    gameType: text('game_type').notNull(),
    hostUserId: uuid('host_user_id')
      .notNull()
      .references(() => users.id),
    status: text('status').$type<'open' | 'in_match' | 'closed'>().notNull(),
    visibility: text('visibility').$type<'private' | 'public'>().notNull(),
    settings: jsonb('settings').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  (table) => [
    // The lobby's list: rooms still in use, newest first. Closed rooms only ever pile up.
    index('rooms_active_created_at_idx')
      .on(table.createdAt.desc())
      .where(sql`${table.status} <> 'closed'`),
  ],
);

export const roomMembers = pgTable(
  'room_members',
  {
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    seat: integer('seat').notNull(),
    status: text('status').$type<'joined' | 'ready'>().notNull(),
    /** Set when the seat is a computer player. */
    botLevel: text('bot_level').$type<BotLevel>(),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.roomId, table.userId] }),
    unique('room_members_room_seat_unique').on(table.roomId, table.seat),
    // "Which rooms am I seated in": the primary key leads with the room, so cannot answer it.
    index('room_members_user_idx').on(table.userId),
  ],
);

export const matches = pgTable(
  'matches',
  {
    id: uuid('id').primaryKey(),
    roomId: uuid('room_id')
      .notNull()
      .references(() => rooms.id),
    gameType: text('game_type').notNull(),
    engineVersion: integer('engine_version').notNull(),
    /** The room settings this match was set up with, as validated at the time. */
    settings: jsonb('settings').$type<Record<string, unknown>>().notNull().default({}),
    /** Which game_configs version this match was set up with. */
    configVersion: integer('config_version').notNull().default(1),
    status: text('status').$type<'playing' | 'finished' | 'abandoned'>().notNull(),
    /** Never sent to clients as-is. */
    state: jsonb('state').$type<OpaqueGameState>().notNull(),
    stateVersion: bigint('state_version', { mode: 'number' }).notNull().default(0),
    randomSeed: text('random_seed').notNull(),
    result: jsonb('result').$type<{ winnerPlayerIds: string[]; scores?: Record<string, number> }>(),
    createdAt: createdAt(),
    startedAt: timestamp('started_at', { withTimezone: true }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (table) => [
    // The match being played in a room, asked for with every room listed or opened.
    index('matches_playing_room_idx')
      .on(table.roomId)
      .where(sql`${table.status} = 'playing'`),
  ],
);

export const matchPlayers = pgTable(
  'match_players',
  {
    matchId: uuid('match_id')
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    playerId: text('player_id').notNull(),
    seat: integer('seat').notNull(),
    botLevel: text('bot_level').$type<BotLevel>(),
    autoplayLevel: text('autoplay_level').$type<BotLevel>(),
    controlVersion: bigint('control_version', { mode: 'number' }).notNull().default(0),
  },
  (table) => [
    primaryKey({ columns: [table.matchId, table.playerId] }),
    unique('match_players_match_user_unique').on(table.matchId, table.userId),
    // A person's match history: the keys above lead with the match.
    index('match_players_user_idx').on(table.userId),
  ],
);

export const matchActions = pgTable(
  'match_actions',
  {
    id: uuid('id').primaryKey(),
    matchId: uuid('match_id')
      .notNull()
      .references(() => matches.id, { onDelete: 'cascade' }),
    sequence: bigint('sequence', { mode: 'number' }).notNull(),
    playerId: text('player_id').notNull(),
    actionType: text('action_type').notNull(),
    payload: jsonb('payload').$type<Record<string, unknown>>().notNull(),
    requestId: text('request_id').notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    unique('match_actions_match_sequence_unique').on(table.matchId, table.sequence),
    unique('match_actions_match_request_unique').on(table.matchId, table.requestId),
  ],
);
