import { execFile } from 'node:child_process';

const PACTL_TIMEOUT_MS = 2000;

function runPactl(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      'pactl',
      args,
      { timeout: PACTL_TIMEOUT_MS, windowsHide: true, maxBuffer: 1024 * 1024 },
      (error, stdout) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(String(stdout));
      },
    );
  });
}

/**
 * Resolve the current PulseAudio/PipeWire monitor source. PipeWire's Pulse
 * compatibility server exposes sink monitors through the same pactl API.
 * Returns null when the audio server, default sink, or monitor is unavailable.
 */
export async function getLinuxSystemAudioMonitorSource(): Promise<string | null> {
  try {
    const sinkOutput = await runPactl(['get-default-sink']);
    const defaultSink = sinkOutput.trim().split(/\r?\n/, 1)[0];
    if (!defaultSink || /\s/.test(defaultSink)) {
      return null;
    }

    const sourcesOutput = await runPactl(['list', 'short', 'sources']);
    const sourceNames = sourcesOutput
      .split(/\r?\n/)
      .map((line) => line.trim().split(/\s+/, 3)[1])
      .filter((name): name is string => Boolean(name));

    const preferred = `${defaultSink}.monitor`;
    return sourceNames.includes(preferred) ? preferred : null;
  } catch {
    // pactl is optional. Recording video must remain available when the
    // desktop audio server is missing or temporarily unavailable.
    return null;
  }
}
