import type { CaptureBackend, SystemAudioSupport } from '../../../src/types/index';

/**
 * Whether the capture path this machine uses records system (desktop) audio
 * into the screen recording:
 * - macOS 13+: the native ScreenCaptureKit helper captures system audio.
 * - macOS 12 and earlier: the FFmpeg AVFoundation fallback grabs the screen
 *   only (`Capture screen N:none`), so there is no system audio.
 * - Windows: the native helper records the default output device through
 *   WASAPI loopback.
 * - Linux X11: FFmpeg captures the default PulseAudio/PipeWire sink monitor
 *   when one is available. Wayland portal capture still has no system audio.
 */
export function getSystemAudioSupport(options: {
  platform: NodeJS.Platform;
  captureBackend: CaptureBackend;
  linuxSystemAudioAvailable?: boolean;
}): SystemAudioSupport {
  const { platform, captureBackend, linuxSystemAudioAvailable = false } = options;

  if (captureBackend === 'unsupported') {
    return { supported: false, reason: 'platform-not-supported' };
  }
  if (platform === 'darwin') {
    return captureBackend === 'native'
      ? { supported: true }
      : { supported: false, reason: 'macos-too-old' };
  }
  if (platform === 'win32') {
    return captureBackend === 'native'
      ? { supported: true }
      : { supported: false, reason: 'platform-not-supported' };
  }
  if (platform === 'linux') {
    return captureBackend === 'ffmpeg-x11' && linuxSystemAudioAvailable
      ? { supported: true }
      : { supported: false, reason: 'linux-not-supported' };
  }
  return { supported: false, reason: 'platform-not-supported' };
}
