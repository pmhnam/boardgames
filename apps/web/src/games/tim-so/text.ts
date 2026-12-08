import type { Locale } from '../../shared/i18n/locales';

export interface TimSoText {
  find(number: number): string;
  watching(number: number): string;
  numbers(count: number): string;
  left(count: number): string;
  claimed(name: string, number: number): string;
  winner(names: string): string;
  tie(names: string): string;
  rules: string;
  boardLabel: string;
  boardOption(count: number): string;
  countLabel: string;
  countHint(min: number, max: number): string;
  cell(value: number): string;
  cellClaimed(value: number, name: string): string;
}

export const TIM_SO_TEXT: Record<Locale, TimSoText> = {
  vi: {
    find: (number) => `Tìm số ${number}`,
    watching: (number) => `Mọi người đang tìm số ${number}`,
    numbers: (count) => `${count} số`,
    left: (count) => `Còn ${count} số`,
    claimed: (name, number) => `${name} vừa khoanh số ${number}`,
    winner: (names) => `${names} thắng!`,
    tie: (names) => `Hoà: ${names}`,
    rules:
      'Mọi người cùng tìm một số, theo thứ tự 1, 2, 3… Ai bấm trúng trước thì khoanh được số đó. Bấm nhầm không bị phạt. Hết số thì ai khoanh nhiều hơn thắng.',
    boardLabel: 'Bảng số',
    boardOption: (count) => `1 đến ${count}`,
    countLabel: 'Số lượng số',
    countHint: (min, max) => `Một số nguyên từ ${min} đến ${max}.`,
    cell: (value) => `Số ${value}`,
    cellClaimed: (value, name) => `Số ${value}, ${name} đã khoanh`,
  },
  en: {
    find: (number) => `Find ${number}`,
    watching: (number) => `Everyone is looking for ${number}`,
    numbers: (count) => (count === 1 ? '1 number' : `${count} numbers`),
    left: (count) => `${count} left`,
    claimed: (name, number) => `${name} circled ${number}`,
    winner: (names) => `${names} wins!`,
    tie: (names) => `A tie: ${names}`,
    rules:
      'Everyone looks for the same number, in order: 1, 2, 3… Whoever taps it first circles it. A wrong tap costs nothing. When the sheet is done, most numbers wins.',
    boardLabel: 'Sheet',
    boardOption: (count) => `1 to ${count}`,
    countLabel: 'How many numbers',
    countHint: (min, max) => `A whole number from ${min} to ${max}.`,
    cell: (value) => String(value),
    cellClaimed: (value, name) => `${value}, circled by ${name}`,
  },
};
