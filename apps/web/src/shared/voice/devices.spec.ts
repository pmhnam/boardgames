import { describe, expect, it } from 'vitest';
import { availableChoice, deviceOptions, parseChoice } from './devices';

const device = (kind: MediaDeviceKind, deviceId: string, label = '') => ({ kind, deviceId, label });

describe('parseChoice', () => {
  it('reads a saved choice', () => {
    expect(parseChoice('{"input":"mic-2","output":"spk-1"}')).toEqual({
      input: 'mic-2',
      output: 'spk-1',
    });
  });

  it('treats nothing saved, or anything broken, as the system devices', () => {
    for (const raw of [null, '', 'not json', '42', 'null', '{"input":3,"output":""}']) {
      expect(parseChoice(raw)).toEqual({ input: null, output: null });
    }
  });
});

describe('deviceOptions', () => {
  const devices = [
    device('audioinput', 'default', 'Default - Headset'),
    device('audioinput', 'mic-1', 'Headset'),
    device('audioinput', 'mic-2', ''),
    device('audiooutput', 'spk-1', 'Speakers'),
    device('videoinput', 'cam-1', 'Camera'),
  ];

  it('lists the devices of one kind, without the system default', () => {
    expect(deviceOptions(devices, 'audioinput', (n) => `Mic ${n}`)).toEqual([
      { id: 'mic-1', label: 'Headset' },
      { id: 'mic-2', label: 'Mic 2' },
    ]);
    expect(deviceOptions(devices, 'audiooutput', (n) => `Speaker ${n}`)).toEqual([
      { id: 'spk-1', label: 'Speakers' },
    ]);
  });

  it('leaves out devices the browser gives no id for yet', () => {
    expect(deviceOptions([device('audioinput', '')], 'audioinput', String)).toEqual([]);
  });
});

describe('availableChoice', () => {
  const options = [{ id: 'mic-1', label: 'Headset' }];

  it('keeps a choice whose device is still there', () => {
    expect(availableChoice(options, 'mic-1')).toBe('mic-1');
  });

  it('falls back to the system device once the chosen one is gone', () => {
    expect(availableChoice(options, 'mic-9')).toBeNull();
    expect(availableChoice(options, null)).toBeNull();
  });
});
