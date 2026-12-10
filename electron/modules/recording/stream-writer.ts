import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import fsSync from 'node:fs';

export type RecordingStreamKind = 'microphone' | 'camera' | 'screen';

type TempPathFactory = (prefix: string, extension: string) => string;

interface RecordingStreamSession {
  senderId: number;
  kind: RecordingStreamKind;
  filePath: string;
  stream: ReturnType<typeof fsSync.createWriteStream>;
  writeQueue: Promise<void>;
  bytesWritten: number;
  error: Error | null;
}

const MAX_RECORDING_STREAM_CHUNK_BYTES = 32 * 1024 * 1024;

function waitForStreamClose(stream: ReturnType<typeof fsSync.createWriteStream>): Promise<void> {
  if (stream.closed) {
    return Promise.resolve();
  }
  return new Promise((resolve) => stream.once('close', resolve));
}

function waitForDrain(stream: ReturnType<typeof fsSync.createWriteStream>): Promise<void> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      stream.removeListener('drain', onDrain);
      stream.removeListener('close', onClose);
      stream.removeListener('error', onError);
    };
    const onDrain = () => {
      cleanup();
      resolve();
    };
    const onClose = () => {
      cleanup();
      reject(new Error('Recording stream closed before buffered data was flushed.'));
    };
    const onError = (error: Error) => {
      cleanup();
      reject(error);
    };

    if (stream.destroyed || stream.closed) {
      onClose();
      return;
    }

    stream.once('drain', onDrain);
    stream.once('close', onClose);
    stream.once('error', onError);
  });
}

async function destroyStream(stream: ReturnType<typeof fsSync.createWriteStream>): Promise<void> {
  if (stream.closed) {
    return;
  }
  const closed = waitForStreamClose(stream);
  stream.destroy();
  await closed;
}

/** Owns temporary MediaRecorder files and binds each session to its IPC sender. */
export class RecordingStreamManager {
  private readonly sessions = new Map<string, RecordingStreamSession>();

  constructor(private readonly createTempPath: TempPathFactory) {}

  async begin(senderId: number, kind: RecordingStreamKind): Promise<string> {
    if (kind !== 'microphone' && kind !== 'camera' && kind !== 'screen') {
      throw new Error('Unsupported recording stream type.');
    }

    const prefix =
      kind === 'microphone'
        ? 'screenforge-audio'
        : kind === 'camera'
          ? 'screenforge-camera'
          : 'screenforge-wayland';
    const filePath = this.createTempPath(prefix, 'webm');
    const stream = fsSync.createWriteStream(filePath, {
      flags: 'wx',
      highWaterMark: 256 * 1024,
    });

    try {
      await once(stream, 'open');
    } catch (error) {
      await destroyStream(stream);
      await fs.unlink(filePath).catch(() => undefined);
      throw error;
    }

    const sessionId = randomUUID();
    const session: RecordingStreamSession = {
      senderId,
      kind,
      filePath,
      stream,
      writeQueue: Promise.resolve(),
      bytesWritten: 0,
      error: null,
    };
    stream.on('error', (error: Error) => {
      session.error ??= error;
    });
    this.sessions.set(sessionId, session);
    return sessionId;
  }

  private getSession(senderId: number, sessionId: string): RecordingStreamSession {
    const session = this.sessions.get(sessionId);
    if (!session || session.senderId !== senderId) {
      throw new Error('Recording stream session was not found.');
    }
    return session;
  }

  async append(senderId: number, sessionId: string, buffer: ArrayBuffer): Promise<void> {
    if (!(buffer instanceof ArrayBuffer) || buffer.byteLength === 0) {
      return;
    }
    if (buffer.byteLength > MAX_RECORDING_STREAM_CHUNK_BYTES) {
      throw new Error('Recording chunk exceeded the 32 MB safety limit.');
    }

    const session = this.getSession(senderId, sessionId);
    const operation = session.writeQueue.then(async () => {
      if (session.error) {
        throw session.error;
      }
      if (session.stream.destroyed || session.stream.closed || session.stream.writableEnded) {
        throw new Error('Recording stream is no longer writable.');
      }

      const canContinue = session.stream.write(Buffer.from(buffer));
      if (!canContinue) {
        await waitForDrain(session.stream);
      }
      session.bytesWritten += buffer.byteLength;
    });
    session.writeQueue = operation.catch((error: unknown) => {
      session.error ??= error instanceof Error ? error : new Error(String(error));
    });
    await operation;
  }

  async finish(senderId: number, sessionId: string): Promise<string> {
    const session = this.getSession(senderId, sessionId);
    try {
      await session.writeQueue;
      if (session.error) {
        throw session.error;
      }
      if (session.kind === 'screen' && session.bytesWritten === 0) {
        throw new Error('Screen capture did not produce any video data.');
      }
      session.stream.end();
      await once(session.stream, 'finish');
      await waitForStreamClose(session.stream);
      return session.filePath;
    } catch (error) {
      await destroyStream(session.stream);
      await fs.unlink(session.filePath).catch(() => undefined);
      throw error;
    } finally {
      this.sessions.delete(sessionId);
    }
  }

  async abort(senderId: number, sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (!session || session.senderId !== senderId) {
      return;
    }
    this.sessions.delete(sessionId);
    await destroyStream(session.stream);
    await session.writeQueue.catch(() => undefined);
    await fs.unlink(session.filePath).catch(() => undefined);
  }

  async abortForSender(senderId: number): Promise<void> {
    const sessionIds = [...this.sessions.entries()]
      .filter(([, session]) => session.senderId === senderId)
      .map(([sessionId]) => sessionId);
    await Promise.all(sessionIds.map((sessionId) => this.abort(senderId, sessionId)));
  }
}
