export interface ChainLink {
  word: string;
  /** Who said it; null for a word the game drew to start from. */
  playerId: string | null;
  /** Not in the dictionary, let through by the others' vote. */
  viaVote: boolean;
}

export interface Ballot {
  playerId: string;
  accept: boolean;
}

export interface OpenVote {
  word: string;
  playerId: string;
  /** When voting closes, whoever has not voted. */
  deadline: string;
  /** What was left of the speaker's turn when they asked; they get it back if refused. */
  remainingMs: number;
  /** Who votes: everyone still in but the speaker, in seat order. */
  voterIds: string[];
  /** In the order they came in. */
  ballots: Ballot[];
}

export interface SettledVote {
  word: string;
  playerId: string;
  accepted: boolean;
  ballots: Ballot[];
}

export interface Elimination {
  playerId: string;
  reason: 'TIMEOUT' | 'GIVE_UP';
  /** How long the chain was then. */
  atLink: number;
}

/** What the match plays by, copied from the config and settings at setup. */
export interface NoiTuRules {
  turnMs: number;
  voteMs: number;
  /** Extra words an operator allowed, canonical. */
  addedWords: string[];
  /** Words an operator ruled out, canonical. */
  removedWords: string[];
}

export interface NoiTuState {
  /** Seat order. */
  playerIds: string[];
  /** In the order they went out. */
  eliminations: Elimination[];
  chain: ChainLink[];
  /** Whose turn it is to say a word; null once the match is over. */
  speakerId: string | null;
  /** When the speaker's time runs out. Stands still while a vote is open. */
  turnDeadline: string;
  /** The speaker already asked for a vote this turn and lost it: dictionary words only. */
  dictionaryOnly: boolean;
  vote: OpenVote | null;
  lastVote: SettledVote | null;
  /** Start words drawn so far, the key for the next draw. */
  startDraws: number;
  seed: string;
  rules: NoiTuRules;
  winnerId: string | null;
}
