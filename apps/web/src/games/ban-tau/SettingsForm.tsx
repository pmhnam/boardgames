import {
  DEFAULT_BAN_TAU_SETTINGS,
  parseBanTauSettings,
  type BanTauConfig,
  type BanTauSettings,
} from '@bgp/game-ban-tau';
import type { Locale } from '../../shared/i18n/locales';
import { useLocale } from '../../shared/i18n/useT';
import type { RoomSettings, SettingsFormProps } from '../types';
import { BAN_TAU_TEXT } from './text';

function read(settings: RoomSettings): BanTauSettings {
  const parsed = parseBanTauSettings(settings);
  return parsed.ok ? parsed.settings : DEFAULT_BAN_TAU_SETTINGS;
}

/** The host picks whether a hit earns another shot. */
export function BanTauSettingsForm({
  value,
  onChange,
}: SettingsFormProps<BanTauConfig | undefined>) {
  const text = BAN_TAU_TEXT[useLocale()];
  return (
    <div className="stack-small">
      <label className="row">
        <input
          type="checkbox"
          checked={read(value).hitShootsAgain}
          onChange={(event) => onChange({ ...value, hitShootsAgain: event.target.checked })}
        />
        <span>{text.hitAgainLabel}</span>
      </label>
      <span className="muted hint">{text.hitAgainHint}</span>
    </div>
  );
}

export function describeBanTauSettings(
  settings: RoomSettings,
  _config: unknown,
  _playerCount: number | undefined,
  locale: Locale,
): string | null {
  const text = BAN_TAU_TEXT[locale];
  return read(settings).hitShootsAgain ? text.hitAgainOn : text.hitAgainOff;
}
