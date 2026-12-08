/** One browser playing a room's music, and whose it is. */
interface Listener {
  roomId: string;
  userId: string;
  displayName: string;
}

/**
 * Which browsers are playing each room's music right now. A browser is one connection, and
 * plays one room's music at a time; a person with two tabs listening is still one listener.
 */
export class RoomListeners {
  private readonly bySocket = new Map<string, Listener>();

  /**
   * Counts this connection as listening to the room, instead of any other it listened to.
   * Says which rooms that leaves without a listener, and whether this room had none before.
   */
  add(
    roomId: string,
    socketId: string,
    userId: string,
    displayName: string,
  ): { first: boolean; emptied: string | null } {
    const before = this.bySocket.get(socketId);
    const first = !this.has(roomId);
    this.bySocket.set(socketId, { roomId, userId, displayName });
    const emptied = before && before.roomId !== roomId && !this.has(before.roomId);
    return { first, emptied: emptied ? before.roomId : null };
  }

  /** Stops counting this connection. Names the room it leaves without a listener, if any. */
  remove(socketId: string): string | null {
    const before = this.bySocket.get(socketId);
    if (!before) return null;
    this.bySocket.delete(socketId);
    return this.has(before.roomId) ? null : before.roomId;
  }

  /** Stops counting everyone who is no longer one of the room's members. */
  keepOnly(roomId: string, memberIds: ReadonlySet<string>): void {
    for (const [socketId, listener] of this.bySocket) {
      if (listener.roomId === roomId && !memberIds.has(listener.userId)) {
        this.bySocket.delete(socketId);
      }
    }
  }

  has(roomId: string): boolean {
    for (const listener of this.bySocket.values()) if (listener.roomId === roomId) return true;
    return false;
  }

  /** Each person listening to the room, once, in the order they started. */
  namesOf(roomId: string): string[] {
    const names = new Map<string, string>();
    for (const listener of this.bySocket.values()) {
      if (listener.roomId === roomId && !names.has(listener.userId)) {
        names.set(listener.userId, listener.displayName);
      }
    }
    return [...names.values()];
  }

  roomOf(socketId: string): string | null {
    return this.bySocket.get(socketId)?.roomId ?? null;
  }
}
