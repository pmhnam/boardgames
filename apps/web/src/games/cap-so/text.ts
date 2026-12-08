import { CapSoRuleCodes } from '@bgp/game-cap-so';
import type { Locale } from '../../shared/i18n/locales';

export interface CapSoText {
  yourTurn: string;
  waiting(name: string): string;
  mustAdd: string;
  pickSecond: string;
  addButton(left: number): string;
  noAddsLeft: string;
  addsLeft(left: number): string;
  pairs(count: number): string;
  tookPair(name: string): string;
  added(name: string): string;
  winner(names: string): string;
  tie(names: string): string;
  rules: string;
  addsLabel: string;
  addsOption(count: number): string;
  cell(value: number, row: number, col: number): string;
  cleared(row: number, col: number): string;
  soundOn: string;
  soundOff: string;
  howToPlay: string;
  botPlaying: string;
  autoplayOn: string;
  autoplayOff: string;
  autoplayPending: string;
  toMove: string;
  you: string;
  finalScores: string;
  /** Wording for the rules a refused move can break, keyed by rule code. */
  ruleText: Record<string, string>;
  alerts: { title: string; body: string };
}

export const CAP_SO_TEXT: Record<Locale, CapSoText> = {
  vi: {
    yourTurn: 'Tới lượt bạn: chọn một cặp, hoặc thêm số.',
    waiting: (name) => `Đang chờ ${name}…`,
    mustAdd: 'Trên bàn không còn cặp nào: phải thêm số.',
    pickSecond: 'Chọn số thứ hai.',
    addButton: (left) => `Thêm số (còn ${left})`,
    noAddsLeft: 'Hết lượt thêm số',
    addsLeft: (left) => `Còn ${left} lần thêm số`,
    pairs: (count) => `${count} cặp`,
    tookPair: (name) => `${name} vừa lấy một cặp`,
    added: (name) => `${name} vừa thêm số`,
    winner: (names) => `${names} thắng!`,
    tie: (names) => `Hoà: ${names}`,
    rules:
      'Chọn hai số giống nhau hoặc cộng lại bằng 10, nằm ngang, dọc hoặc chéo và không bị số nào chắn ở giữa. Hàng ngang tính nối tiếp: cuối dòng nối với đầu dòng sau. Thêm số đặt thêm vài dòng số ngẫu nhiên xuống cuối bàn. Ai nhiều cặp hơn thì thắng.',
    addsLabel: 'Số lần thêm số',
    addsOption: (count) => (count === 0 ? 'Không thêm' : `${count} lần`),
    cell: (value, row, col) => `Số ${value}, hàng ${row}, cột ${col}`,
    cleared: (row, col) => `Đã xoá, hàng ${row}, cột ${col}`,
    soundOn: 'Đang bật âm báo lượt',
    soundOff: 'Đang tắt âm báo lượt',
    howToPlay: 'Cách chơi',
    botPlaying: 'Bot đang chơi giùm bạn.',
    autoplayOn: '🤖 Bot chơi giùm',
    autoplayOff: 'Lấy lại quyền chơi',
    autoplayPending: 'Đang chuyển quyền…',
    toMove: 'Đang đi',
    you: 'bạn',
    finalScores: 'Kết quả',
    ruleText: {
      [CapSoRuleCodes.NotAMatch]: 'Hai số phải giống nhau hoặc cộng lại bằng 10.',
      [CapSoRuleCodes.PathBlocked]:
        'Hai số phải thẳng hàng (ngang, dọc, chéo hoặc nối dòng) và không có số nào chắn giữa.',
      [CapSoRuleCodes.CellEmpty]: 'Ô đó đã được xoá.',
      [CapSoRuleCodes.SameCell]: 'Hãy chọn hai số khác nhau.',
      [CapSoRuleCodes.NoAddsLeft]: 'Đã hết lượt thêm số.',
    },
    alerts: { title: 'Cặp Số: tới bạn', body: 'Tới lượt bạn tìm cặp.' },
  },
  en: {
    yourTurn: 'Your turn: take a pair, or add numbers.',
    waiting: (name) => `Waiting for ${name}…`,
    mustAdd: 'Nothing on the board pairs: numbers have to be added.',
    pickSecond: 'Pick the second number.',
    addButton: (left) => `Add numbers (${left} left)`,
    noAddsLeft: 'No adds left',
    addsLeft: (left) => `${left} adds left`,
    pairs: (count) => (count === 1 ? '1 pair' : `${count} pairs`),
    tookPair: (name) => `${name} took a pair`,
    added: (name) => `${name} added numbers`,
    winner: (names) => `${names} wins!`,
    tie: (names) => `A tie: ${names}`,
    rules:
      'Pick two numbers that are equal or add up to 10, lined up across, down or diagonally with no number between them. Rows run on: the end of one row joins the start of the next. Adding numbers puts a few rows of random numbers on the end of the board. Most pairs wins.',
    addsLabel: 'Adds allowed',
    addsOption: (count) => (count === 0 ? 'None' : String(count)),
    cell: (value, row, col) => `${value}, row ${row}, column ${col}`,
    cleared: (row, col) => `Cleared, row ${row}, column ${col}`,
    soundOn: 'Turn sound is on',
    soundOff: 'Turn sound is off',
    howToPlay: 'How to play',
    botPlaying: 'The bot is playing for you.',
    autoplayOn: '🤖 Let the bot play',
    autoplayOff: 'Take back control',
    autoplayPending: 'Handing over…',
    toMove: 'To move',
    you: 'you',
    finalScores: 'Final scores',
    ruleText: {
      [CapSoRuleCodes.NotAMatch]: 'The two numbers must be equal or add up to 10.',
      [CapSoRuleCodes.PathBlocked]:
        'The numbers must be lined up (across, down, diagonally or running on a row) with no number between them.',
      [CapSoRuleCodes.CellEmpty]: 'That number is already cleared.',
      [CapSoRuleCodes.SameCell]: 'Pick two different numbers.',
      [CapSoRuleCodes.NoAddsLeft]: 'No adds are left.',
    },
    alerts: { title: 'Number pairs: your turn', body: 'Your turn to find a pair.' },
  },
};

export function capSoRuleText(rule: string, locale: Locale): string | null {
  return CAP_SO_TEXT[locale].ruleText[rule] ?? null;
}
