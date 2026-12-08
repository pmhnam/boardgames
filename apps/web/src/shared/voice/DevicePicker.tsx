import { useId } from 'react';
import { useT } from '../i18n/useT';
import { availableChoice, deviceOptions, outputSelectable } from './devices';
import { useVoiceActions, useVoiceView } from './VoiceProvider';
import { PROBLEM_TEXT } from './voice-text';

/** Where the viewer's voice comes from and where the call's sound goes. */
export function DevicePicker() {
  const t = useT();
  const id = useId();
  const { choice, devices, inputProblem } = useVoiceView();
  const { setInput, setOutput } = useVoiceActions();
  const inputs = deviceOptions(devices, 'audioinput', (n) => t('voice.unnamedMic', { n }));
  const outputs = deviceOptions(devices, 'audiooutput', (n) => t('voice.unnamedSpeaker', { n }));
  const canChooseOutput = outputSelectable();

  return (
    <div className="voice-devices">
      <label htmlFor={`${id}-input`}>{t('voice.microphone')}</label>
      <select
        id={`${id}-input`}
        value={availableChoice(inputs, choice.input) ?? ''}
        onChange={(event) => setInput(event.target.value || null)}
      >
        <option value="">{t('voice.systemDevice')}</option>
        {inputs.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <label htmlFor={`${id}-output`}>{t('voice.speaker')}</label>
      {canChooseOutput ? (
        <select
          id={`${id}-output`}
          value={availableChoice(outputs, choice.output) ?? ''}
          onChange={(event) => setOutput(event.target.value || null)}
        >
          <option value="">{t('voice.systemDevice')}</option>
          {outputs.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <span id={`${id}-output`} className="muted">
          {t('voice.outputUnsupported')}
        </span>
      )}
      {inputProblem && (
        <p className="error" role="alert">
          {t(PROBLEM_TEXT[inputProblem])}
        </p>
      )}
    </div>
  );
}
