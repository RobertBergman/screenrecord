/**
 * Service for compositing screen video, webcam overlay, and audio sources
 * into a single MediaStream that can be recorded.
 *
 * Video: the screen stream is drawn onto a canvas with the webcam rendered
 * as a picture-in-picture overlay; the canvas is captured as a video stream.
 * Audio: microphone and system audio are mixed with the Web Audio API into
 * a single destination stream (without routing to the speakers).
 */

import { WebcamPosition } from '../types';
import { logError } from '../utils/errorHandling';

export interface CompositorOptions {
  screenStream: MediaStream;
  webcamStream?: MediaStream | null;
  microphoneStream?: MediaStream | null;
  /** Webcam overlay position as proportions (0..1) of the canvas */
  webcamPosition?: WebcamPosition;
  /** Maximum canvas dimensions; source aspect ratio is always preserved */
  resolution?: { width: number; height: number };
  frameRate?: number;
}

/**
 * Service that combines screen, webcam, and audio into one recordable stream
 */
export class StreamCompositorService {
  private canvas: HTMLCanvasElement | null = null;
  private context: CanvasRenderingContext2D | null = null;
  private screenVideo: HTMLVideoElement | null = null;
  private webcamVideo: HTMLVideoElement | null = null;
  private audioContext: AudioContext | null = null;
  private frameId: number | null = null;
  private outputStream: MediaStream | null = null;
  private webcamPosition: WebcamPosition | null = null;

  /**
   * Checks whether the compositor is currently producing a stream
   * @returns true if the compositor is active
   */
  isActive(): boolean {
    return this.outputStream !== null;
  }

  /**
   * Gets the composited output stream
   * @returns The current output MediaStream or null
   */
  getStream(): MediaStream | null {
    return this.outputStream;
  }

  /**
   * Updates the webcam overlay position while compositing is active
   * @param position - New proportional position of the overlay
   */
  setWebcamPosition(position: WebcamPosition): void {
    this.webcamPosition = position;
  }

  /**
   * Starts compositing the provided sources.
   * @param options - Sources and layout options
   * @returns Promise resolving to the combined MediaStream
   */
  async start(options: CompositorOptions): Promise<MediaStream> {
    this.stop();

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Canvas 2D rendering context is not available');
    }

    const screenVideo = document.createElement('video');
    screenVideo.muted = true;
    screenVideo.playsInline = true;
    screenVideo.srcObject = options.screenStream;
    await screenVideo.play();

    // Size the canvas from the screen track settings, falling back to the
    // intrinsic video size, then a sensible default. Quality presets provide
    // maximum dimensions; capture is never upscaled or distorted.
    const trackSettings = options.screenStream.getVideoTracks()[0]?.getSettings();
    const sourceWidth = trackSettings.width || screenVideo.videoWidth || 1920;
    const sourceHeight = trackSettings.height || screenVideo.videoHeight || 1080;
    const scale = options.resolution
      ? Math.min(
          1,
          options.resolution.width / sourceWidth,
          options.resolution.height / sourceHeight,
        )
      : 1;
    canvas.width = Math.max(1, Math.round(sourceWidth * scale));
    canvas.height = Math.max(1, Math.round(sourceHeight * scale));

    this.canvas = canvas;
    this.context = context;
    this.screenVideo = screenVideo;
    this.webcamPosition = options.webcamPosition ?? null;

    const webcamTrack = options.webcamStream?.getVideoTracks()[0];
    if (options.webcamStream && webcamTrack) {
      const webcamVideo = document.createElement('video');
      webcamVideo.muted = true;
      webcamVideo.playsInline = true;
      webcamVideo.srcObject = options.webcamStream;
      try {
        await webcamVideo.play();
        this.webcamVideo = webcamVideo;
      } catch (error) {
        logError(error, 'StreamCompositorService.start.webcam');
        webcamVideo.srcObject = null;
      }
    }

    const audioTracks = this.setupAudio(options.microphoneStream, options.screenStream);

    const canvasStream = canvas.captureStream(options.frameRate ?? 30);
    const outputStream = new MediaStream([...canvasStream.getVideoTracks(), ...audioTracks]);
    this.outputStream = outputStream;

    this.drawFrame();

    return outputStream;
  }

  /**
   * Stops compositing and releases all resources
   */
  stop(): void {
    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }

    if (this.audioContext) {
      this.audioContext.close().catch(() => undefined);
      this.audioContext = null;
    }

    if (this.outputStream) {
      this.outputStream.getTracks().forEach((track) => track.stop());
      this.outputStream = null;
    }

    if (this.screenVideo) {
      this.screenVideo.srcObject = null;
      this.screenVideo = null;
    }

    if (this.webcamVideo) {
      this.webcamVideo.srcObject = null;
      this.webcamVideo = null;
    }

    this.canvas = null;
    this.context = null;
    this.webcamPosition = null;
  }

  /**
   * Mixes microphone and system audio into a single destination stream.
   * @param microphoneStream - Optional microphone stream
   * @param screenStream - Screen capture stream that may contain system audio
   * @returns Audio tracks for the combined stream (may be empty)
   */
  private setupAudio(
    microphoneStream: MediaStream | null | undefined,
    screenStream: MediaStream,
  ): MediaStreamTrack[] {
    const microphoneTrack = microphoneStream?.getAudioTracks()[0];
    const systemAudioTrack = screenStream.getAudioTracks()[0];

    if (!microphoneTrack && !systemAudioTrack) {
      return [];
    }

    try {
      const audioContext = new AudioContext();
      const destination = audioContext.createMediaStreamDestination();

      for (const track of [microphoneTrack, systemAudioTrack]) {
        if (track) {
          // Wrap each track in its own MediaStream so tracks from the same
          // source stream can be connected to separate source nodes.
          const source = audioContext.createMediaStreamSource(new MediaStream([track]));
          source.connect(destination);
        }
      }

      audioContext.resume().catch(() => undefined);
      this.audioContext = audioContext;
      return destination.stream.getAudioTracks();
    } catch (error) {
      logError(error, 'StreamCompositorService.setupAudio');
      return [];
    }
  }

  /**
   * Render loop drawing the screen and webcam overlay onto the canvas
   */
  private drawFrame = (): void => {
    const { context, canvas, screenVideo, webcamVideo } = this;

    if (
      context &&
      canvas &&
      screenVideo &&
      screenVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
    ) {
      context.drawImage(screenVideo, 0, 0, canvas.width, canvas.height);

      if (
        webcamVideo &&
        this.webcamPosition &&
        webcamVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA
      ) {
        this.drawWebcamOverlay(webcamVideo, this.webcamPosition);
      }
    }

    this.frameId = requestAnimationFrame(this.drawFrame);
  };

  /**
   * Draws the webcam into the overlay rectangle using a centered
   * "cover" crop so the aspect ratio is preserved.
   */
  private drawWebcamOverlay(video: HTMLVideoElement, position: WebcamPosition): void {
    const context = this.context;
    const canvas = this.canvas;
    if (!context || !canvas) return;

    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    if (!videoWidth || !videoHeight) return;

    const destX = position.x * canvas.width;
    const destY = position.y * canvas.height;
    const destWidth = position.width * canvas.width;
    const destHeight = position.height * canvas.height;

    const scale = Math.max(destWidth / videoWidth, destHeight / videoHeight);
    const sourceWidth = destWidth / scale;
    const sourceHeight = destHeight / scale;
    const sourceX = (videoWidth - sourceWidth) / 2;
    const sourceY = (videoHeight - sourceHeight) / 2;

    context.drawImage(
      video,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      destX,
      destY,
      destWidth,
      destHeight,
    );

    // Subtle border so the overlay is visually separated from the screen
    context.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    context.lineWidth = Math.max(2, Math.round(canvas.width * 0.002));
    context.strokeRect(destX, destY, destWidth, destHeight);
  }
}

// Create singleton instance
export const streamCompositor = new StreamCompositorService();
