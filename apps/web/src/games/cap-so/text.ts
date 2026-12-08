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
    soundOn: '🔔 Âm báo',
    soundOff: '🔕 Tắt âm',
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
    soundOn: '🔔 Sound on',
    soundOff: '🔕 Sound off',
    alerts: { title: 'Number pairs: your turn', body: 'Your turn to find a pair.' },
  },
};
