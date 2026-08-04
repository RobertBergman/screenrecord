/**
 * Formatting utilities shared across the application
 */

/**
 * Formats a duration in milliseconds as a human readable time string.
 * Uses MM:SS for durations under one hour and H:MM:SS above.
 * @param ms - Duration in milliseconds
 * @returns Formatted time string, e.g. "04:05" or "1:04:05"
 */
export function formatTime(ms: number): string {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const padded = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  return hours > 0 ? `${hours}:${padded}` : padded;
}

/**
 * Formats a byte count as a human readable file size.
 * @param bytes - Size in bytes
 * @returns Formatted size string, e.g. "1.5 MB"
 */
export function formatFileSize(bytes: number | undefined): string {
  if (!bytes || bytes <= 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}
