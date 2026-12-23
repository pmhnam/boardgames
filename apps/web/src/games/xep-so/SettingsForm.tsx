import { parseXepSoSettings, type XepSoConfig, type XepSoSettings } from '@bgp/game-xep-so';
import type { Locale } from '../../shared/i18n/locales';
import { useLocale } from '../../shared/i18n/useT';
import type { RoomSettings, SettingsFormProps } from '../types';
import { XEP_SO_TEXT } from './text';

function chosen(config: XepSoConfig, settings: RoomSettings): XepSoSettings {
  const parsed = parseXepSoSettings(settings, config);
  return parsed.ok
    ? parsed.settings
    : { openingPoints: config.defaultOpeningPoints, turnSeconds: config.defaultTurnSeconds };
}

/** The host picks what a first play must be worth, and how long a turn lasts. */
export function XepSoSettingsForm({ config, value, onChange }: SettingsFormProps<XepSoConfig>) {
  const text = XEP_SO_TEXT[useLocale()];
  const settings = chosen(config, value);
  return (
    <div className="row wrap">
      <label className="row wrap">
        <span>{text.openingLabel}</span>
        <select
          value={settings.openingPoints}
          onChange={(event) => onChange({ ...value, openingPoints: Number(event.target.value) })}
        >
          {config.openingPointsOptions.map((points) => (
            <option key={points} value={points}>
              {text.openingOption(points)}
            </option>
          ))}
        </select>
      </label>
      <label className="row wrap">
        <span>{text.turnLabel}</span>
        <select
          value={settings.turnSeconds}
          onChange={(event) => onChange({ ...value, turnSeconds: Number(event.target.value) })}
        >
          {config.turnSecondsOptions.map((seconds) => (
            <option key={seconds} value={seconds}>
              {text.turnOption(seconds)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function describeXepSoSettings(
  settings: RoomSettings,
  config: XepSoConfig,
  _playerCount: number | undefined,
  locale: Locale,
): string | null {
  const text = XEP_SO_TEXT[locale];
  const { openingPoints, turnSeconds } = chosen(config, settings);
  return [
    `${text.openingLabel}: ${text.openingOption(openingPoints)}`,
    `${text.turnLabel}: ${text.turnOption(turnSeconds)}`,
  ].join(' · ');
}
