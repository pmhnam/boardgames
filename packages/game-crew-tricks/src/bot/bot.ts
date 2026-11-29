import type { BotDecisionInput, BotStrategy } from '@bgp/game-core';
import type { CrewTricksAction } from '../domain/actions.js';
import type { TaskCondition } from '../domain/tasks.js';
import { beats } from '../rules/trick.rules.js';
import type {
  CardView,
  CrewTricksView,
  MyView,
  TaskView,
  TrickPlayView,
} from '../visibility/public-view.js';

/** A card counts as strong from this share of its suit's top rank upwards. */
const STRONG_SHARE = 0.75;

const key = (card: { suit: string; rank: number }) => `${card.suit}:${card.rank}`;

/** Whether a task is helped (+1) or hurt (-1) by its holder winning tricks in general. */
function appetite(condition: TaskCondition): number {
  switch (condition.type) {
    case 'WIN_MORE_TRICKS_THAN':
    case 'WIN_TRICK_AT':
    case 'WIN_TRICK_WITH_RANK':
      return 1;
    case 'WIN_TRICK_COUNT':
      return condition.cmp === 'AT_LEAST' ? 1 : -1;
    case 'WIN_FEWER_TRICKS_THAN':
    case 'WIN_NO_SUIT':
    case 'WIN_NO_RANK':
      return -1;
    case 'WIN_CARDS':
      return 0;
  }
}

function countStrong(view: CrewTricksView, hand: CardView[]): number {
  const top = new Map([...view.suits, view.trump].map((suit) => [suit.id, suit.maxRank]));
  return hand.filter(
    (card) => card.suit === view.trump.id || card.rank >= (top.get(card.suit) ?? 0) * STRONG_SHARE,
  ).length;
}

/** How well a task suits a hand: higher is a better fit. */
function fit(view: CrewTricksView, hand: CardView[], task: TaskView): number {
  const condition = task.condition;
  if (condition.type === 'WIN_CARDS') {
    return condition.cards.reduce((sum, wanted) => {
      const suit = hand.filter((card) => card.suit === wanted.suit);
      if (suit.some((card) => card.rank === wanted.rank)) {
        // Holding it is only good news if it is likely to win the trick it is played in.
        return sum + wanted.rank - 4;
      }
      return sum + (suit.some((card) => card.rank > wanted.rank) ? 3 : -2);
    }, 0);
  }
  const strong = countStrong(view, hand);
  const average = hand.length / 4;
  return appetite(condition) > 0 ? strong - average : average - strong;
}

function winnerOf(plays: TrickPlayView[], trumpId: string): string | null {
  let best = plays[0];
  if (!best) return null;
  for (const play of plays.slice(1)) {
    if (beats(play.card, best.card, trumpId)) best = play;
  }
  return best.playerId;
}

/** Stands for a winner the bot cannot name yet: no player's id. */
const SOMEONE_ELSE = '';

/** How likely a card that leads an unfinished trick is to still lead it at the end. */
function holdChance(view: CrewTricksView, card: CardView): number {
  if (card.suit === view.trump.id) return 0.6 + (0.4 * card.rank) / view.trump.maxRank;
  const top = view.suits.find((suit) => suit.id === card.suit)?.maxRank ?? card.rank;
  return top <= 1 ? 0.9 : (0.9 * (card.rank - 1)) / (top - 1);
}

interface Table {
  view: CrewTricksView;
  me: MyView;
  /** Whether the bot looks out for its teammates' tasks as well as its own. */
  teamAware: boolean;
}

/** How much the bot wants the trick these cards make to end up with `winnerId`. */
function valueOfWinner(table: Table, cards: CardView[], winnerId: string): number {
  const { view, me } = table;
  let value = 0;
  for (const player of view.players) {
    const mine = player.playerId === me.playerId;
    if (!mine && !table.teamAware) continue;
    const wins = player.playerId === winnerId;
    for (const task of player.tasks) {
      if (task.status !== 'OPEN') continue;
      const condition = task.condition;
      if (condition.type === 'WIN_CARDS') {
        const wanted = new Set(condition.cards.map(key));
        const hits = cards.filter((card) => wanted.has(key(card))).length;
        value += hits * (wins ? 10 : -10);
      } else if (condition.type === 'WIN_NO_SUIT') {
        if (wins && cards.some((card) => card.suit === condition.suit)) value -= 10;
      } else if (condition.type === 'WIN_NO_RANK') {
        if (wins && cards.some((card) => card.rank === condition.rank)) value -= 10;
      }
      if (wins) value += appetite(condition) * 2;
    }
  }
  return value;
}

function chooseCard(table: Table): string {
  const { view, me } = table;
  const playable = me.hand.filter((card) => me.legal.cardIds.includes(card.id));
  const seats = view.players.length;

  let best: { cardId: string; score: number } | null = null;
  for (const card of playable) {
    const plays = [...view.trick.plays, { playerId: me.playerId, card }];
    const cards = plays.map((play) => play.card);
    const winnerId = winnerOf(plays, view.trump.id) ?? me.playerId;
    const settled = plays.length === seats;
    const winning = winnerId === me.playerId;

    let score: number;
    if (settled) {
      score = valueOfWinner(table, cards, winnerId);
    } else if (winning) {
      // Others are still to play: weigh keeping the trick against losing it to one of them.
      const chance = holdChance(view, card);
      score =
        chance * valueOfWinner(table, cards, winnerId) +
        (1 - chance) * valueOfWinner(table, cards, SOMEONE_ELSE);
    } else {
      // Whoever is ahead may yet be beaten, so their winning it weighs less.
      score = valueOfWinner(table, cards, winnerId) * 0.6;
    }
    const wantsTricks = valueOfWinner(table, [], me.playerId);
    if (winning) {
      // Win cheaply when following, lead high when out to take the trick.
      score += (plays.length === 1 && wantsTricks > 0 ? card.rank : -card.rank) * 0.1;
    } else {
      // A lost trick is the place to shed high cards, but not trumps.
      score += card.suit === view.trump.id ? -1 : card.rank * 0.05;
    }
    if (best === null || score > best.score) best = { cardId: card.id, score };
  }
  if (best === null) throw new Error('The bot has no card to play.');
  return best.cardId;
}

/** A card worth telling the table about: one that an open task asks somebody to win. */
function chooseSignal(table: Table): string | null {
  const { view, me } = table;
  const wanted = new Set(
    view.players
      .flatMap((player) => player.tasks)
      .filter((task) => task.status === 'OPEN')
      .flatMap((task) => (task.condition.type === 'WIN_CARDS' ? task.condition.cards : []))
      .map(key),
  );
  const card = me.hand.find(
    (held) => me.legal.signalCardIds.includes(held.id) && wanted.has(key(held)),
  );
  return card ? card.id : null;
}

/**
 * Easy plays any legal move. Normal looks after its own tasks. Hard also plays for its
 * teammates' tasks and spends its signal on a card that a task asks for. All three decide
 * from the seat's own view and nothing else.
 */
export const CrewTricksBot: BotStrategy<CrewTricksView, CrewTricksAction> = {
  chooseAction(input: BotDecisionInput<CrewTricksView>): CrewTricksAction {
    const { view, level, random } = input;
    const me = view.me;
    if (!me || me.legal.prompt === null) throw new Error('The bot has nothing to do.');
    const legal = me.legal;

    if (legal.prompt === 'TAKE_TASK') {
      if (level === 'easy') return { type: 'TAKE_TASK', taskId: random.pick(legal.taskIds) };
      const options = view.draftPool.filter((task) => legal.taskIds.includes(task.id));
      let best = options[0];
      for (const task of options) {
        if (best && fit(view, me.hand, task) > fit(view, me.hand, best)) best = task;
      }
      if (!best) throw new Error('The bot has no task to take.');
      return { type: 'TAKE_TASK', taskId: best.id };
    }

    if (level === 'easy') return { type: 'PLAY_CARD', cardId: random.pick(legal.cardIds) };

    const table: Table = { view, me, teamAware: level === 'hard' };
    if (level === 'hard') {
      const signal = chooseSignal(table);
      if (signal !== null) return { type: 'SIGNAL', cardId: signal };
    }
    return { type: 'PLAY_CARD', cardId: chooseCard(table) };
  },
};
