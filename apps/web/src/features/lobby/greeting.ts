import type { MessageKey } from '../../shared/i18n/vi';

/** The greeting for the hour on the viewer's own clock (0–23). */
export function greetingKey(hour: number): MessageKey {
  if (hour >= 5 && hour < 11) return 'lobby.greeting.morning';
  if (hour >= 11 && hour < 18) return 'lobby.greeting.afternoon';
  if (hour >= 18 && hour < 23) return 'lobby.greeting.evening';
  return 'lobby.greeting.night';
}
