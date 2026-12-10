import type { CaptureShortcutAction } from '../lib/captureShortcuts';

export interface PreloadProgress {
  task: string;
  completed: number;
  total: number;
}

export type StartupPermission = 'screen' | 'microphone' | 'camera' | 'accessibility';

/** The permissions first-run onboarding asks for (macOS). */
export type OnboardingPermission = 'screen' | 'accessibility';

/** What the first-run window needs from the main process. */
export type OnboardingState = {
  platform: string;
  /** Set when the window reopens after the quit and reopen Screen Recording needs. */
  resumeStep: 'permissions' | null;
};

/** An error as it crosses IPC from a renderer: Error instances don't survive structured clone intact. */
export type SerializedError = {
  name?: string;
  message: string;
  stack?: string;
  /** The renderer's PostHog chunk ids, which map its stack frames to uploaded source maps. */
  chunkIds?: Record<string, string>;
};

/** In-app feedback, sent to PostHog as a `feedback_submitted` event. */
export type FeedbackSubmission = {
  message: string;
  name?: string;
  email?: string;
  source: string;
  reportType: string;
  rating?: number;
  context?: Record<string, unknown>;
  logs?: string;
};
export type RequestableMediaPermission = 'microphone' | 'camera';
export type StartupPermissionStatus =
  | 'granted'
  | 'not-determined'
  | 'denied'
  | 'restricted'
  | 'unknown';

export type StartupPermissionMap = Record<StartupPermission, StartupPermissionStatus>;

// 'available' means a newer version exists that the user installs themselves
// (Linux, where the app can't update itself).
export type UpdaterStatus =
  | 'disabled'
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'downloaded'
  | 'ready'
  | 'error';

export type UpdaterDisabledReason =
  | 'not_packaged'
  | 'unsupported'
  | 'not_implemented'
  | 'missing_feed';

export interface UpdaterState {
  currentVersion: string;
  status: UpdaterStatus;
  availableVersion?: string;
  releaseNotes?: string;
  reason?: UpdaterDisabledReason;
  errorMessage?: string;
}

/**
 * Which pipeline captures the screen on this machine.
 * - native: ScreenCaptureKit (macOS 13+) or WGC (Windows) helper binary
 * - ffmpeg-x11: FFmpeg grab (Linux X11, macOS < 13 AVFoundation, Windows gdigrab)
 * - wayland-portal: renderer-side getDisplayMedia via PipeWire/xdg-desktop-portal
 * - unsupported: no capture backend available (e.g. Linux with unknown session)
 */
export type CaptureBackend = 'native' | 'ffmpeg-x11' | 'wayland-portal' | 'unsupported';

/** Why system (desktop) audio can't be recorded alongside the screen here. */
export type SystemAudioUnsupportedReason =
  | 'macos-too-old'
  | 'linux-not-supported'
  | 'platform-not-supported';

export type SystemAudioSupport =
  | { supported: true }
  | { supported: false; reason: SystemAudioUnsupportedReason };

/** Why a recording had to stop on its own (sent to the toolbar). */
export type RecordingSourceLostReason = 'display-removed';

export interface DesktopSource {
  id: string;
  name: string;
  thumbnail: string | null;
  appIcon: string | null;
  appName?: string;
  windowTitle?: string;
  /** Screen sources: the id of the display it shows (Electron's `Display.id`), as a string. */
  displayId?: string;
}

/** An attached display, as the OS describes it. */
export interface DisplayInfo {
  /** Electron's `Display.id`. */
  id: number;
  /** The display's name from the OS (e.g. "DELL U2720Q"), when it gives one. */
  label: string | null;
  /** Its size in DIPs. */
  width: number;
  height: number;
  /** Whether it is the main display. */
  isPrimary: boolean;
}

/** What the display is picked for: its overlays name the action. */
export type DisplayPickerPurpose = 'record' | 'screenshot' | 'area';

/** What the display picker overlay on one monitor shows about it. */
export interface DisplayPickerTarget {
  display: DisplayInfo;
  /** Its number in the picker (1-based, OS order), also the key that picks it. */
  number: number;
  /** How many displays the picker covers. */
  count: number;
  purpose: DisplayPickerPurpose;
}

export type ScreenshotCaptureKind = 'display' | 'window' | 'area';

/** A rectangle picked in the area selector, in DIPs of the display it was drawn on. */
/** Wayland: a still of the picked screen to draw an area on, as PNG bytes and its pixel size. */
export interface AreaSelectorStillRequest {
  png: Uint8Array;
  width: number;
  height: number;
}

export interface SelectedArea {
  x: number;
  y: number;
  width: number;
  height: number;
  /** The display the selector covered, as it was then (DIP size). */
  display?: { id: number; width: number; height: number };
  /**
   * Wayland: the area was drawn on a still of the screen picked in the share dialog, in the
   * still's own pixels; this is the still's size, so the area can be found in the recorded video.
   */
  frame?: { width: number; height: number };
}

export interface ScreenshotCaptureRequest {
  kind: ScreenshotCaptureKind;
  /** Desktop source id ("screen:…" / "window:…"). Ignored for areas (their display decides). */
  sourceId: string;
  /** Area selection (from the area selector). */
  area?: SelectedArea | null;
}

/** A still as the main process sends it: PNG bytes, never base64. */
/** A screenshot taken, or a share dialog closed without a pick (Wayland). */
export type ScreenshotCaptureOutcome = 'taken' | 'cancelled';

export interface ScreenshotCaptureData {
  kind: ScreenshotCaptureKind;
  png: Uint8Array;
  width: number;
  height: number;
  /** A captured window's title, for its window bar. */
  windowTitle?: string;
  /** Image pixels per screen point (2 on a Retina display). */
  scaleFactor?: number;
}

/** A still image handed to the Screenshot editor. */
export interface ScreenshotCapture {
  /** Where it came from: a live capture, or the editor's current preview frame. */
  kind: ScreenshotCaptureKind | 'frame';
  /** PNG URL: a blob: URL (revoked when the editor lets go of it) or a data: URL. */
  imageUrl: string;
  width: number;
  height: number;
  /** The captured window's app and title at the moment of capture, for its window bar. */
  appName?: string;
  windowTitle?: string;
  /** Image pixels per screen point (2 on a Retina display); 1 when unknown. */
  scaleFactor?: number;
}

export interface WindowFocusTarget {
  appName?: string;
  windowTitle?: string;
  /** Desktop source id ("window:<id>:…") — used on Linux X11 to activate by X window id. */
  sourceId?: string;
}

export type CursorType = 'default' | 'pointer' | 'text' | 'crosshair' | 'grab' | 'resize';

export type KeyCategory =
  | 'character'
  | 'whitespace'
  | 'enter'
  | 'delete'
  | 'navigation'
  | 'modifier'
  | 'shortcut'
  | 'system'
  | 'unknown';

export interface KeyboardModifiers {
  meta: boolean;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
}

export interface CursorEvent {
  type: 'move' | 'mouseup' | 'mousedown' | 'scroll' | 'keydown' | 'keyup';
  x?: number;
  y?: number;
  deltaX?: number; // for scroll
  deltaY?: number; // for scroll
  button?: string | number;
  timestamp: number;
  cursorType?: CursorType; // populated by native cursor detection (future)
  keyCategory?: KeyCategory; // populated for keyboard events; plain typing never stores text
  keyLabel?: string; // optional safe display label for modifiers/shortcuts only
  modifiers?: KeyboardModifiers;
  repeat?: boolean;
}

export interface RecordingArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface RecordingBoundsSample extends RecordingArea {
  timestamp: number;
  scaleFactor?: number;
}

/**
 * The area selected for an area recording, in the recorded video's pixels.
 * The video holds the whole display; the editor opens it cropped to this.
 */
export interface AreaCrop {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Size of the video these pixels are in. */
  sourceWidth: number;
  sourceHeight: number;
}

/**
 * How `concatRecordings` fits an appended clip, in pixels: `secondCrop` is the
 * appended area recording's area, `target` the project's crop in the first clip.
 */
export interface ConcatRecordingsOptions {
  secondCrop?: RecordingArea;
  target?: RecordingArea;
}

/**
 * What was recorded, as picked at the start: the window bar uses it to tell
 * a browser window (whose real toolbar should be cropped off) from a whole
 * screen, and to show the page's title.
 */
export interface RecordingCaptureSource {
  kind: 'display' | 'window' | 'area';
  /**
   * Wayland's screen-share picker: getDisplayMedia's displaySurface, which
   * says whether the person shared a tab, a window or a whole screen.
   */
  displaySurface?: 'browser' | 'window' | 'monitor';
  /** The recorded window's app ("Google Chrome") and title, when known. */
  appName?: string;
  windowTitle?: string;
}

export interface RecordingResult {
  filePath: string;
  mouseData: CursorEvent[];
  duration: number;
  startTime: number; // Date.now() when recording began — anchor for event timestamps
  recordingArea: RecordingArea; // logical-pixel bounds of the captured area at recording start
  captureBoundsTimeline?: RecordingBoundsSample[];
  areaCrop?: AreaCrop;
  hasEmbeddedAudio?: boolean;
  audioPath?: string;
  cameraPath?: string;
  isImported?: boolean; // true for user-imported videos (no native cursor data)
  /** Absent on recordings made before it was kept, and on imports. */
  captureSource?: RecordingCaptureSource;
}

export interface ProjectCursorSettings {
  enabled: boolean;
  style: import('../lib/effects/cursor/cursors').CursorStyle;
  clickEffect: import('../lib/effects/cursor/effects').CursorClickEffect;
  /** Cursor effect (highlight, spotlight, …). Missing in projects saved before it existed. */
  effect: import('../lib/effects/cursor/effects').CursorEffect;
  /** Deeper shrink on click. */
  clickShrink: boolean;
  /** Collaborator cursor colour. */
  color: string;
  /** Collaborator cursor name tag. */
  label: string;
  size: number;
  halflife: number;
  motionBlur: boolean;
  maxTilt: number;
  hideWhenIdle: boolean;
  idleHideSeconds: number;
  clickSound: 'none' | 'mouse' | 'mouse-2' | 'trackpad' | 'soft';
  clickSoundVolume: number;
  continuousTracking: boolean;
}

export type CameraShape = 'square' | 'horizontal' | 'vertical';

export type CameraLayoutPreset = 'pip' | 'full' | 'left' | 'right';

export interface ProjectCameraShadowSettings {
  blur: number;
  opacity: number;
}

export interface ProjectCameraSettings {
  enabled: boolean;
  x: number;
  y: number;
  size: number;
  shape: CameraShape;
  roundness: number;
  mirror: boolean;
  zoomResponse: number;
  shadow: ProjectCameraShadowSettings;
  backgroundBlur: number;
  /** Corner radius for left/right panel layouts, in px at 1080p. */
  fixedRadius: number;
  /** Scale multiplier applied to corner radius during zoom (1.0 = no change). */
  zoomRadiusScale: number;
  /** Inset gap for left/right panel layouts, in px at 1080p. */
  fixedPadding: number;
}

export type KeyboardCaptionSize = 'small' | 'medium' | 'large';
export type KeyboardCaptionBackground = 'dark' | 'light';

export interface ProjectKeyboardSettings {
  enabled: boolean;
  position: 'bottom-center';
  opacity: number;
  size: KeyboardCaptionSize;
  background: KeyboardCaptionBackground;
}

export interface SavedProject {
  id: string;
  name: string;
  result: RecordingResult;
  zoomClips: import('./timeline').ZoomClip[];
  cameraClips?: import('./timeline').CameraClip[];
  mediaSegments?: import('./timeline').MediaSegment[];
  cameraMediaSegments?: import('./timeline').MediaSegment[];
  frame: import('../lib/effects/frame').FrameSettings;
  cursor: ProjectCursorSettings;
  camera: ProjectCameraSettings;
  keyboard: ProjectKeyboardSettings;
  captions?: CaptionSettings;
  textClips?: TextClip[];
  musicClips?: import('../lib/timeline').MusicClip[];
  maskClips?: import('./timeline').MaskClip[];
  motionClips?: import('../lib/animation/motionClips').MotionClip[];
  /** Set once clip transitions have been converted to Motion (see migrateTransitions). */
  motionVersion?: number;
  background?: import('../lib/effects/frame').BackgroundSettings;
  savedAt: string;
  thumbnail: string; // base64 data URL, empty string if none
}

type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};

export interface StoredProjectLike extends Omit<
  SavedProject,
  'frame' | 'cursor' | 'camera' | 'keyboard'
> {
  frame?: import('../lib/effects/frame').FrameSettings;
  cursor?: Partial<ProjectCursorSettings>;
  camera?: DeepPartial<ProjectCameraSettings>;
  keyboard?: Partial<ProjectKeyboardSettings>;
}

export type ExportFormat = 'mp4' | 'mov' | 'webm' | 'gif';
export type ExportResolution = '720p' | '1080p' | '4k';
export type ExportFps = 20 | 24 | 25 | 30 | 60;
export type ExportQuality = 'fast' | 'balanced' | 'high';

// ── Hidden-window capture params ───────────────────────────────────────────
// Passed from main window → main process → hidden BrowserWindow so that
// captureTimeline() runs in its own renderer process, off the UI thread.

/** Serialisable snapshot of Zustand store fields read during export compositing. */
export interface CaptureStoreSnapshot {
  frame: unknown; // FrameSettings — typed as unknown to avoid importing renderer-only modules from electron
  zoomClips: unknown[];
  textClips: unknown[];
  camera: ProjectCameraSettings;
  keyboard: ProjectKeyboardSettings;
  cursorEnabled: boolean;
  cursorStyle: string; // CursorStyle — string union, kept as string to avoid renderer-only imports
  cursorSize: number;
  cursorClickEffect: string; // CursorClickEffect
  cursorHalflife: number;
  cursorMotionBlur: boolean;
  cursorMaxTilt: number;
  cursorHideWhenIdle: boolean;
  cursorIdleHideSeconds: number;
  cursorEffect: string; // CursorEffect
  cursorClickShrink: boolean;
  cursorColor: string;
  cursorLabel: string;
  captions?: CaptionSettings;
  cameraClips: unknown[];
  maskClips: unknown[];
  motionClips?: unknown[]; // MotionClip[]
}

/** Parameters sent to the hidden export-worker BrowserWindow. */
export interface CaptureWindowParams {
  workspaceId: string;
  jobId: string;
  recording: RecordingResult;
  mediaSegments: unknown[]; // MediaSegment[] — opaque to electron layer
  frame: unknown; // FrameSettings
  storeSnapshot: CaptureStoreSnapshot;
  duration: number;
  fps: number;
  sourceFps: number;
  targetWidth: number;
  targetHeight: number;
  format: ExportFormat;
  quality: ExportQuality;
  resolution: ExportResolution;
  includeAudio: boolean;
  cursor: { clickSound: string; clickSoundVolume: number };
  /** Data URL of the user-picked custom wallpaper, if active. Session-only. */
  customWallpaperDataUrl?: string | null;
  musicClips?: import('../lib/timeline').MusicClip[];
  /**
   * Chunked export: render only the chunks missing from the cache ('export'),
   * or fill the cache in the background without audio or output ('prerender').
   */
  chunking?: 'export' | 'prerender' | null;
  /** Pre-render: the editor state version these params were built from. */
  stateVersion?: number;
  /** Pre-render: share of wall time spent rendering (see captureTimeline). */
  dutyCycle?: number;
  /**
   * How edges are smoothed: 'msaa' multisamples the whole canvas; 'shader'
   * renders without it and smooths the frame's corners in a shader and small
   * shapes with MSAA of their own. Set by the main process from a feature flag.
   */
  edgeSmoothing?: EdgeSmoothing;
}

export type EdgeSmoothing = 'msaa' | 'shader';

/** Result returned from the hidden export-worker BrowserWindow. */
export interface CaptureWindowResult {
  frameCount: number;
  audioWavBuffer?: ArrayBuffer;
  perfStats?: ExportCapturePerfStats;
  /** Chunked capture: every chunk's key in timeline order, for joining. */
  chunkKeys?: string[];
  /** Chunked capture: how many chunks there are and how many were rendered. */
  chunkStats?: ExportChunkStats;
}

export interface ExportChunkStats {
  total: number;
  rendered: number;
}

/** A chunk of the timeline, as the main process caches it. */
export interface ExportChunkSpec {
  key: string;
  startFrame: number;
  endFrame: number;
}

export interface ExportRunSpec {
  startFrame: number;
  endFrame: number;
  chunks: ExportChunkSpec[];
}

/** Background pre-render progress, forwarded to the editor window. */
export interface ExportPrerenderStatus {
  phase: 'planned' | 'rendering' | 'done' | 'stopped' | 'failed';
  total: number;
  cached: number;
  /** The editor's state version the plan was made for. */
  stateVersion: number;
}

export interface ExportCapturePerfStats {
  totalCaptureMs: number;
  decodeWaitMs: number;
  renderMs: number;
  gpuSyncMs: number;
  /** Waiting for the GPU to finish frames and copying them back to the CPU. */
  readbackMs: number;
  encodeMs: number;
  encoderFlushMs: number;
  writerBackpressureMs: number;
  audioRenderMs: number;
  /** Time a background prerender spent resting between batches (duty cycle). */
  restMs: number;
  batchCount: number;
  yieldedFrameCount: number;
  videoFrameCount: number;
  blackFrameCount: number;
  cameraFrameCount: number;
}

// Serialised form of WebCodecs VideoDecoderConfig — safe to transfer over IPC.
export interface SerializedDecoderConfig {
  codec: string;
  codedWidth: number;
  codedHeight: number;
  displayAspectWidth?: number;
  displayAspectHeight?: number;
  description?: ArrayBuffer; // AVCC extra data for H.264 / VP9 codec private data
}

// A single encoded video chunk from VideoEncoder, serialised for IPC transfer.
export interface SerializedChunk {
  data: ArrayBuffer;
  type: 'key' | 'delta';
  timestamp: number; // microseconds
  duration: number; // microseconds
}

export interface ExportSettings {
  quality: ExportQuality;
  format: ExportFormat;
  resolution: ExportResolution;
  fps: ExportFps;
  includeAudio: boolean;
  audioBitrateKbps: 96 | 128 | 192 | 256 | 320;
  burnCaptions?: boolean;
  // crf and encoderPreset removed — video encoding is now handled by VideoEncoder
}

export interface ExportRequest {
  jobId: string;
  workspaceId: string;
  // frameCount removed — FFmpeg no longer consumes a frame sequence
  effectiveFps: number;
  outputPath: string;
  settings: ExportSettings;
  /** Chunked export: join these cached chunks instead of the muxer's file. */
  chunkKeys?: string[];
}

// 'capturing' = rVFC + VideoEncoder phase (renderer-side)
// 'encoding'  = FFmpeg audio-mux phase (main-process-side, now very short)
// 'rendering' = legacy label kept for getExportStats backward compat
export type ExportPhase = 'capturing' | 'encoding' | 'rendering';

export interface ExportProgress {
  jobId: string;
  phase: ExportPhase;
  time: number;
  duration?: number;
  percent?: number;
}

export interface ExportResult {
  jobId: string;
  outputPath: string;
}

export interface ExportWorkspace {
  workspaceId: string;
}

export interface ExportSourceInfo {
  fps: number | null;
  width: number | null;
  height: number | null;
  duration: number | null;
}

export interface ExportRuntimeStats {
  jobId?: string;
  phase: ExportPhase;
  cpuPercent?: number;
  memoryBytes?: number;
  sampledAt: number;
}

export type ToolbarLayout = 'overlay' | 'window';
export type ToolbarViewportMode = 'compact' | 'expanded';

/** Interactive region of the toolbar window, in window (CSS pixel) coordinates. */
export interface ToolbarShapeRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type WhisperModel = 'tiny' | 'base' | 'small' | 'medium';

export interface CaptionWord {
  word: string;
  start: number;
  end: number;
}

export interface CaptionSegment {
  id: string;
  start: number;
  end: number;
  text: string;
  words: CaptionWord[];
  edited?: boolean;
}

export type CaptionPosition = 'bottom' | 'center' | 'top';

export interface CaptionAppearance {
  fontFamily: string;
  fontScale: number;
  bold: boolean;
  italic: boolean;
  textColor: string;
  highlightColor: string;
  textOpacity: number;
  backgroundEnabled: boolean;
  backgroundColor: string;
  backgroundOpacity: number;
  backgroundRadius: number;
  position: CaptionPosition;
}

export interface StylePreset {
  id: string;
  name: string;
  savedAt: string;
  background: import('../lib/effects/frame').BackgroundSettings;
  /** The window bar; absent on presets saved before it existed. */
  windowBar?: import('../lib/window-bar').WindowBarSettings;
  cursor: ProjectCursorSettings;
  camera: ProjectCameraSettings;
  keyboard: ProjectKeyboardSettings;
  captionsAppearance: CaptionAppearance;
}

export interface CaptionSettings {
  segments: CaptionSegment[];
  model: WhisperModel;
  language: string;
  captionsEnabled: boolean;
  // Appearance
  fontFamily: string;
  fontScale: number; // 0.5–2.0 multiplier on the auto-computed size
  bold: boolean;
  italic: boolean;
  textColor: string;
  highlightColor: string;
  textOpacity: number; // 0–100
  backgroundEnabled: boolean;
  backgroundColor: string;
  backgroundOpacity: number; // 0–100
  backgroundRadius: number; // px, 0–100 (clamped to half pill height at render)
  position: CaptionPosition;
}

export interface TextClip {
  id: string;
  start: number;
  end: number;
  content: string;

  // Position — normalized [0,1] relative to canvas dimensions
  x: number;
  y: number;
  width: number;
  height?: number; // normalized [0,1] relative to canvas height; undefined = auto-compute from content

  // Typography
  fontFamily: string;
  fontSize: number; // design px at 1080p reference; scaled by canvasHeight/1080 at render
  bold: boolean;
  italic: boolean;
  underline: boolean;
  align: 'left' | 'center' | 'right';
  verticalAlign: 'top' | 'middle' | 'bottom';

  // Text color
  color: string;
  colorOpacity: number; // 0–100

  // Background
  backgroundEnabled: boolean;
  backgroundColor: string;
  backgroundOpacity: number; // 0–100
  backgroundRadius: number; // design px at 1080p reference
  backgroundPadding: number; // design px at 1080p reference

  // Animation
  animationIn: 'none' | 'fade' | 'slide-up' | 'slide-down';
  animationInDuration: number;
  animationOut: 'none' | 'fade' | 'slide-up' | 'slide-down';
  animationOutDuration: number;
}

/** This release's feature flags (PostHog), as the renderer sees them. */
export interface FeatureFlags {
  /** Screenforge Director sign-in, share links and their UI. */
  directorSharing: boolean;
  /** Chunked export, background prerendering and its progress in the top bar. */
  chunkedExport: boolean;
  /**
   * Export renders without canvas MSAA: the frame's rounded corners are
   * smoothed in a shader and small shapes get MSAA of their own. Faster.
   */
  fastExportEdges: boolean;
  /** Updates come from the beta feed: releases before they reach everyone. */
  betaUpdates: boolean;
}

/** The optional Director sign-in, as the app shows it. Never carries the token. */
export type DirectorAccountState =
  | { status: 'signed-out'; error?: 'expired' | 'failed' | 'disconnected' }
  | { status: 'signing-in'; approveUrl: string }
  | {
      status: 'signed-in';
      user: { id: string; email: string };
      workspace: { id: string; name: string | null };
      /** False where there's no OS keychain: signed in until Screenforge quits. */
      remembered: boolean;
    };

/** Video types Director's share links accept. */
export type ShareContentType = 'video/mp4' | 'video/webm';

/** A project's share link as the library shows it. */
export interface ProjectShareLink {
  shareId: string;
  title: string;
  watchUrl: string | null;
  /** ISO time; null means the link never expires (paid plans). */
  expiresAt: string | null;
  status: 'live' | 'expired' | 'removed';
  sharedAt: string | null;
  /** The Director account that shared it (`workspace:user`); absent on older records. */
  account?: string;
}

/** An upload that stopped before it finished, kept so it can resume. */
export interface PendingShareUpload {
  shareId: string;
  filePath: string;
  sizeBytes: number;
  mtimeMs: number;
  projectId: string | null;
  title: string;
  durationS: number;
  contentType: ShareContentType;
  /** The Director account uploading it (`workspace:user`); absent on older records. */
  account?: string;
}

/** A share Director hasn't yet confirmed deleting; retried under its own account. */
export interface PendingShareDeletion {
  shareId: string;
  account: string | null;
}

export type ShareErrorCode =
  | 'unsupported-format'
  | 'file-missing'
  | 'too-large'
  | 'too-long'
  | 'limit-reached'
  | 'signed-out'
  | 'interrupted'
  | 'busy'
  | 'not-found'
  | 'failed';

export interface ShareRequest {
  filePath: string;
  projectId: string | null;
  title: string;
  durationS: number;
}

/** The one share upload that can run at a time. */
export type ShareJobState =
  | { status: 'idle' }
  | { status: 'preparing'; filePath: string; projectId: string | null }
  | {
      status: 'uploading';
      filePath: string;
      projectId: string | null;
      uploadedBytes: number;
      totalBytes: number;
    }
  | { status: 'finishing'; filePath: string; projectId: string | null }
  | {
      status: 'done';
      filePath: string;
      projectId: string | null;
      link: ProjectShareLink;
      copied: boolean;
    }
  | {
      status: 'failed';
      filePath: string;
      projectId: string | null;
      error: ShareErrorCode;
      /** True when sharing the same file again picks up where it stopped. */
      resumable: boolean;
    };

/** What the project library shows: each project's link, and uploads that stopped. */
export interface ShareLibrary {
  links: Record<string, ProjectShareLink>;
  pending: Record<string, { fileName: string; sizeBytes: number }>;
}

/** Result of a library action (remove a link, discard an upload, ...). */
export type ShareActionResult = { ok: true } | { ok: false; error: ShareErrorCode };

/** 'screenshot-still': Wayland, drawing on a still of the screen picked in the share dialog. */
export type AreaSelectorPurpose = 'record' | 'screenshot' | 'screenshot-still' | 'record-still';

/** Wayland: the still an area is drawn on, and its size in pixels. */
export interface AreaSelectorStill {
  dataUrl: string;
  width: number;
  height: number;
}

/** Global capture shortcuts that registered, as accelerators; one another app holds is missing. */
export type RegisteredCaptureShortcuts = Partial<Record<CaptureShortcutAction, string>>;

export interface ScreenforgeAPI {
  onPreloadProgress: (cb: (p: PreloadProgress) => void) => () => void;
  onUpdaterStateChanged: (cb: (state: UpdaterState) => void) => () => void;
  getUpdaterState: () => Promise<UpdaterState>;
  checkForUpdatesNow: () => Promise<UpdaterState>;
  getAppVersion: () => Promise<string>;
  prepareRecordingStartPermissions: () => Promise<void>;
  /** Screen access only (no Accessibility), for screenshots. */
  prepareScreenshotPermissions: () => Promise<void>;
  getStartupPermissionStatuses: () => Promise<StartupPermissionMap>;
  requestScreenAccess: () => Promise<StartupPermissionStatus>;
  requestMediaAccess: (permission: RequestableMediaPermission) => Promise<StartupPermissionStatus>;
  getLogFilePath: () => Promise<string>;
  readLogFile: () => Promise<string>;
  writeDiagnosticLog: (scope: string, payload?: unknown) => void;
  restartToApplyUpdate: () => Promise<void>;
  relaunchApp: () => void;
  openSystemSettings: (permission: StartupPermission) => void;
  getSources: () => Promise<DesktopSource[]>;
  /** The attached displays, in OS order. Cheap: it captures nothing. */
  getDisplays: () => Promise<DisplayInfo[]>;
  /** The screen source that shows a display, or null when the screens can't be listed. */
  getScreenSourceForDisplay: (displayId: number) => Promise<string | null>;
  /**
   * Several monitors: covers each with an overlay to click the one to record or screenshot. The
   * display picked, or null when cancelled.
   */
  pickDisplay: (purpose: DisplayPickerPurpose) => Promise<number | null>;
  /** Display picker overlay: the monitor this overlay covers. */
  getDisplayPickerTarget: () => Promise<DisplayPickerTarget | null>;
  /** Display picker overlay: picks this overlay's monitor, or the one with that number. */
  confirmDisplayPick: (number?: number) => Promise<void>;
  cancelDisplayPick: () => void;
  /** Wayland: what the next screen-share dialog asks for, a screen or a window. */
  setShareKind: (kind: 'screen' | 'window') => Promise<void>;
  pickScreen: () => Promise<'picked' | 'cancelled' | 'unavailable'>;
  screenStill: () => Promise<AreaSelectorStillRequest>;
  endShare: () => Promise<void>;
  onShareEnded: (cb: () => void) => () => void;
  startRecording: (
    sourceId: string,
    cropArea?: SelectedArea | null,
    options?: { rendererCapture?: boolean },
  ) => Promise<void>;
  getCaptureBackend: () => Promise<CaptureBackend>;
  stopRecording: (rendererCapture?: {
    webmPath: string;
    width?: number;
    height?: number;
  }) => Promise<{
    mouseData: CursorEvent[];
    startTime: number;
    stopTime: number;
    durationMs: number;
    recordingArea: RecordingArea;
    captureBoundsTimeline?: RecordingBoundsSample[];
    hasEmbeddedAudio: boolean;
    filePath: string;
    areaCrop?: AreaCrop;
  }>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  saveRecording: (buffer: ArrayBuffer) => Promise<string>;
  saveAudioCapture: (buffer: ArrayBuffer) => Promise<string>;
  saveCameraCapture: (buffer: ArrayBuffer) => Promise<string>;
  beginRecordingStream: (kind: 'microphone' | 'camera' | 'screen') => Promise<string>;
  appendRecordingStream: (sessionId: string, buffer: ArrayBuffer) => Promise<void>;
  finishRecordingStream: (sessionId: string) => Promise<string>;
  abortRecordingStream: (sessionId: string) => Promise<void>;
  mergeAudio: (videoPath: string, audioPath: string) => Promise<string>;
  recordingFinished: (data: RecordingResult) => void;
  recordingFailed: (message: string) => void;
  recordingProcessing: () => void;
  hideToolbar: () => void;
  onRecordingLoad: (cb: (data: RecordingResult) => void) => () => void;
  onRecordingProcessing: (cb: () => void) => () => void;
  onRecordingFailed: (cb: (message: string) => void) => () => void;
  onStopRequested: (cb: () => void) => () => void;
  onRecordingSourceLost: (cb: (info: { reason: RecordingSourceLostReason }) => void) => () => void;
  getSystemAudioSupport: () => Promise<SystemAudioSupport>;
  activateAppendMode: () => void;
  getAppendMode: () => Promise<boolean>;
  clearAppendMode: () => Promise<void>;
  concatRecordings: (
    firstPath: string,
    secondPath: string,
    options?: ConcatRecordingsOptions,
  ) => Promise<string>;
  reencodeRecording: (filePath: string) => Promise<string>;
  saveProject: (project: SavedProject) => Promise<SavedProject>;
  getProjects: () => Promise<SavedProject[]>;
  importVideo: () => Promise<RecordingResult | null>;
  importVideoForInsert: () => Promise<RecordingResult | null>;
  onImportTriggeredFromTray: (cb: (result: RecordingResult) => void) => () => void;
  deleteProject: (id: string) => Promise<void>;
  /** This release's feature flags; off until PostHog says on. */
  getFeatureFlags: () => Promise<FeatureFlags>;
  onFeatureFlagsChanged: (cb: (flags: FeatureFlags) => void) => () => void;
  /** First-run window only: the platform, and the step to reopen at after a relaunch. */
  getOnboardingState: () => Promise<OnboardingState>;
  /** Saved right before the quit and reopen that Screen Recording needs. */
  setOnboardingResumeStep: (step: 'permissions') => Promise<void>;
  /** Shows macOS's own prompt; asking again for Accessibility opens System Settings. */
  requestOnboardingPermission: (
    permission: OnboardingPermission,
  ) => Promise<StartupPermissionStatus>;
  resizeOnboardingWindow: (height: number) => void;
  /** Closes the first-run window and opens the recording toolbar or the editor. */
  finishOnboarding: (outcome: 'record' | 'editor') => void;
  getDirectorAccount: () => Promise<DirectorAccountState>;
  /** Opens Director's approval page; resolves once signed in, cancelled or expired. */
  signInToDirector: () => Promise<void>;
  cancelDirectorSignIn: () => Promise<void>;
  signOutOfDirector: () => Promise<void>;
  onDirectorAccountChanged: (cb: (state: DirectorAccountState) => void) => () => void;
  /** Uploads an exported mp4/webm to Director and copies its link (needs the sign-in). */
  shareVideo: (request: ShareRequest) => Promise<ShareJobState>;
  cancelShare: () => Promise<void>;
  getShareState: () => Promise<ShareJobState>;
  onShareStateChanged: (cb: (state: ShareJobState) => void) => () => void;
  /** True when sharing this file again resumes an interrupted upload. */
  canResumeShare: (filePath: string) => Promise<boolean>;
  getShareLibrary: () => Promise<ShareLibrary>;
  /** Brings link status and expiry up to date from Director. */
  refreshShareLibrary: () => Promise<ShareLibrary>;
  onShareLibraryChanged: (cb: (library: ShareLibrary) => void) => () => void;
  removeShareLink: (projectId: string) => Promise<ShareActionResult>;
  copyShareLink: (projectId: string) => Promise<boolean>;
  resumeProjectShare: (projectId: string) => Promise<ShareJobState>;
  discardProjectShare: (projectId: string) => Promise<ShareActionResult>;
  /** Main window startup only: whether to open "What's new". Marks the running version as seen. */
  consumeWhatsNewOnLaunch: () => Promise<{
    show: boolean;
    sinceVersion: string | null;
    currentVersion: string;
  }>;
  getSettings: () => Promise<{
    profile: { name: string; email: string };
    language: string;
    telemetryEnabled: boolean;
    /** Absent until answered in onboarding. */
    productUpdates?: boolean;
    /** "Get early updates"; absent until set. */
    earlyUpdates?: boolean;
  }>;
  saveSettings: (patch: {
    profile?: { name: string; email: string };
    language?: string;
    telemetryEnabled?: boolean;
    /** "Email me product updates and tips" from onboarding. */
    productUpdates?: boolean;
    earlyUpdates?: boolean;
  }) => Promise<{
    profile: { name: string; email: string };
    language: string;
    telemetryEnabled: boolean;
  }>;
  startExport: (request: ExportRequest) => Promise<ExportResult>;
  cancelExport: (jobId: string) => Promise<void>;
  pickExportPath: (
    defaultName: string,
    format: ExportFormat,
    preferredDir?: string,
  ) => Promise<string | null>;
  suggestExportPath: (
    defaultName: string,
    format: ExportFormat,
    preferredDir?: string,
  ) => Promise<string>;
  revealExportInFolder: (filePath: string) => Promise<void>;
  onExportProgress: (cb: (progress: ExportProgress) => void) => () => void;
  createExportWorkspace: (jobId: string) => Promise<ExportWorkspace>;
  /** Initialise the muxer for this workspace. Call before sending chunks. */
  initMuxer: (
    workspaceId: string,
    format: ExportFormat,
    decoderConfig: SerializedDecoderConfig | null,
    width: number,
    height: number,
    fps: number,
  ) => Promise<void>;
  /** Stream a batch of encoded video chunks to the muxer. Transferable. */
  writeEncodedChunks: (workspaceId: string, chunks: SerializedChunk[]) => Promise<void>;
  writeExportAudio: (workspaceId: string, buffer: ArrayBuffer) => Promise<string>;
  cleanupExportWorkspace: (workspaceId: string) => Promise<void>;
  probeExportSource: (filePath: string) => Promise<ExportSourceInfo>;
  getExportStats: (jobId?: string) => Promise<ExportRuntimeStats>;
  checkFileExists: (filePath: string) => Promise<boolean>;
  // ── Hidden-window capture ─────────────────────────────────────────────────
  /** Offload captureTimeline() to a hidden BrowserWindow so the UI never blocks. */
  runCapture: (params: CaptureWindowParams) => Promise<CaptureWindowResult>;
  /** Main window: subscribe to rendering progress forwarded from the hidden window. */
  onCaptureProgress: (cb: (value: number) => void) => () => void;
  /** Hidden window: push a rendering progress value to the main process. */
  notifyCaptureProgress: (value: number) => void;
  /** Hidden window: signal successful capture completion. */
  notifyCaptureDone: (result: CaptureWindowResult) => void;
  /** Hidden window: signal capture failure. */
  notifyCaptureError: (message: string) => void;
  /** Hidden window: signal to main process that the renderer is ready to receive params. */
  notifyCaptureReady: () => void;
  /** Hidden window: subscribe to capture params sent by the main process after load. */
  onCaptureParams: (cb: (params: CaptureWindowParams) => void) => () => void;
  /** Hidden window: subscribe to abort signals from the main process. */
  onCaptureAbort: (cb: () => void) => () => void;
  /** Editor: the background pre-render's pace (duty cycle, 0–1]. */
  setExportPrerenderPace: (dutyCycle: number) => void;
  /** Hidden pre-render window: subscribe to pace changes from the editor. */
  onPrerenderPace: (cb: (dutyCycle: number) => void) => () => void;
  checkFFmpegStatus: () => Promise<{ available: boolean }>;
  installFFmpeg: () => void;
  onInstallProgress: (cb: (progress: { downloaded: number; total: number }) => void) => () => void;
  onInstallDone: (cb: (result: { success: boolean; error?: string }) => void) => () => void;
  transcribeAudio: (
    videoPath: string,
    model: WhisperModel,
    language: string,
  ) => Promise<CaptionSegment[]>;
  onTranscribeProgress: (
    cb: (progress: { stage: 'model-load' | 'transcribing'; progress: number }) => void,
  ) => () => void;
  cancelTranscription: () => void;
  getWhisperModelStatus: (model: WhisperModel) => Promise<{ cached: boolean }>;
  exportSrtFile: (content: string, defaultName: string) => Promise<string | null>;
  saveMusic: (
    srcPath: string,
    projectId: string,
  ) => Promise<{ filePath: string; duration: number }>;
  getPathForFile: (file: File) => string;
  openCameraPreview: (deviceId: string | null) => void;
  closeCameraPreview: () => void;
  getCameraPreviewDeviceId: () => Promise<string | null>;
  setToolbarMouseInteractivity: (interactive: boolean) => void;
  setToolbarShape: (rects: ToolbarShapeRect[]) => void;
  setToolbarViewport: (mode: ToolbarViewportMode) => void;
  /** How the toolbar's window is laid out (see electron/modules/app/toolbar-layout.ts). */
  getToolbarLayout: () => Promise<ToolbarLayout>;
  /** 'window' layout: size the toolbar window to its content (pill plus any open menu). */
  setToolbarSize: (size: { width: number; height: number }) => void;
  focusWindow: (target: WindowFocusTarget) => void;
  showMain: () => void;
  showToolbar: () => void;
  openExternalUrl: (url: string) => void;
  systemWarning: (message: string) => void;
  trackEvent: (event: string, properties?: Record<string, unknown>) => void;
  getAnonymousId: () => Promise<string | null>;
  identifyUser: (profile: { name?: string; email?: string }) => void;
  captureException: (error: SerializedError, properties?: Record<string, unknown>) => void;
  submitFeedback: (feedback: FeedbackSubmission) => void;
  /** Writes PNG bytes to Pictures/Screenforge; resolves with the file path. */
  saveScreenshot: (png: Uint8Array) => Promise<string>;
  /** 'cancelled': the share dialog was closed without a pick (Wayland). */
  captureScreenshot: (request: ScreenshotCaptureRequest) => Promise<ScreenshotCaptureOutcome>;
  copyScreenshotToClipboard: (png: Uint8Array) => Promise<void>;
  /** Selects an area and takes a screenshot, as the global shortcut does. */
  takeScreenshot: () => Promise<void>;
  onScreenshotCaptured: (cb: (capture: ScreenshotCaptureData) => void) => () => void;
  minimizeToDock: () => void;
  quitApp: () => void;
  toggleTeleprompter: () => void;
  closeTeleprompter: () => void;
  onTeleprompterReady: (cb: () => void) => () => void;
  onTeleprompterClosed: (cb: () => void) => () => void;
  openSceneOverlay: () => void;
  closeSceneOverlay: () => void;
  resizeSceneOverlay: (height: number) => Promise<void>;
  updateSceneFromOverlay: (payload: { id: string; patch: { status: string } }) => void;
  onSceneOverlayReady: (cb: () => void) => () => void;
  onSceneOverlayClosed: (cb: () => void) => () => void;
  onSceneUpdatedFromOverlay: (
    cb: (payload: { id: string; patch: { status: string } }) => void,
  ) => () => void;
  openTeleprompterBelowOverlay: () => void;
  onSceneNextRequested: (cb: () => void) => () => void;
  onScenePrevRequested: (cb: () => void) => () => void;
  savePreset: (preset: StylePreset) => Promise<StylePreset>;
  getPresets: () => Promise<StylePreset[]>;
  deletePreset: (id: string) => Promise<void>;
  confirmAreaSelection: (area: {
    x: number;
    y: number;
    width: number;
    height: number;
  }) => Promise<void>;
  cancelAreaSelection: () => void;
  /** Wayland: the still the open area selector draws on, if any. */
  getAreaSelectorStill: () => Promise<AreaSelectorStill | null>;
  /**
   * `purpose` picks the confirm button: record (default) or take a screenshot. It opens on the
   * display with `displayId` (picked on its overlay), else on the main display.
   */
  openAreaSelector: (
    purpose?: AreaSelectorPurpose,
    displayId?: number | null,
  ) => Promise<SelectedArea | null>;
  /** Wayland: draw a recording area on a still of the screen picked in the share dialog. */
  selectAreaOnStill: (still: AreaSelectorStillRequest) => Promise<SelectedArea | null>;
  getCaptureShortcuts: () => Promise<RegisteredCaptureShortcuts>;
  /** The record shortcut asks an open toolbar to switch back to Video. */
  onVideoModeRequested: (cb: () => void) => () => void;
  /** Tells main the toolbar is counting down or recording (true) or idle (false). */
  setToolbarRecording: (active: boolean) => void;
}

declare global {
  interface Window {
    screenforge: ScreenforgeAPI;
  }
}
