import { parseNoiTuSettings, type NoiTuConfig } from '@bgp/game-noi-tu';
import type { Locale } from '../../shared/i18n/locales';
import { useLocale } from '../../shared/i18n/useT';
import type { RoomSettings, SettingsFormProps } from '../types';
import { NOI_TU_TEXT } from './text';

function chosenSeconds(config: NoiTuConfig, settings: RoomSettings): number {
  const parsed = parseNoiTuSettings(settings, config);
  return parsed.ok ? parsed.settings.turnSeconds : config.defaultTurnSeconds;
}

/** The host picks how long each player has to find a word. */
export function NoiTuSettingsForm({ config, value, onChange }: SettingsFormProps<NoiTuConfig>) {
  const text = NOI_TU_TEXT[useLocale()];
  return (
    <label className="row wrap">
      <span>{text.turnLabel}</span>
      <select
        value={chosenSeconds(config, value)}
        onChange={(event) => onChange({ ...value, turnSeconds: Number(event.target.value) })}
      >
        {config.turnSecondsOptions.map((seconds) => (
          <option key={seconds} value={seconds}>
            {text.turnOption(seconds)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function describeNoiTuSettings(
  settings: RoomSettings,
  config: NoiTuConfig,
  _playerCount: number | undefined,
  locale: Locale,
): string | null {
  const text = NOI_TU_TEXT[locale];
  return `${text.turnLabel}: ${text.turnOption(chosenSeconds(config, settings))}`;
}
