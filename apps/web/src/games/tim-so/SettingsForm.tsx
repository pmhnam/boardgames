import { isTimSoCountOnOffer, type TimSoConfig } from '@bgp/game-tim-so';
import { useEffect, useId, useState } from 'react';
import type { Locale } from '../../shared/i18n/locales';
import { useLocale } from '../../shared/i18n/useT';
import type { RoomSettings, SettingsFormProps } from '../types';
import { typedCount } from './count';
import { TIM_SO_TEXT } from './text';

function chosenCount(config: TimSoConfig, settings: RoomSettings): number {
  return isTimSoCountOnOffer(config, settings.count) ? settings.count : config.defaultCount;
}

/** The host types how many numbers go on the sheet. */
export function TimSoSettingsForm({ config, value, onChange }: SettingsFormProps<TimSoConfig>) {
  const text = TIM_SO_TEXT[useLocale()];
  const hintId = useId();
  const chosen = chosenCount(config, value);
  // What is in the box, kept apart from the setting so the host can clear it to type anew.
  const [draft, setDraft] = useState(String(chosen));
  const valid = typedCount(config, draft) !== null;

  // Follow the setting when it changes from elsewhere (another tab, a reset), not mid-typing.
  useEffect(() => {
    setDraft((current) => (typedCount(config, current) === chosen ? current : String(chosen)));
  }, [chosen, config]);

  return (
    <div className="tim-count">
      <label className="row wrap">
        <span>{text.countLabel}</span>
        <input
          type="number"
          inputMode="numeric"
          min={config.minCount}
          max={config.maxCount}
          step={1}
          value={draft}
          aria-invalid={!valid}
          aria-describedby={hintId}
          onChange={(event) => {
            setDraft(event.target.value);
            const count = typedCount(config, event.target.value);
            if (count !== null && count !== chosen) onChange({ ...value, count });
          }}
          onBlur={() => {
            if (!valid) setDraft(String(chosen));
          }}
        />
      </label>
      <span id={hintId} className={valid ? 'muted' : 'error'} role={valid ? undefined : 'alert'}>
        {text.countHint(config.minCount, config.maxCount)}
      </span>
    </div>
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
