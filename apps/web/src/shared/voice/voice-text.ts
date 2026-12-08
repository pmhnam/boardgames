import { errorText } from '../i18n/errors';
import type { Translate } from '../i18n/useT';
import type { MessageKey } from '../i18n/vi';
import type { VoiceProblem } from './VoiceCall';
import type { VoiceNotice } from './VoiceProvider';

export const PROBLEM_TEXT: Record<VoiceProblem, MessageKey> = {
  unsupported: 'voice.unsupported',
  'mic-denied': 'voice.micDenied',
  'mic-missing': 'voice.micMissing',
  'mic-failed': 'voice.micFailed',
};

export function noticeText(t: Translate, notice: VoiceNotice): string {
  if (notice.kind === 'problem') return t(PROBLEM_TEXT[notice.problem]);
  if (notice.kind === 'removed') return t('voice.removed');
  return errorText(t, notice.error);
}
