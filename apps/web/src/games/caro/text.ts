import type { Locale } from '../../shared/i18n/locales';

export interface CaroText {
  yourTurn: string;
  waiting(name: string): string;
  won(name: string): string;
  youWon: string;
  draw: string;
  resign: string;
  resignConfirm: string;
  resignCancel: string;
  resignAsk: string;
  youResigned(name: string): string;
  resigned(name: string): string;
  resignedWatching(loser: string, winner: string): string;
  rule(winLength: number, blockedEnds: boolean): string;
  stones(count: number): string;
  cell(row: number, col: number): string;
  blockedEndsLabel: string;
  blockedEndsHint: string;
  blockedEndsOn: string;
  blockedEndsOff: string;
}

export const CARO_TEXT: Record<Locale, CaroText> = {
  vi: {
    yourTurn: 'Tới lượt bạn.',
    waiting: (name) => `Chờ ${name} đánh…`,
    won: (name) => `${name} thắng!`,
    youWon: 'Bạn thắng!',
    draw: 'Hết chỗ, hòa.',
    resign: 'Đầu hàng',
    resignConfirm: 'Chắc chắn, đầu hàng',
    resignCancel: 'Đánh tiếp',
    resignAsk: 'Đầu hàng thì đối thủ thắng ván này.',
    youResigned: (name) => `Bạn đã đầu hàng. ${name} thắng.`,
    resigned: (name) => `${name} đã đầu hàng. Bạn thắng!`,
    resignedWatching: (loser, winner) => `${loser} đã đầu hàng. ${winner} thắng.`,
    rule: (winLength, blockedEnds) =>
      `${winLength} quân liền nhau là thắng${blockedEnds ? ', trừ khi bị chặn cả hai đầu' : ', kể cả bị chặn hai đầu'}.`,
    stones: (count) => `${count} quân`,
    cell: (row, col) => `Hàng ${row}, cột ${col}`,
    blockedEndsLabel: 'Chặn hai đầu thì không thắng',
    blockedEndsHint: 'Mép bàn không tính là bị chặn.',
    blockedEndsOn: 'Chặn hai đầu không thắng',
    blockedEndsOff: 'Chặn hai đầu vẫn thắng',
  },
  en: {
    yourTurn: 'Your move.',
    waiting: (name) => `Waiting for ${name}…`,
    won: (name) => `${name} wins!`,
    youWon: 'You win!',
    draw: 'The board is full: a draw.',
    resign: 'Resign',
    resignConfirm: 'Yes, resign',
    resignCancel: 'Keep playing',
    resignAsk: 'If you resign, your opponent wins this match.',
    youResigned: (name) => `You resigned. ${name} wins.`,
    resigned: (name) => `${name} resigned. You win!`,
    resignedWatching: (loser, winner) => `${loser} resigned. ${winner} wins.`,
    rule: (winLength, blockedEnds) =>
      `${winLength} in a row wins${blockedEnds ? ', unless both ends are blocked' : ', even with both ends blocked'}.`,
    stones: (count) => `${count} stones`,
    cell: (row, col) => `Row ${row}, column ${col}`,
    blockedEndsLabel: 'A row blocked at both ends does not win',
    blockedEndsHint: 'The edge of the board does not count as a block.',
    blockedEndsOn: 'Blocked at both ends: no win',
    blockedEndsOff: 'Blocked at both ends still wins',
  },
};
