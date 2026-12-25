import { XepSoRuleCodes, type XepSoSuit } from '@bgp/game-xep-so';
import type { Locale } from '../../shared/i18n/locales';

export interface XepSoText {
  suit: Record<XepSoSuit, string>;
  tile(value: number, suit: string): string;
  wild: string;
  wildAs(value: number): string;
  yourTurn: string;
  theirTurn(name: string): string;
  secondsLeft(seconds: number): string;
  tiles(count: number): string;
  notOpened: string;
  pool(count: number): string;
  table: string;
  emptyTable: string;
  rack: string;
  newSet: string;
  takeBack: string;
  sortBy: string;
  bySuit: string;
  byValue: string;
  play(count: number): string;
  draw: string;
  pass: string;
  undo: string;
  reset: string;
  hintArrange: string;
  hintStart: string;
  hintOpen(points: number): string;
  hintOpenAny: string;
  hintBroken(count: number): string;
  hintOpening(points: number, needed: number): string;
  hintReady: string;
  hintSelected(count: number): string;
  played(name: string, count: number): string;
  drew(name: string): string;
  passed(name: string): string;
  timedOut: string;
  youWon: string;
  won(names: string): string;
  ending: Record<'RACK_EMPTY' | 'STUCK', string>;
  left(points: number): string;
  autoplay: string;
  autoplayStop: string;
  autoplayOn: string;
  rules(opening: number): string;
  openingLabel: string;
  openingOption(points: number): string;
  turnLabel: string;
  turnOption(seconds: number): string;
  ruleText: Record<string, string>;
}

export const XEP_SO_TEXT: Record<Locale, XepSoText> = {
  vi: {
    suit: { sun: 'mặt trời', leaf: 'lá', wave: 'sóng', plum: 'hoa mận' },
    tile: (value, suit) => `${value} ${suit}`,
    wild: 'ngôi sao',
    wildAs: (value) => `ngôi sao, thay cho ${value}`,
    yourTurn: 'Đến lượt bạn',
    theirTurn: (name) => `Lượt của ${name}`,
    secondsLeft: (seconds) => `còn ${seconds} giây`,
    tiles: (count) => `${count} quân`,
    notOpened: 'chưa mở bài',
    pool: (count) => `Còn ${count} quân để bốc`,
    table: 'Mặt bàn',
    emptyTable: 'Chưa có bộ nào trên bàn.',
    rack: 'Giá của bạn',
    newSet: 'Bộ mới',
    takeBack: 'Lấy về giá',
    sortBy: 'Xếp theo',
    bySuit: 'Hoa',
    byValue: 'Số',
    play: (count) => (count > 0 ? `Đánh ${count} quân` : 'Đánh'),
    draw: 'Bốc một quân',
    pass: 'Bỏ lượt',
    undo: 'Lùi một bước',
    reset: 'Làm lại',
    hintArrange: 'Kéo quân trên giá để sắp theo ý bạn.',
    hintStart: 'Chạm hoặc kéo quân để xếp bộ, không thì bốc một quân.',
    hintOpen: (points) => `Lần đầu ra bài: xếp bộ từ giá của bạn, tổng ít nhất ${points} điểm.`,
    hintOpenAny: 'Lần đầu ra bài: chỉ dùng quân trên giá của bạn.',
    hintBroken: (count) => `Còn ${count} bộ chưa hợp lệ.`,
    hintOpening: (points, needed) => `Mở bài: ${points}/${needed} điểm.`,
    hintReady: 'Bàn hợp lệ, có thể đánh.',
    hintSelected: (count) => `Đã chọn ${count} quân: chạm vào một bộ hoặc “Bộ mới”.`,
    played: (name, count) => `${name} đánh ${count} quân.`,
    drew: (name) => `${name} bốc một quân.`,
    passed: (name) => `${name} bỏ lượt.`,
    timedOut: 'Hết giờ.',
    youWon: 'Bạn thắng!',
    won: (names) => `${names} thắng!`,
    ending: {
      RACK_EMPTY: 'Đã đánh hết quân trên giá.',
      STUCK: 'Hết quân để bốc và không ai đánh được nữa: giá ít điểm nhất thắng.',
    },
    left: (points) => `còn ${points} điểm trên giá`,
    autoplay: 'Để máy đánh hộ',
    autoplayStop: 'Tự đánh tiếp',
    autoplayOn: 'Máy đang đánh hộ bạn.',
    rules: (opening) =>
      `Bộ hợp lệ là dãy từ ba số liên tiếp cùng hoa, hoặc nhóm ba, bốn quân cùng số khác hoa. Ngôi sao thay được mọi quân. Lần đầu ra bài phải dùng quân của mình${
        opening > 0 ? `, tổng ít nhất ${opening} điểm` : ''
      }; sau đó được thêm vào và xếp lại mọi bộ trên bàn, miễn là cuối lượt bộ nào cũng hợp lệ và không quân nào trên bàn bị lấy về. Không đánh thì bốc một quân. Ai hết quân trước thì thắng.`,
    openingLabel: 'Điểm mở bài',
    openingOption: (points) => (points === 0 ? 'Không cần' : `${points} điểm`),
    turnLabel: 'Thời gian mỗi lượt',
    turnOption: (seconds) => (seconds === 0 ? 'Không giới hạn' : `${seconds} giây`),
    ruleText: {
      [XepSoRuleCodes.InvalidSet]: 'Mỗi bộ phải là một dãy hoặc một nhóm.',
      [XepSoRuleCodes.OpeningTooLow]: 'Lần đầu ra bài chưa đủ điểm.',
      [XepSoRuleCodes.OpeningTouchesTable]: 'Mở bài bằng quân của mình trước đã.',
      [XepSoRuleCodes.TableTileMissing]: 'Quân trên bàn phải ở lại trên bàn.',
      [XepSoRuleCodes.NothingPlayed]: 'Phải đánh ít nhất một quân từ giá.',
      [XepSoRuleCodes.PoolEmpty]: 'Hết quân để bốc rồi.',
      [XepSoRuleCodes.PoolNotEmpty]: 'Vẫn còn quân để bốc.',
      [XepSoRuleCodes.TimeUp]: 'Hết giờ rồi.',
    },
  },
  en: {
    suit: { sun: 'sun', leaf: 'leaf', wave: 'wave', plum: 'plum' },
    tile: (value, suit) => `${value} of ${suit}`,
    wild: 'star',
    wildAs: (value) => `star, standing for ${value}`,
    yourTurn: 'Your turn',
    theirTurn: (name) => `${name}’s turn`,
    secondsLeft: (seconds) => `${seconds}s left`,
    tiles: (count) => (count === 1 ? '1 tile' : `${count} tiles`),
    notOpened: 'not opened',
    pool: (count) => (count === 1 ? '1 tile left to draw' : `${count} tiles left to draw`),
    table: 'Table',
    emptyTable: 'No sets on the table yet.',
    rack: 'Your rack',
    newSet: 'New set',
    takeBack: 'Take back',
    sortBy: 'Sort by',
    bySuit: 'Suit',
    byValue: 'Number',
    play: (count) => (count > 0 ? `Play ${count === 1 ? '1 tile' : `${count} tiles`}` : 'Play'),
    draw: 'Draw a tile',
    pass: 'Pass',
    undo: 'Undo',
    reset: 'Start over',
    hintArrange: 'Drag the tiles on your rack into any order you like.',
    hintStart: 'Tap or drag tiles to build sets, or draw a tile.',
    hintOpen: (points) => `Your first play: sets from your own rack worth at least ${points}.`,
    hintOpenAny: 'Your first play: use only tiles from your own rack.',
    hintBroken: (count) =>
      count === 1 ? '1 set is not finished yet.' : `${count} sets are not finished yet.`,
    hintOpening: (points, needed) => `Opening: ${points}/${needed} points.`,
    hintReady: 'Every set is good. Ready to play.',
    hintSelected: (count) =>
      `${count === 1 ? '1 tile' : `${count} tiles`} picked: tap a set, or “New set”.`,
    played: (name, count) => `${name} played ${count === 1 ? '1 tile' : `${count} tiles`}.`,
    drew: (name) => `${name} drew a tile.`,
    passed: (name) => `${name} passed.`,
    timedOut: 'Out of time.',
    youWon: 'You win!',
    won: (names) => `${names} won!`,
    ending: {
      RACK_EMPTY: 'The last tile left the rack.',
      STUCK: 'Nothing left to draw and nobody could play: the lightest rack wins.',
    },
    left: (points) =>
      points === 1 ? '1 point left on the rack' : `${points} points left on the rack`,
    autoplay: 'Let the computer play',
    autoplayStop: 'Take over again',
    autoplayOn: 'The computer is playing for you.',
    rules: (opening) =>
      `A set is a run of three or more numbers of one suit, or a group of three or four tiles of one number in different suits. A star stands for any tile. Your first play uses your own tiles only${
        opening > 0 ? `, worth at least ${opening} points` : ''
      }. After that you may add to and rearrange every set on the table, as long as each is good when you finish and nothing on the table goes back to a rack. If you do not play, draw a tile. First to empty their rack wins.`,
    openingLabel: 'First play worth',
    openingOption: (points) => (points === 0 ? 'Anything' : `${points} points`),
    turnLabel: 'Time per turn',
    turnOption: (seconds) => (seconds === 0 ? 'No limit' : `${seconds} seconds`),
    ruleText: {
      [XepSoRuleCodes.InvalidSet]: 'Every set must be a run or a group.',
      [XepSoRuleCodes.OpeningTooLow]: 'Your first play is not worth enough yet.',
      [XepSoRuleCodes.OpeningTouchesTable]: 'Open with your own tiles first.',
      [XepSoRuleCodes.TableTileMissing]: 'Tiles on the table must stay there.',
      [XepSoRuleCodes.NothingPlayed]: 'Play at least one tile from your rack.',
      [XepSoRuleCodes.PoolEmpty]: 'There are no tiles left to draw.',
      [XepSoRuleCodes.PoolNotEmpty]: 'There are still tiles to draw.',
      [XepSoRuleCodes.TimeUp]: 'Time is up.',
    },
  },
};

export function xepSoRuleText(rule: string, locale: Locale): string | null {
  return XEP_SO_TEXT[locale].ruleText[rule] ?? null;
}
