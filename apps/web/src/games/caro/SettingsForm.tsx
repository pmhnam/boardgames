import { DEFAULT_CARO_SETTINGS, parseCaroSettings, type CaroSettings } from '@bgp/game-caro';
import type { Locale } from '../../shared/i18n/locales';
import { useLocale } from '../../shared/i18n/useT';
import type { RoomSettings, SettingsFormProps } from '../types';
import { CARO_TEXT } from './text';

function read(settings: RoomSettings): CaroSettings {
  const parsed = parseCaroSettings(settings);
  return parsed.ok ? parsed.settings : DEFAULT_CARO_SETTINGS;
}

/** The host turns the blocked-ends rule on or off. */
export function CaroSettingsForm({ value, onChange }: SettingsFormProps) {
  const text = CARO_TEXT[useLocale()];
  return (
    <div className="stack-small">
      <label className="row">
        <input
          type="checkbox"
          checked={read(value).blockedEndsRule}
          onChange={(event) => onChange({ ...value, blockedEndsRule: event.target.checked })}
        />
        <span>{text.blockedEndsLabel}</span>
      </label>
      <span className="muted hint">{text.blockedEndsHint}</span>
    </div>
  );
}

export function describeCaroSettings(
  settings: RoomSettings,
  _config: unknown,
  _playerCount: number | undefined,
  locale: Locale,
): string | null {
  const text = CARO_TEXT[locale];
  return read(settings).blockedEndsRule ? text.blockedEndsOn : text.blockedEndsOff;
}
