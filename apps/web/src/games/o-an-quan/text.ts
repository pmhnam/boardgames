import type { Locale } from '../../shared/i18n/locales';

export interface OAnQuanText {
  yourTurn: string;
  waiting(name: string): string;
  won(name: string): string;
  youWon: string;
  draw: string;
  turnLimit: string;
  /** A player's standing, beside their name. */
  tally(score: number, quan: number, borrowed: number): string;
  pickSquare: string;
  chosen(dan: number): string;
  sowLeft: string;
  sowRight: string;
  cancel: string;
  sowing(name: string, hand: number): string;
  skip: string;
  took(name: string, dan: number, quan: number): string;
  tookNothing(name: string): string;
  refilled(name: string, borrowed: number): string;
  square(dan: number): string;
  yourSquare(dan: number): string;
  quanPit(dan: number, hasQuan: boolean): string;
  board: string;
  rule(quanValue: number, quanNon: boolean, minDan: number): string;
  quanNonLabel: string;
  quanNonHint(minDan: number): string;
  quanNonOn: string;
  quanNonOff: string;
}

export const O_AN_QUAN_TEXT: Record<Locale, OAnQuanText> = {
  vi: {
    yourTurn: 'Tới lượt bạn.',
    waiting: (name) => `Chờ ${name} rải…`,
    won: (name) => `${name} thắng!`,
    youWon: 'Bạn thắng!',
    draw: 'Hai bên bằng điểm, hòa.',
    turnLimit: 'Ván kéo dài quá, tính điểm tại chỗ.',
    tally: (score, quan, borrowed) =>
      [`${score} điểm`, quan > 0 ? `${quan} quan` : null, borrowed > 0 ? `vay ${borrowed}` : null]
        .filter(Boolean)
        .join(' · '),
    pickSquare: 'Chọn một ô của bạn để rải.',
    chosen: (dan) => `Rải ${dan} dân: bấm ← hoặc → cạnh ô.`,
    sowLeft: 'Sang trái',
    sowRight: 'Sang phải',
    cancel: 'Bỏ chọn',
    sowing: (name, hand) => (hand > 0 ? `${name} đang rải, còn ${hand} dân…` : `${name} đang rải…`),
    skip: 'Bỏ qua',
    took: (name, dan, quan) =>
      `${name} ăn ${[quan > 0 ? `${quan} quan` : null, dan > 0 ? `${dan} dân` : null]
        .filter(Boolean)
        .join(' và ')}.`,
    tookNothing: (name) => `${name} không ăn được gì.`,
    refilled: (name, borrowed) =>
      borrowed > 0
        ? `${name} hết dân trên ô, phải rải lại và vay ${borrowed} dân.`
        : `${name} hết dân trên ô, phải bỏ dân đã ăn ra rải lại.`,
    square: (dan) => `Ô dân: ${dan} dân`,
    yourSquare: (dan) => `Ô của bạn: ${dan} dân`,
    quanPit: (dan, hasQuan) => `Ô quan: ${hasQuan ? 'còn quan, ' : ''}${dan} dân`,
    board: 'Bàn Ô Ăn Quan',
    rule: (quanValue, quanNon, minDan) =>
      `Rải hết, gặp ô trống thì ăn ô kế tiếp. Quan tính ${quanValue} điểm${
        quanNon ? `; quan non (dưới ${minDan} dân) chưa ăn được` : '; quan ăn được bất cứ lúc nào'
      }.`,
    quanNonLabel: 'Không được ăn quan non',
    quanNonHint: (minDan) => `Ô quan phải có đủ ${minDan} dân thì mới ăn được quan.`,
    quanNonOn: 'Không ăn quan non',
    quanNonOff: 'Được ăn quan non',
  },
  en: {
    yourTurn: 'Your move.',
    waiting: (name) => `Waiting for ${name}…`,
    won: (name) => `${name} wins!`,
    youWon: 'You win!',
    draw: 'Level on points: a draw.',
    turnLimit: 'The match ran too long and was scored as it stood.',
    tally: (score, quan, borrowed) =>
      [
        `${score} points`,
        quan > 0 ? `${quan} quan` : null,
        borrowed > 0 ? `${borrowed} borrowed` : null,
      ]
        .filter(Boolean)
        .join(' · '),
    pickSquare: 'Pick one of your squares to sow.',
    chosen: (dan) => `Sow these ${dan} stones: press ← or → beside the square.`,
    sowLeft: 'To the left',
    sowRight: 'To the right',
    cancel: 'Cancel',
    sowing: (name, hand) =>
      hand > 0 ? `${name} is sowing, ${hand} in hand…` : `${name} is sowing…`,
    skip: 'Skip',
    took: (name, dan, quan) =>
      `${name} took ${[quan > 0 ? `${quan} quan` : null, dan > 0 ? `${dan} stones` : null]
        .filter(Boolean)
        .join(' and ')}.`,
    tookNothing: (name) => `${name} took nothing.`,
    refilled: (name, borrowed) =>
      borrowed > 0
        ? `${name} had no stones left, refilled the side and borrowed ${borrowed}.`
        : `${name} had no stones left and refilled the side from captures.`,
    square: (dan) => `Square: ${dan} stones`,
    yourSquare: (dan) => `Your square: ${dan} stones`,
    quanPit: (dan, hasQuan) => `Quan pit: ${hasQuan ? 'quan in place, ' : ''}${dan} stones`,
    board: 'Ô Ăn Quan board',
    rule: (quanValue, quanNon, minDan) =>
      `Sow them all; an empty pit lets you take the one after it. A quan is worth ${quanValue}${
        quanNon
          ? `; a young quan (under ${minDan} stones) cannot be taken yet`
          : '; a quan can be taken at any time'
      }.`,
    quanNonLabel: 'A young quan cannot be taken',
    quanNonHint: (minDan) =>
      `A quan pit needs ${minDan} stones in it before its quan can be taken.`,
    quanNonOn: 'Young quan are safe',
    quanNonOff: 'Young quan can be taken',
  },
};
