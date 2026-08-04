import { describe, expect, it } from 'vitest';
import { formatFileSize, formatTime } from './format';

describe('formatTime', () => {
  it('formats zero milliseconds as 00:00', () => {
    expect(formatTime(0)).toBe('00:00');
  });

  it('formats seconds with zero padding', () => {
    expect(formatTime(5000)).toBe('00:05');
  });

  it('formats minutes and seconds', () => {
    expect(formatTime(125000)).toBe('02:05');
  });

  it('includes hours for durations of one hour or more', () => {
    expect(formatTime(3661000)).toBe('1:01:01');
  });

  it('treats negative values as zero', () => {
    expect(formatTime(-1000)).toBe('00:00');
  });
});

describe('formatFileSize', () => {
  it('formats undefined as 0 Bytes', () => {
    expect(formatFileSize(undefined)).toBe('0 Bytes');
  });

  it('formats zero as 0 Bytes', () => {
    expect(formatFileSize(0)).toBe('0 Bytes');
  });

  it('formats bytes below one KB', () => {
    expect(formatFileSize(512)).toBe('512 Bytes');
  });

  it('formats kilobytes', () => {
    expect(formatFileSize(1024)).toBe('1 KB');
  });

  it('formats megabytes with two decimals', () => {
    expect(formatFileSize(1572864)).toBe('1.5 MB');
  });

  it('formats gigabytes', () => {
    expect(formatFileSize(2147483648)).toBe('2 GB');
  });
});
