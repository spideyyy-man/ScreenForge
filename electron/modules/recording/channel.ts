import type { WebContents } from 'electron';
import { CH } from '../../channels';
import { handleChannel, handleChannelWithSender, listenChannel } from '../../lib/ipc-main';
import type { ConcatRecordingsOptions, SelectedArea } from '../../../src/types/index';
import {
  saveRecording,
  saveAudioCapture,
  saveCameraCapture,
  beginRecordingStream,
  appendRecordingStream,
  finishRecordingStream,
  abortRecordingStream,
  abortRecordingStreamsForSender,
  mergeAudio,
  startRecording,
  stopRecording,
  discardRecording,
  pauseRecording,
  resumeRecording,
  activateAppendMode,
  getAppendMode,
  clearAppendMode,
  concatRecordings,
  reencodeRecording,
  getCaptureBackend,
  getSystemAudioSupportForCapture,
} from './service';

const streamCleanupSenders = new WeakSet<WebContents>();

export function registerRecordingChannels(): void {
  handleChannel<
    [string, SelectedArea | null | undefined, { rendererCapture?: boolean } | undefined],
    void
  >(CH.recording.START, (sourceId, cropArea, options) =>
    startRecording(sourceId, cropArea ?? null, options),
  );

  handleChannel(
    CH.recording.STOP,
    async (rendererCapture?: { webmPath: string; width?: number; height?: number }) => {
      const {
        events,
        startTime,
        stopTime,
        durationMs,
        recordingArea,
        captureBoundsTimeline,
        hasEmbeddedAudio,
        filePath,
        areaCrop,
      } = await stopRecording(rendererCapture);
      return {
        mouseData: events,
        startTime,
        stopTime,
        durationMs,
        recordingArea,
        captureBoundsTimeline,
        hasEmbeddedAudio,
        filePath,
        areaCrop,
      };
    },
  );

  handleChannel(CH.recording.DISCARD, () => discardRecording());

  listenChannel(CH.recording.PAUSE, () => pauseRecording());
  listenChannel(CH.recording.RESUME, () => resumeRecording());

  // Manual save triggered from TopNav — writes the final processed buffer to the
  // user's output folder after export encoding.
  handleChannel<[ArrayBuffer], string>(CH.recording.SAVE, (buffer) => saveRecording(buffer));

  handleChannel<[ArrayBuffer], string>(CH.recording.SAVE_AUDIO, (buffer) =>
    saveAudioCapture(buffer),
  );

  handleChannel<[ArrayBuffer], string>(CH.recording.SAVE_CAMERA, (buffer) =>
    saveCameraCapture(buffer),
  );

  handleChannelWithSender<['microphone' | 'camera' | 'screen'], string>(
    CH.recording.STREAM_BEGIN,
    async (sender, kind) => {
      if (!streamCleanupSenders.has(sender)) {
        streamCleanupSenders.add(sender);
        sender.once('destroyed', () => {
          streamCleanupSenders.delete(sender);
          void abortRecordingStreamsForSender(sender.id);
        });
      }
      const sessionId = await beginRecordingStream(sender.id, kind);
      if (sender.isDestroyed()) {
        await abortRecordingStream(sender.id, sessionId);
        throw new Error('Recording window closed before capture could start.');
      }
      return sessionId;
    },
  );
  handleChannelWithSender<[string, ArrayBuffer], void>(
    CH.recording.STREAM_APPEND,
    (sender, sessionId, buffer) => appendRecordingStream(sender.id, sessionId, buffer),
  );
  handleChannelWithSender<[string], string>(CH.recording.STREAM_FINISH, (sender, sessionId) =>
    finishRecordingStream(sender.id, sessionId),
  );
  handleChannelWithSender<[string], void>(CH.recording.STREAM_ABORT, (sender, sessionId) =>
    abortRecordingStream(sender.id, sessionId),
  );

  handleChannel<[string, string], string>(CH.recording.MERGE_AUDIO, (videoPath, audioPath) =>
    mergeAudio(videoPath, audioPath),
  );

  listenChannel(CH.recording.ACTIVATE_APPEND_MODE, () => activateAppendMode());
  handleChannel(CH.recording.GET_APPEND_MODE, () => getAppendMode());
  handleChannel(CH.recording.CLEAR_APPEND_MODE, () => clearAppendMode());
  handleChannel<[string, string, ConcatRecordingsOptions | undefined], string>(
    CH.recording.CONCAT,
    (firstPath, secondPath, options) => concatRecordings(firstPath, secondPath, options),
  );
  handleChannel<[string], string>(CH.recording.REENCODE, (filePath) => reencodeRecording(filePath));

  handleChannel(CH.recording.GET_BACKEND, () => getCaptureBackend());
  handleChannel(CH.recording.GET_SYSTEM_AUDIO_SUPPORT, () => getSystemAudioSupportForCapture());
}
