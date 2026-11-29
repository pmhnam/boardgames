import type { CrewTricksConfig } from '@bgp/game-crew-tricks';
import type { Locale } from '../../shared/i18n/locales';
import { useLocale } from '../../shared/i18n/useT';
import type { RoomSettings, SettingsFormProps } from '../types';
import { CREW_TRICKS_TEXT } from './text';

function selectedIndex(config: CrewTricksConfig, settings: RoomSettings): number {
  const index = config.missions.findIndex((mission) => mission.id === settings.missionId);
  return index < 0 ? 0 : index;
}

/** The host picks which mission the team attempts. */
export function CrewTricksSettingsForm({
  config,
  value,
  onChange,
}: SettingsFormProps<CrewTricksConfig>) {
  const text = CREW_TRICKS_TEXT[useLocale()];
  return (
    <label className="row wrap">
      <span>{text.missionLabel}</span>
      <select
        value={config.missions[selectedIndex(config, value)]?.id ?? ''}
        onChange={(event) => onChange({ ...value, missionId: event.target.value })}
      >
        {config.missions.map((mission, index) => (
          <option key={mission.id} value={mission.id}>
            {text.missionOption(index + 1, mission.difficulty)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function describeCrewTricksSettings(
  settings: RoomSettings,
  config: CrewTricksConfig,
  _playerCount: number | undefined,
  locale: Locale,
): string | null {
  const index = selectedIndex(config, settings);
  const mission = config.missions[index];
  return mission ? CREW_TRICKS_TEXT[locale].missionOption(index + 1, mission.difficulty) : null;
}
