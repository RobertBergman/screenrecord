import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RecordingService } from './RecordingService';

type DataHandler = ((event: { data: Blob }) => void) | null;

class MockMediaRecorder {
  static instances: MockMediaRecorder[] = [];
  static isTypeSupported = (type: string) => type.startsWith('video/webm');

  state: 'inactive' | 'recording' | 'paused' = 'inactive';
  ondataavailable: DataHandler = null;
  onstop: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(
    public stream: unknown,
    public options: MediaRecorderOptions = {},
  ) {
    MockMediaRecorder.instances.push(this);
  }

  start() {
    this.state = 'recording';
  }

  pause() {
    if (this.state === 'recording') {
      this.state = 'paused';
    }
  }

  resume() {
    if (this.state === 'paused') {
      this.state = 'recording';
    }
  }

  stop() {
    if (this.state === 'inactive') return;
    this.state = 'inactive';
    this.ondataavailable?.({
      data: new Blob(['recorded-data'], { type: 'video/webm' }),
    });
    this.onstop?.();
  }
}

const createStream = () => ({}) as MediaStream;

beforeEach(() => {
  MockMediaRecorder.instances = [];
  vi.stubGlobal('MediaRecorder', MockMediaRecorder);
  vi.useRealTimers();
});

describe('RecordingService', () => {
  it('initializes with a supported mime type fallback', () => {
    const service = new RecordingService();

    expect(service.initialize(createStream())).toBe(true);

    const recorder = MockMediaRecorder.instances[0];
    expect(recorder.options.mimeType).toBe('video/webm;codecs=vp9,opus');
  });

  it('replaces an unsupported mime type with a supported one', () => {
    const service = new RecordingService();

    service.initialize(createStream(), { mimeType: 'video/unsupported' });

    const recorder = MockMediaRecorder.instances[0];
    expect(recorder.options.mimeType).toBe('video/webm;codecs=vp9,opus');
  });

  it('produces a blob when recording completes', () => {
    const service = new RecordingService();
    const onComplete = vi.fn();
    const onError = vi.fn();
    service.setOnRecordingComplete(onComplete);
    service.setOnError(onError);

    expect(service.initialize(createStream())).toBe(true);
    expect(service.start()).toBe(true);
    expect(service.stop()).toBe(true);

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onError).not.toHaveBeenCalled();

    const blob = onComplete.mock.calls[0][0] as Blob;
    expect(blob.type).toBe('video/webm');
    expect(blob.size).toBeGreaterThan(0);
  });

  it('does not emit callbacks when a recorder is replaced by initialize', () => {
    const service = new RecordingService();
    const onComplete = vi.fn();
    const onError = vi.fn();
    service.setOnRecordingComplete(onComplete);
    service.setOnError(onError);

    service.initialize(createStream());
    service.start();

    // Initializing again must silently dispose the previous recorder
    service.initialize(createStream());

    expect(MockMediaRecorder.instances).toHaveLength(2);
    expect(MockMediaRecorder.instances[0].state).toBe('inactive');
    expect(onComplete).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it('tracks duration excluding paused time', () => {
    vi.useFakeTimers();
    const service = new RecordingService();
    service.initialize(createStream());

    vi.setSystemTime(1000);
    expect(service.start()).toBe(true);

    vi.setSystemTime(4000);
    expect(service.getDuration()).toBe(3000);

    expect(service.pause()).toBe(true);
    vi.setSystemTime(9000);
    expect(service.getDuration()).toBe(3000);

    expect(service.resume()).toBe(true);
    vi.setSystemTime(11000);
    expect(service.getDuration()).toBe(5000);
  });

  it('returns zero duration before starting', () => {
    const service = new RecordingService();
    expect(service.getDuration()).toBe(0);
  });

  it('rejects pause/resume/stop when not in the matching state', () => {
    const service = new RecordingService();
    service.initialize(createStream());

    expect(service.pause()).toBe(false);
    expect(service.resume()).toBe(false);
    expect(service.stop()).toBe(false);

    service.start();
    expect(service.pause()).toBe(true);
    expect(service.pause()).toBe(false);
    expect(service.resume()).toBe(true);
    expect(service.resume()).toBe(false);
    expect(service.stop()).toBe(true);
    expect(service.stop()).toBe(false);
  });

  it('resets recorded data on resetRecording', () => {
    const service = new RecordingService();
    const onComplete = vi.fn();
    service.setOnRecordingComplete(onComplete);
    service.setOnError(() => undefined);

    service.initialize(createStream());
    service.start();
    service.stop();
    expect(onComplete).toHaveBeenCalledTimes(1);

    // After resetting, no blob can be produced from stale chunks
    service.resetRecording();
    expect(service.getRecordingBlob()).toBeNull();
  });
});
