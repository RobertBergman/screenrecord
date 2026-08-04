import { audioCaptureService } from '../services/AudioCaptureService';
import { screenCaptureService } from '../services/ScreenCaptureService';
import { streamCompositor } from '../services/StreamCompositorService';
import { webcamService } from '../services/WebcamService';

/** Stops every media source owned by the recording flow. */
export function releaseMediaResources(): void {
  streamCompositor.stop();
  screenCaptureService.stopCapture();
  webcamService.stopCapture();
  audioCaptureService.stopMicrophoneCapture();
}
