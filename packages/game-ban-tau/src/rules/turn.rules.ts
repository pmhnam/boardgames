export function seatOf(table: { playerIds: readonly string[] }, playerId: string): number {
  return table.playerIds.indexOf(playerId);
}

/** In a two-player match, the seat across the table. */
export function otherSeat(seat: number): number {
  return 1 - seat;
}
