import { describe, expect, it } from 'vitest';
import { formatErrorForUser, handleMediaError } from './errorHandling';
import { ERROR_MESSAGES } from '../constants';

describe('handleMediaError', () => {
  it('maps NotAllowedError to permission_denied', () => {
    const error = new DOMException('denied', 'NotAllowedError');
    const result = handleMediaError(error);
    expect(result.type).toBe('permission_denied');
    expect(result.message).toBe(ERROR_MESSAGES.permissionDenied);
    expect(result.originalError).toBe(error);
  });

  it('maps NotFoundError to device_not_found', () => {
    const result = handleMediaError(new DOMException('missing', 'NotFoundError'));
    expect(result.type).toBe('device_not_found');
  });

  it('maps NotSupportedError to not_supported', () => {
    const result = handleMediaError(new DOMException('nope', 'NotSupportedError'));
    expect(result.type).toBe('not_supported');
  });

  it('maps OverconstrainedError to constraints_not_satisfied', () => {
    const result = handleMediaError(new DOMException('bad', 'OverconstrainedError'));
    expect(result.type).toBe('constraints_not_satisfied');
  });

  it('maps unknown DOMExceptions to unknown', () => {
    const result = handleMediaError(new DOMException('boom', 'SomeOtherError'));
    expect(result.type).toBe('unknown');
    expect(result.message).toBe('boom');
  });

  it('wraps non-DOMException errors as unknown', () => {
    const result = handleMediaError(new Error('generic failure'));
    expect(result.type).toBe('unknown');
    expect(result.message).toBe('generic failure');
  });

  it('handles non-error values', () => {
    const result = handleMediaError('string failure');
    expect(result.type).toBe('unknown');
    expect(result.originalError).toBeUndefined();
  });
});

describe('formatErrorForUser', () => {
  it('returns the message of a MediaError', () => {
    const mediaError = handleMediaError(new DOMException('denied', 'NotAllowedError'));
    expect(formatErrorForUser(mediaError)).toBe(ERROR_MESSAGES.permissionDenied);
  });

  it('returns the message of a plain Error', () => {
    expect(formatErrorForUser(new Error('plain'))).toBe('plain');
  });

  it('returns string values directly', () => {
    expect(formatErrorForUser('raw message')).toBe('raw message');
  });

  it('falls back to the unknown error message', () => {
    expect(formatErrorForUser(42)).toBe(ERROR_MESSAGES.unknownError);
  });
});
