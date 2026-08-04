/**
 * Helpers for creating user-facing notifications
 */

import { Notification } from '../types';

/**
 * Creates a notification with a unique id.
 * @param message - Message to display to the user
 * @param type - Severity/type of the notification
 * @returns A Notification object ready to be dispatched
 */
export function createNotification(message: string, type: Notification['type']): Notification {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  return { id, message, type };
}
