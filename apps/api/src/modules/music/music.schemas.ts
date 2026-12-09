import { z } from 'zod';

export const musicRoomSchema = z.object({ roomId: z.uuid() });

/** A track's id is ours, made by the server; a day of music is well under this many seconds. */
const trackId = z.string().min(1).max(64);

export const musicControlSchema = z.object({
  roomId: z.uuid(),
  command: z.discriminatedUnion('type', [
    z.object({ type: z.literal('add'), url: z.string().min(1).max(500) }),
    z.object({ type: z.literal('play') }),
    z.object({ type: z.literal('pause') }),
    z.object({ type: z.literal('seek'), positionSec: z.number().finite().min(0).max(86_400) }),
    z.object({ type: z.literal('skip') }),
    z.object({ type: z.literal('remove'), trackId }),
    z.object({ type: z.literal('move'), trackId, toIndex: z.number().int().min(0).max(1_000) }),
    z.object({ type: z.literal('replay'), trackId }),
    z.object({ type: z.literal('ended'), trackId }),
  ]),
});
