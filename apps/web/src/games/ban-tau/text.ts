import type { Locale } from '../../shared/i18n/locales';

export interface BanTauText {
  placeTitle: string;
  placeHint: string;
  rotate: string;
  horizontal: string;
  vertical: string;
  shuffle: string;
  clear: string;
  ready: string;
  shipLabel(length: number): string;
  waitingFleet(name: string): string;
  waitingBoth: string;
  yourTurn: string;
  againTurn: string;
  theirTurn(name: string): string;
  youWon: string;
  won(name: string): string;
  yourWaters: string;
  enemyWaters(name: string): string;
  watersOf(name: string): string;
  shot(name: string, coord: string, result: 'MISS' | 'HIT' | 'SUNK', length: number | null): string;
  hits(count: number): string;
  fleetReady: string;
  fleetPlacing: string;
  afloat(count: number, total: number): string;
  cell(coord: string): string;
  cellShip: string;
  cellHit: string;
  cellMiss: string;
  cellSunk: string;
  rules(hitShootsAgain: boolean): string;
  hitAgainLabel: string;
  hitAgainHint: string;
  hitAgainOn: string;
  hitAgainOff: string;
  placedCount(placed: number, total: number): string;
  sunkBanner(length: number): string;
  youLost: string;
  you: string;
  finalTitle: string;
  statShots: string;
  statHits: string;
  statAccuracy: string;
  statSunk: string;
  revealNote: string;
  howToPlay: string;
}

export const BAN_TAU_TEXT: Record<Locale, BanTauText> = {
  vi: {
    placeTitle: 'Xếp hạm đội của bạn',
    placeHint:
      'Kéo tàu vào lưới, hoặc chọn tàu rồi chạm vào ô mũi tàu. Chạm vào tàu đã đặt để xoay, kéo để dời chỗ. Phím R để xoay.',
    rotate: 'Xoay',
    horizontal: 'Nằm ngang',
    vertical: 'Nằm dọc',
    shuffle: 'Xếp ngẫu nhiên',
    clear: 'Dọn hết',
    ready: 'Xong, ra khơi!',
    shipLabel: (length) => `Tàu ${length} ô`,
    waitingFleet: (name) => `Đang chờ ${name} xếp tàu…`,
    waitingBoth: 'Hai bên đang xếp tàu…',
    yourTurn: 'Lượt của bạn: chọn một ô ở vùng biển đối thủ để bắn.',
    againTurn: 'Trúng rồi! Bắn tiếp.',
    theirTurn: (name) => `${name} đang ngắm bắn…`,
    youWon: 'Bạn đã đánh chìm cả hạm đội đối thủ. Thắng!',
    won: (name) => `${name} đã đánh chìm cả hạm đội và thắng.`,
    yourWaters: 'Vùng biển của bạn',
    enemyWaters: (name) => `Vùng biển của ${name}`,
    watersOf: (name) => `Vùng biển của ${name}`,
    shot: (name, coord, result, length) =>
      result === 'MISS'
        ? `${name} bắn ${coord}: trượt.`
        : result === 'HIT'
          ? `${name} bắn ${coord}: trúng!`
          : `${name} bắn ${coord}: chìm tàu ${length ?? ''} ô!`,
    hits: (count) => `${count} phát trúng`,
    fleetReady: 'Đã xếp xong',
    fleetPlacing: 'Đang xếp tàu',
    afloat: (count, total) => `Còn ${count}/${total} tàu`,
    cell: (coord) => `Ô ${coord}`,
    cellShip: 'có tàu',
    cellHit: 'trúng',
    cellMiss: 'trượt',
    cellSunk: 'tàu đã chìm',
    rules: (hitShootsAgain) =>
      `Mỗi bên giấu hạm đội của mình trên lưới; tàu được nằm sát nhau nhưng không chồng lên nhau. Sau đó lần lượt bắn vào một ô của đối thủ: trượt, trúng hay chìm tàu đều được báo. ${hitShootsAgain ? 'Bắn trúng thì được bắn tiếp. ' : 'Mỗi lượt chỉ một phát. '}Ai đánh chìm hết hạm đội đối thủ trước thì thắng.`,
    hitAgainLabel: 'Bắn trúng được bắn tiếp',
    hitAgainHint: 'Tắt đi thì mỗi lượt chỉ được đúng một phát, trúng hay trượt.',
    hitAgainOn: 'Trúng được bắn tiếp',
    hitAgainOff: 'Mỗi lượt một phát',
    placedCount: (placed, total) => `Đã đặt ${placed}/${total}`,
    sunkBanner: (length) => `Chìm tàu ${length} ô!`,
    youLost: 'Hạm đội của bạn đã chìm hết. Thua rồi!',
    you: 'bạn',
    finalTitle: 'Kết quả trận',
    statShots: 'Phát bắn',
    statHits: 'Trúng',
    statAccuracy: 'Tỉ lệ trúng',
    statSunk: 'Đánh chìm',
    revealNote: 'Hạm đội hai bên đã lộ diện bên dưới.',
    howToPlay: 'Cách chơi',
  },
  en: {
    placeTitle: 'Hide your fleet',
    placeHint:
      'Drag a ship onto the grid, or pick one and tap the square for its bow. Tap a placed ship to turn it, drag it to move it. R rotates.',
    rotate: 'Rotate',
    horizontal: 'Across',
    vertical: 'Down',
    shuffle: 'Shuffle',
    clear: 'Clear',
    ready: 'Ready, set sail!',
    shipLabel: (length) => `${length}-square ship`,
    waitingFleet: (name) => `Waiting for ${name} to hide their fleet…`,
    waitingBoth: 'Both sides are hiding their fleets…',
    yourTurn: "Your turn: pick a square in your opponent's waters.",
    againTurn: 'A hit! Fire again.',
    theirTurn: (name) => `${name} is taking aim…`,
    youWon: "You sank your opponent's whole fleet. You win!",
    won: (name) => `${name} sank the whole fleet and wins.`,
    yourWaters: 'Your waters',
    enemyWaters: (name) => `${name}'s waters`,
    watersOf: (name) => `${name}'s waters`,
    shot: (name, coord, result, length) =>
      result === 'MISS'
        ? `${name} fired at ${coord}: a miss.`
        : result === 'HIT'
          ? `${name} fired at ${coord}: a hit!`
          : `${name} fired at ${coord}: sank a ${length ?? ''}-square ship!`,
    hits: (count) => (count === 1 ? '1 hit' : `${count} hits`),
    fleetReady: 'Fleet hidden',
    fleetPlacing: 'Hiding a fleet',
    afloat: (count, total) => `${count}/${total} ships afloat`,
    cell: (coord) => `Square ${coord}`,
    cellShip: 'ship',
    cellHit: 'hit',
    cellMiss: 'miss',
    cellSunk: 'sunk ship',
    rules: (hitShootsAgain) =>
      `Each side hides a fleet on the grid; ships may touch but never share a square. Then take turns firing at a square of the other's waters: every shot is called a miss, a hit or a sinking. ${hitShootsAgain ? 'A hit earns another shot. ' : 'One shot a turn. '}Sink the whole enemy fleet first to win.`,
    hitAgainLabel: 'A hit earns another shot',
    hitAgainHint: 'Off, every turn is exactly one shot, hit or miss.',
    hitAgainOn: 'Hits shoot again',
    hitAgainOff: 'One shot a turn',
    placedCount: (placed, total) => `${placed}/${total} placed`,
    sunkBanner: (length) => `${length}-square ship sunk!`,
    youLost: 'Your whole fleet is sunk. You lose!',
    you: 'you',
    finalTitle: 'Final result',
    statShots: 'Shots',
    statHits: 'Hits',
    statAccuracy: 'Accuracy',
    statSunk: 'Sunk',
    revealNote: 'Both fleets are shown below.',
    howToPlay: 'How to play',
  },
};

const COLUMNS = 'ABCDEFGHIJKLMNO';

/** A square as players call it out: a column letter and a row number, like B7. */
export function coordOf(row: number, col: number): string {
  return `${COLUMNS[col] ?? col + 1}${row + 1}`;
}

export function columnLabel(col: number): string {
  return COLUMNS[col] ?? String(col + 1);
}
