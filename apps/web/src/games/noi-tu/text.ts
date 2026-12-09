import { NoiTuRuleCodes } from '@bgp/game-noi-tu';
import type { Locale } from '../../shared/i18n/locales';

export interface NoiTuText {
  follow: string;
  yourTurn: string;
  theirTurn(name: string): string;
  placeholder: string;
  say: string;
  giveUp: string;
  giveUpConfirm: string;
  cancel: string;
  dictionaryOnly: string;
  startWord: string;
  viaVote: string;
  words(count: number): string;
  out: string;
  outReason: Record<'TIMEOUT' | 'GIVE_UP', string>;
  secondsLeft(seconds: number): string;
  voteAsk(name: string, word: string): string;
  voteAccept: string;
  voteReject: string;
  voteWaiting(done: number, total: number): string;
  voteYours(word: string): string;
  voteAccepted(word: string): string;
  voteRejected(word: string): string;
  winner(name: string): string;
  youWon: string;
  chainLength(count: number): string;
  spectating: string;
  rules: string;
  turnLabel: string;
  turnOption(seconds: number): string;
  ruleText: Record<string, string>;
}

export const NOI_TU_TEXT: Record<Locale, NoiTuText> = {
  vi: {
    follow: 'Nối tiếp',
    yourTurn: 'Đến lượt bạn',
    theirTurn: (name) => `Lượt của ${name}`,
    placeholder: 'tiếng thứ hai…',
    say: 'Nối',
    giveUp: 'Chịu',
    giveUpConfirm: 'Chịu thua thật à?',
    cancel: 'Thôi',
    dictionaryOnly: 'Từ vừa rồi bị bác: lượt này chỉ được nói từ có trong từ điển.',
    startWord: 'từ mở đầu',
    viaVote: 'được bỏ phiếu chấp nhận',
    words: (count) => `${count} từ`,
    out: 'Bị loại',
    outReason: { TIMEOUT: 'hết giờ', GIVE_UP: 'chịu thua' },
    secondsLeft: (seconds) => `còn ${seconds} giây`,
    voteAsk: (name, word) => `${name} nói “${word}”, không có trong từ điển. Có chấp nhận không?`,
    voteAccept: 'Chấp nhận',
    voteReject: 'Bác',
    voteWaiting: (done, total) => `Đang bỏ phiếu: ${done}/${total}`,
    voteYours: (word) => `Mọi người đang bỏ phiếu cho “${word}”…`,
    voteAccepted: (word) => `“${word}” được chấp nhận.`,
    voteRejected: (word) => `“${word}” bị bác.`,
    winner: (name) => `${name} thắng!`,
    youWon: 'Bạn thắng!',
    chainLength: (count) => `Chuỗi dài ${count} từ`,
    spectating: 'Bạn đang xem',
    rules:
      'Lần lượt nói một từ hai tiếng, bắt đầu bằng tiếng cuối của từ trước (con mèo → mèo con → con cá). Không lặp từ đã nói. Từ không có trong từ điển thì những người còn lại bỏ phiếu; bị bác thì nói từ khác. Hết giờ hoặc chịu thua là bị loại, người kế bắt đầu từ một từ mới. Người cuối cùng còn lại thắng.',
    turnLabel: 'Thời gian mỗi lượt',
    turnOption: (seconds) => `${seconds} giây`,
    ruleText: {
      [NoiTuRuleCodes.NotTwoSyllables]: 'Hãy nói một từ đúng hai tiếng.',
      [NoiTuRuleCodes.WrongStartSyllable]: 'Từ phải bắt đầu bằng tiếng cuối của từ trước.',
      [NoiTuRuleCodes.AlreadyUsed]: 'Từ này đã được nói rồi.',
      [NoiTuRuleCodes.WordBanned]: 'Từ này không được dùng.',
      [NoiTuRuleCodes.NotInDictionary]: 'Lượt này chỉ còn được nói từ có trong từ điển.',
      [NoiTuRuleCodes.VoteInProgress]: 'Chờ mọi người bỏ phiếu đã.',
      [NoiTuRuleCodes.TimeUp]: 'Hết giờ rồi.',
      [NoiTuRuleCodes.AlreadyVoted]: 'Bạn đã bỏ phiếu rồi.',
      [NoiTuRuleCodes.Eliminated]: 'Bạn đã bị loại.',
    },
  },
  en: {
    follow: 'Follow on from',
    yourTurn: 'Your turn',
    theirTurn: (name) => `${name}’s turn`,
    placeholder: 'second syllable…',
    say: 'Say it',
    giveUp: 'Give up',
    giveUpConfirm: 'Really give up?',
    cancel: 'No',
    dictionaryOnly: 'Your last word was refused: only dictionary words this turn.',
    startWord: 'start word',
    viaVote: 'accepted by vote',
    words: (count) => (count === 1 ? '1 word' : `${count} words`),
    out: 'Out',
    outReason: { TIMEOUT: 'out of time', GIVE_UP: 'gave up' },
    secondsLeft: (seconds) => `${seconds}s left`,
    voteAsk: (name, word) => `${name} said “${word}”, which is not in the dictionary. Accept it?`,
    voteAccept: 'Accept',
    voteReject: 'Refuse',
    voteWaiting: (done, total) => `Voting: ${done}/${total}`,
    voteYours: (word) => `Everyone is voting on “${word}”…`,
    voteAccepted: (word) => `“${word}” was accepted.`,
    voteRejected: (word) => `“${word}” was refused.`,
    winner: (name) => `${name} wins!`,
    youWon: 'You win!',
    chainLength: (count) => `A chain of ${count} words`,
    spectating: 'You are watching',
    rules:
      'Take turns saying a two-syllable Vietnamese word that starts with the last syllable of the word before (con mèo → mèo con → con cá). No word twice. A word the dictionary lacks is put to the others’ vote; if refused, say another. Run out of time or give up and you are out, and the next player starts from a new word. The last one left wins.',
    turnLabel: 'Time per turn',
    turnOption: (seconds) => `${seconds} seconds`,
    ruleText: {
      [NoiTuRuleCodes.NotTwoSyllables]: 'Say a word of exactly two syllables.',
      [NoiTuRuleCodes.WrongStartSyllable]:
        'The word must start with the last syllable of the one before.',
      [NoiTuRuleCodes.AlreadyUsed]: 'That word has been said already.',
      [NoiTuRuleCodes.WordBanned]: 'That word is not allowed.',
      [NoiTuRuleCodes.NotInDictionary]: 'Only dictionary words for the rest of this turn.',
      [NoiTuRuleCodes.VoteInProgress]: 'Wait for the vote first.',
      [NoiTuRuleCodes.TimeUp]: 'Time is up.',
      [NoiTuRuleCodes.AlreadyVoted]: 'You have voted already.',
      [NoiTuRuleCodes.Eliminated]: 'You are out of this game.',
    },
  },
};

export function noiTuRuleText(rule: string, locale: Locale): string | null {
  return NOI_TU_TEXT[locale].ruleText[rule] ?? null;
}
