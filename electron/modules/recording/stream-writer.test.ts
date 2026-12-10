// @vitest-environment node

import { randomUUID } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { RecordingStreamManager } from './stream-writer';

describe('RecordingStreamManager', () => {
  let tempDir: string;
  let manager: RecordingStreamManager;

  const toArrayBuffer = (buffer: Buffer): ArrayBuffer => Uint8Array.from(buffer).buffer;

  beforeAll(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'sf-stream-writer-'));
    manager = new RecordingStreamManager((prefix, extension) =>
      path.join(tempDir, `${prefix}-${randomUUID()}.${extension}`),
    );
  });

  afterAll(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  it('writes chunks in order and applies file-stream backpressure', async () => {
    const sessionId = await manager.begin(11, 'camera');
    const first = Buffer.alloc(512 * 1024, 0x41);
    const second = Buffer.from('final-chunk');

    await Promise.all([
      manager.append(11, sessionId, toArrayBuffer(first)),
      manager.append(11, sessionId, toArrayBuffer(second)),
    ]);
    const filePath = await manager.finish(11, sessionId);

    const saved = await readFile(filePath);
    expect(saved.subarray(0, first.length)).toEqual(first);
    expect(saved.subarray(first.length)).toEqual(second);
    await rm(filePath, { force: true });
  }, 20_000);

  it('rejects writes from a different renderer without consuming the session', async () => {
    const sessionId = await manager.begin(21, 'microphone');
    const chunk = Buffer.from('authorized-data');

    await expect(manager.append(22, sessionId, toArrayBuffer(chunk))).rejects.toThrow(
      'Recording stream session was not found.',
    );

    await manager.append(21, sessionId, toArrayBuffer(chunk));
    const filePath = await manager.finish(21, sessionId);
    expect(await readFile(filePath)).toEqual(chunk);
    await rm(filePath, { force: true });
  });

  it('removes an incomplete file when a stream is aborted', async () => {
    const before = await readdir(tempDir);
    const sessionId = await manager.begin(31, 'camera');

    await manager.append(31, sessionId, toArrayBuffer(Buffer.from('partial')));
    await manager.abort(31, sessionId);

    expect(await readdir(tempDir)).toEqual(before);
  });

  it('settles queued writes when a session is aborted before the write starts', async () => {
    const before = await readdir(tempDir);
    const sessionId = await manager.begin(35, 'camera');
    const pendingAppend = manager.append(
      35,
      sessionId,
      toArrayBuffer(Buffer.alloc(1024 * 1024, 0x42)),
    );
    const rejectedAppend = expect(pendingAppend).rejects.toThrow(
      'Recording stream is no longer writable.',
    );

    await manager.abort(35, sessionId);
    await rejectedAppend;
    expect(await readdir(tempDir)).toEqual(before);
  });

  it('cleans every open stream owned by a destroyed renderer', async () => {
    const ownedSession = await manager.begin(41, 'camera');
    const otherSession = await manager.begin(42, 'camera');
    await manager.append(42, otherSession, toArrayBuffer(Buffer.from('keep')));

    await manager.abortForSender(41);

    await expect(manager.finish(41, ownedSession)).rejects.toThrow(
      'Recording stream session was not found.',
    );
    const otherPath = await manager.finish(42, otherSession);
    expect(await readFile(otherPath)).toEqual(Buffer.from('keep'));
    await rm(otherPath, { force: true });
  });

  it('rejects an empty Wayland screen stream and deletes its temporary file', async () => {
    const before = await readdir(tempDir);
    const sessionId = await manager.begin(51, 'screen');

    await expect(manager.finish(51, sessionId)).rejects.toThrow(
      'Screen capture did not produce any video data.',
    );
    expect(await readdir(tempDir)).toEqual(before);
  });
});
