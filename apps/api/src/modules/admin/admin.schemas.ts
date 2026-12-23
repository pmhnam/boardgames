import { GAME_DESCRIPTION_MAX_LENGTH, GAME_NAME_MAX_LENGTH } from '@bgp/shared-types';
import { z } from 'zod';

/** Query strings arrive as text, so numbers are coerced before they are checked. */
export const pageQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

export const matchListQuerySchema = pageQuerySchema.extend({
  gameType: z.string().trim().min(1).max(64).optional(),
  status: z.enum(['playing', 'finished', 'abandoned']).optional(),
});
export type MatchListQuery = z.infer<typeof matchListQuerySchema>;

/** Free text someone typed into a search box. */
const search = z.string().trim().min(1).max(64).optional();

export const roomListQuerySchema = pageQuerySchema.extend({
  gameType: z.string().trim().min(1).max(64).optional(),
  status: z.enum(['open', 'in_match', 'closed']).optional(),
  q: search,
});
export type RoomListQuery = z.infer<typeof roomListQuerySchema>;

export const userListQuerySchema = pageQuerySchema.extend({
  q: search,
  /** `true` lists computer players along with people. */
  bots: z.enum(['true', 'false']).default('false'),
});
export type UserListQuery = z.infer<typeof userListQuerySchema>;

export const setDisabledSchema = z.object({ disabled: z.boolean() });

const description = z.string().trim().min(1).max(GAME_DESCRIPTION_MAX_LENGTH).nullable().optional();

export const updateGameListingSchema = z.object({
  displayName: z.string().trim().min(1).max(GAME_NAME_MAX_LENGTH).nullable().optional(),
  description: z.object({ vi: description, en: description }).optional(),
  hidden: z.boolean().optional(),
  autoplayEnabled: z.boolean().optional(),
});

export const setGameOrderSchema = z.object({
  gameTypes: z
    .array(z.string().trim().min(1).max(64))
    .min(1)
    .max(200)
    .refine((list) => new Set(list).size === list.length, 'A game may be listed only once.'),
});

const note = z.string().trim().max(500).optional();
const expectedVersion = z.number().int().min(1);

/** The envelope only. What goes inside `config` is the game engine's business. */
export const validateConfigSchema = z.object({ config: z.unknown() });

export const publishConfigSchema = z.object({ config: z.unknown(), note, expectedVersion });

export const restoreConfigSchema = z.object({ note, expectedVersion });
