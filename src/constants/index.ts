/**
 * Constants for the Screen Recorder application
 */

// Media Constants
export const MEDIA_CONSTRAINTS = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  },
  video: {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 30, max: 60 },
  },
};

export const SCREEN_CAPTURE_CONSTRAINTS = {
  video: {
    cursor: 'always' as const,
    frameRate: { ideal: 30, max: 60 },
  },
  audio: true,
};

// Recording Constants
export const RECORDER_MIME_TYPES = [
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
  'video/mp4',
];

export const RECORDER_TIMESLICE = 1000; // Record in 1-second chunks

export const AUDIO_BITRATE = 128_000; // 128 Kbps audio bitrate for recordings

// Quality Presets
export const QUALITY_PRESETS = {
  low: {
    resolution: { width: 640, height: 480 },
    frameRate: 15,
    bitrate: 500000, // 500 Kbps
  },
  medium: {
    resolution: { width: 1280, height: 720 },
    frameRate: 30,
    bitrate: 2500000, // 2.5 Mbps
  },
  high: {
    resolution: { width: 1920, height: 1080 },
    frameRate: 60,
    bitrate: 6000000, // 6 Mbps
  },
};

// UI Constants
// Webcam overlay positions as proportions (0..1) of the recording canvas,
// so they work at any resolution and survive window resizes.
export const WEBCAM_POSITION_PRESETS = {
  topLeft: { x: 0.02, y: 0.02, width: 0.25, height: 0.25 },
  topRight: { x: 0.73, y: 0.02, width: 0.25, height: 0.25 },
  bottomLeft: { x: 0.02, y: 0.73, width: 0.25, height: 0.25 },
  bottomRight: { x: 0.73, y: 0.73, width: 0.25, height: 0.25 },
};

// Error Messages
export const ERROR_MESSAGES = {
  permissionDenied: 'Permission to access media device was denied',
  deviceNotFound: 'The requested media device was not found',
  notSupported: 'This feature is not supported by your browser',
  constraintsNotSatisfied: 'The requested media constraints cannot be satisfied',
  unknownError: 'An unknown error occurred',
};

// Browser Support Detection
// Guarded so the module can be imported in non-browser environments (tests, SSR).
const USER_AGENT = typeof navigator !== 'undefined' ? navigator.userAgent : '';
const VENDOR = typeof navigator !== 'undefined' ? navigator.vendor : '';

export const BROWSER_COMPATIBILITY = {
  isChromeBased: /Chrome/.test(USER_AGENT) && /Google Inc/.test(VENDOR),
  isEdge: /Edg/.test(USER_AGENT),
  isFirefox: /Firefox/.test(USER_AGENT),
  isSafari: /Safari/.test(USER_AGENT) && !/Chrome/.test(USER_AGENT),
};

export const HAS_SYSTEM_AUDIO_SUPPORT =
  BROWSER_COMPATIBILITY.isChromeBased || BROWSER_COMPATIBILITY.isEdge;
