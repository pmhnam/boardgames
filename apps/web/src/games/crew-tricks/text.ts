import type { SignalKind, TaskCondition, TaskFailure, TaskStatus } from '@bgp/game-crew-tricks';
import type { Locale } from '../../shared/i18n/locales';

/**
 * Task wording names cards and suits with tokens, `{sun:3}` for a card and `{sun}` for a suit,
 * which the table draws as small pictures. `plainTask` spells them out for a screen reader.
 */
const cardName = (card: { suit: string; rank: number }) => `{${card.suit}:${card.rank}}`;

export const TASK_TOKEN = /\{([^}:]+)(?::(\d+))?\}/g;

export function plainTask(wording: string): string {
  return wording.replace(TASK_TOKEN, (_, suit: string, rank?: string) =>
    rank ? `${suit} ${rank}` : suit,
  );
}

export interface CrewTricksText {
  mission(difficulty: number): string;
  trick(number: number, count: number): string;
  captain: string;
  cards(count: number): string;
  tricksWon(count: number): string;
  noTasks: string;
  draftTitle: string;
  draftYourTurn: string;
  draftWaiting(name: string): string;
  draftHelp: string;
  draftLeft(count: number): string;
  draftPickHint: string;
  draftPreviewHint(name: string): string;
  draftConfirmHint: string;
  draftNotTakeable: string;
  takeTask: string;
  difficulty(level: number): string;
  inHand: string;
  notInHand: string;
  choosing: string;
  yourTurn: string;
  waiting(name: string): string;
  onTable: string;
  lastTrick(name: string): string;
  nothingPlayed: string;
  yourHand: string;
  signal: string;
  signalPick: string;
  signalCancel: string;
  signalUsed: string;
  signalKind: Record<SignalKind, string>;
  signalPlayed: string;
  status: Record<TaskStatus, string>;
  won: string;
  wonDetail: string;
  lost: string;
  task(condition: TaskCondition): string;
  trumpBeats: string;
  tasksTitle: string;
  tasksDone(done: number, total: number): string;
  you: string;
  signalHelp: string;
  history(count: number): string;
  trickNumber(number: number): string;
  wonBy(name: string): string;
  lostTask(name: string): string;
  /** Why the task failed. `holder` is the name of whoever held it. */
  lostWhy(failure: TaskFailure, holder: string, nameOf: (playerId: string) => string): string;
  lostAtTrick(number: number): string;
  lostAtDraft: string;
  spectating: string;
  soundOn: string;
  soundOff: string;
  alerts: { title: string; body: string };
  missionOption(index: number, difficulty: number): string;
  missionLabel: string;
}

const list = (items: string[], and: string) =>
  items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} ${and} ${items.at(-1)}`;

export const CREW_TRICKS_TEXT: Record<Locale, CrewTricksText> = {
  vi: {
    mission: (difficulty) => `Nhiệm vụ độ khó ${difficulty}`,
    trick: (number, count) => `Lượt ${number}/${count}`,
    captain: 'Đội trưởng',
    cards: (count) => `${count} lá`,
    tricksWon: (count) => `${count} lượt ăn`,
    noTasks: 'Chưa có nhiệm vụ',
    draftTitle: 'Chọn nhiệm vụ',
    draftYourTurn: 'Đến lượt bạn: chọn một nhiệm vụ.',
    draftWaiting: (name) => `${name} đang chọn nhiệm vụ.`,
    draftHelp:
      'Đội trưởng chọn trước, rồi lần lượt theo vòng cho đến khi hết. Cả đội phải hoàn thành mọi nhiệm vụ, nên hãy nhận việc hợp với bài của mình.',
    draftLeft: (count) => `Còn ${count} nhiệm vụ`,
    draftPickHint: 'Đến lượt bạn: bấm một nhiệm vụ để xem lá liên quan trên tay.',
    draftPreviewHint: (name) =>
      `${name} đang chọn. Bạn có thể bấm thử một nhiệm vụ để xem lá liên quan trên tay.`,
    draftConfirmHint: 'Đã nhận thì không đổi lại được.',
    draftNotTakeable: 'Đội trưởng chỉ nhận nhiệm vụ này khi không còn nhiệm vụ nào khác.',
    takeTask: 'Nhận nhiệm vụ này',
    difficulty: (level) => `Độ khó ${level}`,
    inHand: 'Trên tay bạn:',
    notInHand: 'Bạn không giữ lá nào liên quan',
    choosing: 'đang chọn',
    yourTurn: 'Đến lượt bạn đánh.',
    waiting: (name) => `Đang chờ ${name} đánh.`,
    onTable: 'Lượt đang đánh',
    lastTrick: (name) => `Lượt vừa xong: ${name} ăn`,
    nothingPlayed: 'Chưa ai đánh.',
    yourHand: 'Bài của bạn',
    signal: 'Phát tín hiệu',
    signalPick: 'Chọn lá để báo cho cả đội.',
    signalCancel: 'Thôi',
    signalUsed: 'Bạn đã dùng tín hiệu.',
    signalKind: { HIGHEST: 'cao nhất', LOWEST: 'thấp nhất', ONLY: 'duy nhất' },
    signalPlayed: 'đã đánh',
    status: { OPEN: 'Đang mở', DONE: 'Xong', FAILED: 'Hỏng' },
    won: 'Cả đội thắng!',
    wonDetail: 'Mọi nhiệm vụ đã hoàn thành.',
    lost: 'Cả đội thua',
    trumpBeats: 'Chất chủ ăn mọi chất khác',
    tasksTitle: 'Nhiệm vụ',
    tasksDone: (done, total) => `${done}/${total} xong`,
    you: 'bạn',
    signalHelp:
      'Chỉ báo được lá cao nhất, thấp nhất hoặc duy nhất của một chất trên tay bạn, và không phải chất chủ. Mỗi ván một lần.',
    history: (count) => `Các lượt đã đánh (${count})`,
    trickNumber: (number) => `Lượt ${number}`,
    wonBy: (name) => `${name} ăn`,
    lostTask: (name) => `Nhiệm vụ của ${name} đã hỏng:`,
    lostWhy: (failure, holder, nameOf) => {
      switch (failure.type) {
        case 'CARD_TAKEN':
          return `${nameOf(failure.winnerId)} đã ăn mất lá ${cardName(failure.card)}, nên ${holder} không còn cách nào ăn được lá này.`;
        case 'CARD_WON':
          return `${holder} đã ăn phải lá ${cardName(failure.card)}.`;
        case 'TOO_MANY_TRICKS':
          return `${holder} đã ăn ${failure.won} lượt, quá số cho phép.`;
        case 'TOO_FEW_TRICKS':
          return `${holder} mới ăn ${failure.won} lượt mà chỉ còn ${failure.left} lượt, không thể đủ.`;
        case 'CANNOT_PASS':
          return `${holder} không còn đủ lượt để vượt ${nameOf(failure.rivalId)}.`;
        case 'CANNOT_STAY_BELOW':
          return `${nameOf(failure.rivalId)} không còn đủ lượt để vượt ${holder}.`;
        case 'TRICK_TAKEN':
          return `${nameOf(failure.winnerId)} đã ăn lượt đó.`;
        case 'NEVER_HAPPENED':
          return 'Đã hết bài mà nhiệm vụ vẫn chưa xong.';
      }
    },
    lostAtTrick: (number) => `Hỏng ở lượt ${number}.`,
    lostAtDraft: 'Bộ bài không đủ lượt để hoàn thành nhiệm vụ này.',
    spectating: 'Bạn đang xem trận.',
    soundOn: 'Âm báo: bật',
    soundOff: 'Âm báo: tắt',
    alerts: { title: 'Ăn Ý: tới bạn', body: 'Cả đội đang chờ bạn.' },
    task: (condition) => {
      switch (condition.type) {
        case 'WIN_CARDS':
          return `Ăn ${list(condition.cards.map(cardName), 'và')}`;
        case 'WIN_NO_SUIT':
          return `Không ăn lá {${condition.suit}} nào`;
        case 'WIN_NO_RANK':
          return `Không ăn lá số ${condition.rank} nào`;
        case 'WIN_TRICK_COUNT':
          if (condition.cmp === 'AT_LEAST') return `Ăn ít nhất ${condition.count} lượt`;
          if (condition.cmp === 'AT_MOST') return `Ăn nhiều nhất ${condition.count} lượt`;
          return condition.count === 0 ? 'Không ăn lượt nào' : `Ăn đúng ${condition.count} lượt`;
        case 'WIN_MORE_TRICKS_THAN':
          return condition.who === 'CAPTAIN'
            ? 'Ăn nhiều lượt hơn đội trưởng'
            : 'Ăn nhiều lượt hơn mọi người khác';
        case 'WIN_FEWER_TRICKS_THAN':
          return condition.who === 'CAPTAIN'
            ? 'Ăn ít lượt hơn đội trưởng'
            : 'Ăn ít lượt hơn mọi người khác';
        case 'WIN_TRICK_AT':
          return condition.position === 'FIRST' ? 'Ăn lượt đầu tiên' : 'Ăn lượt cuối cùng';
        case 'WIN_TRICK_WITH_RANK':
          return `Ăn một lượt bằng lá số ${condition.rank}`;
      }
    },
    missionOption: (index, difficulty) => `Màn ${index} (độ khó ${difficulty})`,
    missionLabel: 'Màn chơi',
  },
  en: {
    mission: (difficulty) => `Mission of difficulty ${difficulty}`,
    trick: (number, count) => `Trick ${number}/${count}`,
    captain: 'Captain',
    cards: (count) => `${count} cards`,
    tricksWon: (count) => `${count} tricks`,
    noTasks: 'No tasks yet',
    draftTitle: 'Choose tasks',
    draftYourTurn: 'Your turn: take a task.',
    draftWaiting: (name) => `${name} is choosing a task.`,
    draftHelp:
      'The captain chooses first, then everyone in turn until none are left. The team must finish every task, so take what suits your hand.',
    draftLeft: (count) => `${count} left`,
    draftPickHint: 'Your turn: press a task to see the cards it is about in your hand.',
    draftPreviewHint: (name) =>
      `${name} is choosing. You can press a task to see the cards it is about in your hand.`,
    draftConfirmHint: 'Once taken, a task cannot be handed back.',
    draftNotTakeable: 'The captain takes this task only when no other is left.',
    takeTask: 'Take this task',
    difficulty: (level) => `Difficulty ${level}`,
    inHand: 'In your hand:',
    notInHand: 'You hold none of these cards',
    choosing: 'choosing',
    yourTurn: 'Your turn to play.',
    waiting: (name) => `Waiting for ${name} to play.`,
    onTable: 'On the table',
    lastTrick: (name) => `Last trick: won by ${name}`,
    nothingPlayed: 'Nothing played yet.',
    yourHand: 'Your hand',
    signal: 'Signal',
    signalPick: 'Pick the card to show your team.',
    signalCancel: 'Cancel',
    signalUsed: 'You have used your signal.',
    signalKind: { HIGHEST: 'highest', LOWEST: 'lowest', ONLY: 'only one' },
    signalPlayed: 'played',
    status: { OPEN: 'Open', DONE: 'Done', FAILED: 'Failed' },
    won: 'The team wins!',
    wonDetail: 'Every task is done.',
    lost: 'The team loses',
    trumpBeats: 'Trump beats every other suit',
    tasksTitle: 'Tasks',
    tasksDone: (done, total) => `${done}/${total} done`,
    you: 'you',
    signalHelp:
      'You may show only the highest, lowest or only card of a suit in your hand, never a trump. Once per match.',
    history: (count) => `Tricks played (${count})`,
    trickNumber: (number) => `Trick ${number}`,
    wonBy: (name) => `won by ${name}`,
    lostTask: (name) => `${name}'s task has failed:`,
    lostWhy: (failure, holder, nameOf) => {
      switch (failure.type) {
        case 'CARD_TAKEN':
          return `${nameOf(failure.winnerId)} won the ${cardName(failure.card)}, so ${holder} can no longer win it.`;
        case 'CARD_WON':
          return `${holder} won the ${cardName(failure.card)}.`;
        case 'TOO_MANY_TRICKS':
          return `${holder} has won ${failure.won} tricks, more than the task allows.`;
        case 'TOO_FEW_TRICKS':
          return `${holder} has won ${failure.won} tricks and only ${failure.left} are left, which is not enough.`;
        case 'CANNOT_PASS':
          return `${holder} no longer has the tricks to pass ${nameOf(failure.rivalId)}.`;
        case 'CANNOT_STAY_BELOW':
          return `${nameOf(failure.rivalId)} no longer has the tricks to pass ${holder}.`;
        case 'TRICK_TAKEN':
          return `${nameOf(failure.winnerId)} won that trick.`;
        case 'NEVER_HAPPENED':
          return 'The hands ran out before the task was done.';
      }
    },
    lostAtTrick: (number) => `It failed on trick ${number}.`,
    lostAtDraft: 'The hands do not hold enough tricks for this task.',
    spectating: 'You are watching this match.',
    soundOn: 'Turn sound: on',
    soundOff: 'Turn sound: off',
    alerts: { title: 'Over to you', body: 'Your team is waiting for you.' },
    task: (condition) => {
      switch (condition.type) {
        case 'WIN_CARDS':
          return `Win ${list(condition.cards.map(cardName), 'and')}`;
        case 'WIN_NO_SUIT':
          return `Win no {${condition.suit}} card`;
        case 'WIN_NO_RANK':
          return `Win no ${condition.rank}`;
        case 'WIN_TRICK_COUNT':
          if (condition.cmp === 'AT_LEAST') return `Win at least ${condition.count} tricks`;
          if (condition.cmp === 'AT_MOST') return `Win at most ${condition.count} tricks`;
          return condition.count === 0 ? 'Win no tricks' : `Win exactly ${condition.count} tricks`;
        case 'WIN_MORE_TRICKS_THAN':
          return condition.who === 'CAPTAIN'
            ? 'Win more tricks than the captain'
            : 'Win more tricks than anyone else';
        case 'WIN_FEWER_TRICKS_THAN':
          return condition.who === 'CAPTAIN'
            ? 'Win fewer tricks than the captain'
            : 'Win fewer tricks than anyone else';
        case 'WIN_TRICK_AT':
          return condition.position === 'FIRST' ? 'Win the first trick' : 'Win the last trick';
        case 'WIN_TRICK_WITH_RANK':
          return `Win a trick with a ${condition.rank}`;
      }
    },
    missionOption: (index, difficulty) => `Mission ${index} (difficulty ${difficulty})`,
    missionLabel: 'Mission',
  },
};
