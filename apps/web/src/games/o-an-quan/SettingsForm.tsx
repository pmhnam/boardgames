import {
  DEFAULT_O_AN_QUAN_CONFIG,
  DEFAULT_O_AN_QUAN_SETTINGS,
  parseOAnQuanSettings,
  type OAnQuanConfig,
  type OAnQuanSettings,
} from '@bgp/game-o-an-quan';
import type { Locale } from '../../shared/i18n/locales';
import { useLocale } from '../../shared/i18n/useT';
import type { RoomSettings, SettingsFormProps } from '../types';
import { O_AN_QUAN_TEXT } from './text';

function read(settings: RoomSettings): OAnQuanSettings {
  const parsed = parseOAnQuanSettings(settings);
  return parsed.ok ? parsed.settings : DEFAULT_O_AN_QUAN_SETTINGS;
}

/** The host turns the quan non rule on or off. */
export function OAnQuanSettingsForm({
  config,
  value,
  onChange,
}: SettingsFormProps<OAnQuanConfig | undefined>) {
  const text = O_AN_QUAN_TEXT[useLocale()];
  return (
    <div className="stack-small">
      <label className="row">
        <input
          type="checkbox"
          checked={read(value).quanNonRule}
          onChange={(event) => onChange({ ...value, quanNonRule: event.target.checked })}
        />
        <span>{text.quanNonLabel}</span>
      </label>
      <span className="muted hint">
        {text.quanNonHint((config ?? DEFAULT_O_AN_QUAN_CONFIG).quanNonMinDan)}
      </span>
    </div>
  );
}

export function describeOAnQuanSettings(
  settings: RoomSettings,
  _config: unknown,
  _playerCount: number | undefined,
  locale: Locale,
): string | null {
  const text = O_AN_QUAN_TEXT[locale];
  return read(settings).quanNonRule ? text.quanNonOn : text.quanNonOff;
}
