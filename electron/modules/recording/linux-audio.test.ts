import { beforeEach, describe, expect, it, vi } from 'vitest';

const execFileMock = vi.hoisted(() => vi.fn());

vi.mock('node:child_process', () => ({
  default: { execFile: execFileMock },
  execFile: execFileMock,
}));

import { getLinuxSystemAudioMonitorSource } from './linux-audio';

describe('getLinuxSystemAudioMonitorSource', () => {
  beforeEach(() => {
    execFileMock.mockReset();
  });

  function mockPactl(responses: Record<string, string>) {
    execFileMock.mockImplementation(
      (
        _command: string,
        args: string[],
        _options: unknown,
        callback: (...values: unknown[]) => void,
      ) => {
        const key = args.join(' ');
        if (!(key in responses)) {
          callback(new Error('pactl command failed'), '', '');
          return;
        }
        callback(null, responses[key], '');
      },
    );
  }

  it('selects the monitor for the current default output sink', async () => {
    mockPactl({
      'get-default-sink': 'alsa_output.pci-0000_00_1f.3.analog-stereo\n',
      'list short sources': [
        '12 alsa_input.usb-microphone.analog-stereo module-alsa-card.c s16le 2ch 44100Hz RUNNING',
        '13 alsa_output.pci-0000_00_1f.3.analog-stereo.monitor module-alsa-card.c s16le 2ch 48000Hz IDLE',
      ].join('\n'),
    });

    await expect(getLinuxSystemAudioMonitorSource()).resolves.toBe(
      'alsa_output.pci-0000_00_1f.3.analog-stereo.monitor',
    );
    expect(execFileMock).toHaveBeenCalledTimes(2);
  });

  it('does not capture a different output when the default sink monitor is absent', async () => {
    mockPactl({
      'get-default-sink': 'default_sink\n',
      'list short sources': [
        '13 alsa_output.usb_audio.monitor module-alsa-card.c s16le 2ch 48000Hz IDLE',
      ].join('\n'),
    });

    await expect(getLinuxSystemAudioMonitorSource()).resolves.toBeNull();
  });

  it('returns null when the desktop audio service is unavailable', async () => {
    execFileMock.mockImplementation(
      (
        _command: string,
        _args: string[],
        _options: unknown,
        callback: (...values: unknown[]) => void,
      ) => {
        callback(new Error('pactl not found'), '', '');
      },
    );

    await expect(getLinuxSystemAudioMonitorSource()).resolves.toBeNull();
  });

  it('returns null when no monitor source exists', async () => {
    mockPactl({
      'get-default-sink': 'alsa_output.default\n',
      'list short sources':
        '4 alsa_input.usb_microphone module-alsa-card.c s16le 2ch 44100Hz RUNNING',
    });

    await expect(getLinuxSystemAudioMonitorSource()).resolves.toBeNull();
  });
});
