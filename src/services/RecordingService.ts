/**
 * Service for managing recording functionality
 */

import { RECORDER_MIME_TYPES, RECORDER_TIMESLICE } from '../constants';
import { getBestSupportedMimeType } from '../utils/featureDetection';
import { logError } from '../utils/errorHandling';

// Define a type for the recording state
export type RecordingState = 'inactive' | 'recording' | 'paused';

/**
 * Service to handle media recording operations.
 *
 * Recorded chunks are intentionally kept inside this service (not in React
 * state) to avoid re-rendering the UI for every chunk and duplicating data.
 */
export class RecordingService {
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private startTime: number = 0;
  private pausedDuration: number = 0;
  private pauseStartTime: number = 0;
  private onRecordingComplete: ((blob: Blob) => void) | null = null;
  private onError: ((error: Error) => void) | null = null;

  /**
   * Initializes a new MediaRecorder with the provided stream.
   * Any previously active recorder is disposed silently (without firing
   * completion/error callbacks) before the new one is created.
   * @param stream - The MediaStream to record
   * @param options - Optional MediaRecorder options
   * @returns Boolean indicating if initialization was successful
   */
  initialize(stream: MediaStream, options: MediaRecorderOptions = {}): boolean {
    try {
      this.dispose();
      this.resetRecording();

      // Get the best supported MIME type if not specified
      if (!options.mimeType) {
        const bestMimeType = getBestSupportedMimeType();
        if (bestMimeType) {
          options.mimeType = bestMimeType;
        }
      }

      // Fall back to a supported MIME type if the requested one is unsupported
      if (options.mimeType && !MediaRecorder.isTypeSupported(options.mimeType)) {
        options.mimeType = RECORDER_MIME_TYPES.find((mimeType) =>
          MediaRecorder.isTypeSupported(mimeType),
        );
      }

      const recorder = new MediaRecorder(stream, options);
      recorder.ondataavailable = this.handleDataAvailable;
      recorder.onerror = this.handleError;
      recorder.onstop = this.handleStop;
      this.mediaRecorder = recorder;

      return true;
    } catch (error) {
      logError(error, 'RecordingService.initialize');
      this.emitError(error);
      return false;
    }
  }

  /**
   * Starts recording
   * @returns Boolean indicating if recording started successfully
   */
  start(): boolean {
    if (!this.mediaRecorder || this.mediaRecorder.state === 'recording') {
      return false;
    }

    try {
      // Start recording with time slicing for regular chunks
      this.mediaRecorder.start(RECORDER_TIMESLICE);

      // Track recording time
      this.startTime = Date.now();
      this.pausedDuration = 0;
      this.pauseStartTime = 0;

      return true;
    } catch (error) {
      logError(error, 'RecordingService.start');
      this.emitError(error);
      return false;
    }
  }

  /**
   * Pauses recording if supported
   * @returns Boolean indicating if recording was paused successfully
   */
  pause(): boolean {
    if (!this.mediaRecorder || this.mediaRecorder.state !== 'recording') {
      return false;
    }

    try {
      if ('pause' in this.mediaRecorder) {
        this.mediaRecorder.pause();
        this.pauseStartTime = Date.now();
        return true;
      }
      return false;
    } catch (error) {
      logError(error, 'RecordingService.pause');
      this.emitError(error);
      return false;
    }
  }

  /**
   * Resumes recording if paused
   * @returns Boolean indicating if recording was resumed successfully
   */
  resume(): boolean {
    if (!this.mediaRecorder || this.mediaRecorder.state !== 'paused') {
      return false;
    }

    try {
      if ('resume' in this.mediaRecorder) {
        this.mediaRecorder.resume();
        // Update paused duration tracker
        this.pausedDuration += Date.now() - this.pauseStartTime;
        this.pauseStartTime = 0;
        return true;
      }
      return false;
    } catch (error) {
      logError(error, 'RecordingService.resume');
      this.emitError(error);
      return false;
    }
  }

  /**
   * Stops recording
   * @returns Boolean indicating if recording was stopped successfully
   */
  stop(): boolean {
    if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
      return false;
    }

    try {
      this.mediaRecorder.stop();
      return true;
    } catch (error) {
      logError(error, 'RecordingService.stop');
      this.emitError(error);
      return false;
    }
  }

  /**
   * Gets the current recording state
   * @returns The current recording state or 'inactive' if no recorder exists
   */
  getState(): RecordingState {
    if (!this.mediaRecorder) {
      return 'inactive';
    }
    return this.mediaRecorder.state as RecordingState;
  }

  /**
   * Gets the current recording duration in milliseconds
   * @returns Duration in milliseconds
   */
  getDuration(): number {
    if (!this.startTime) return 0;

    if (this.mediaRecorder?.state === 'paused') {
      return this.pauseStartTime - this.startTime - this.pausedDuration;
    }

    return Date.now() - this.startTime - this.pausedDuration;
  }

  /**
   * Creates a single Blob from all recorded chunks
   * @param type - The MIME type for the resulting Blob
   * @returns A Blob containing the complete recording
   */
  getRecordingBlob(type?: string): Blob | null {
    if (this.recordedChunks.length === 0) {
      return null;
    }

    // Use the first chunk's type if not specified
    if (!type) {
      type = this.recordedChunks[0].type;
    }

    // Ensure we have a valid MIME type - defaulting to WebM with VP8/Opus if needed
    if (!type || type === '') {
      type = 'video/webm;codecs=vp8,opus';
    }

    return new Blob(this.recordedChunks, { type });
  }

  /**
   * Sets a callback for when recording is complete
   * @param callback - Function to call with final recording Blob, or null to clear
   */
  setOnRecordingComplete(callback: ((blob: Blob) => void) | null): void {
    this.onRecordingComplete = callback;
  }

  /**
   * Sets a callback for when an error occurs
   * @param callback - Function to call with error, or null to clear
   */
  setOnError(callback: ((error: Error) => void) | null): void {
    this.onError = callback;
  }

  /**
   * Resets the recorded data and timing information
   */
  resetRecording(): void {
    this.recordedChunks = [];
    this.startTime = 0;
    this.pausedDuration = 0;
    this.pauseStartTime = 0;
  }

  /**
   * Tears down the current recorder without firing completion or error
   * callbacks. Safe to call when no recorder exists.
   */
  dispose(): void {
    if (!this.mediaRecorder) {
      return;
    }

    // Detach handlers first so stopping the stale recorder cannot trigger
    // completion/error callbacks for data that is about to be discarded.
    this.mediaRecorder.ondataavailable = null;
    this.mediaRecorder.onerror = null;
    this.mediaRecorder.onstop = null;

    if (this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.stop();
      } catch (error) {
        logError(error, 'RecordingService.dispose');
      }
    }

    this.mediaRecorder = null;
  }

  /**
   * Handles the dataavailable event from MediaRecorder
   */
  private handleDataAvailable = (event: BlobEvent): void => {
    if (event.data.size > 0) {
      this.recordedChunks.push(event.data);
    }
  };

  /**
   * Handles the stop event from MediaRecorder.
   * The spec guarantees all dataavailable events fire before stop, so the
   * final blob can be assembled synchronously without arbitrary timeouts.
   */
  private handleStop = (): void => {
    const finalBlob = this.getRecordingBlob();

    if (finalBlob && finalBlob.size > 0 && this.onRecordingComplete) {
      this.onRecordingComplete(finalBlob);
    } else if (this.onError) {
      this.onError(new Error('Failed to create final recording blob'));
    }
  };

  /**
   * Handles errors from MediaRecorder
   */
  private handleError = (event: ErrorEvent): void => {
    logError(event.error, 'MediaRecorder');

    if (this.onError) {
      this.onError(event.error);
    }
  };

  /**
   * Emits an unknown error through the error callback
   */
  private emitError(error: unknown): void {
    if (this.onError) {
      this.onError(error instanceof Error ? error : new Error(String(error)));
    }
  }
}

// Create singleton instance
export const recordingService = new RecordingService();
