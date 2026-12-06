import type { CapSoConfig } from '@bgp/game-cap-so';
import type { Locale } from '../../shared/i18n/locales';
import { useLocale } from '../../shared/i18n/useT';
import type { RoomSettings, SettingsFormProps } from '../types';
import { CAP_SO_TEXT } from './text';

function chosenAdds(config: CapSoConfig, settings: RoomSettings): number {
  const adds = settings.adds;
  return typeof adds === 'number' && Number.isInteger(adds) && adds >= 0 && adds <= config.maxAdds
    ? adds
    : config.defaultAdds;
}

/** The host picks how many times the table may add numbers. */
export function CapSoSettingsForm({ config, value, onChange }: SettingsFormProps<CapSoConfig>) {
  const text = CAP_SO_TEXT[useLocale()];
  return (
    <label className="row wrap">
      <span>{text.addsLabel}</span>
      <select
        value={chosenAdds(config, value)}
        onChange={(event) => onChange({ ...value, adds: Number(event.target.value) })}
      >
        {Array.from({ length: config.maxAdds + 1 }, (_, count) => (
          <option key={count} value={count}>
            {text.addsOption(count)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function describeCapSoSettings(
  settings: RoomSettings,
  config: CapSoConfig,
  _playerCount: number | undefined,
  locale: Locale,
): string | null {
  const text = CAP_SO_TEXT[locale];
  return `${text.addsLabel}: ${text.addsOption(chosenAdds(config, settings))}`;
}
