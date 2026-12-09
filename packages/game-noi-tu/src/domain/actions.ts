/** Say a word: it must start with the last syllable of the word before. */
export interface SayAction {
  type: 'SAY';
  word: string;
}

/** Accept or reject a word the dictionary does not know. */
export interface VoteAction {
  type: 'VOTE';
  accept: boolean;
}

/** Can't think of one: leave the game. */
export interface GiveUpAction {
  type: 'GIVE_UP';
}

/** Sent by the platform when the running time limit is over. */
export interface TimeoutAction {
  type: 'TIMEOUT';
}

export type NoiTuAction = SayAction | VoteAction | GiveUpAction | TimeoutAction;
