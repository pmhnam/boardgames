import type { TimSoConfig } from '@bgp/game-tim-so';
import type { Locale } from '../../shared/i18n/locales';
import { useLocale } from '../../shared/i18n/useT';
import type { RoomSettings, SettingsFormProps } from '../types';
import { TIM_SO_TEXT } from './text';

function chosenCount(config: TimSoConfig, settings: RoomSettings): number {
  return config.boards.some((board) => board.count === settings.count)
    ? (settings.count as number)
    : config.defaultCount;
}

/** The host picks how long a sheet to race over. */
export function TimSoSettingsForm({ config, value, onChange }: SettingsFormProps<TimSoConfig>) {
  const text = TIM_SO_TEXT[useLocale()];
  return (
    <label className="row wrap">
      <span>{text.boardLabel}</span>
      <select
        value={chosenCount(config, value)}
        onChange={(event) => onChange({ ...value, count: Number(event.target.value) })}
      >
        {config.boards.map((board) => (
          <option key={board.count} value={board.count}>
            {text.boardOption(board.count)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function describeTimSoSettings(
  settings: RoomSettings,
  config: TimSoConfig,
  _playerCount: number | undefined,
  locale: Locale,
): string | null {
  const text = TIM_SO_TEXT[locale];
  return `${text.boardLabel}: ${text.boardOption(chosenCount(config, settings))}`;
}
