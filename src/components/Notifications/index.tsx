/**
 * Notifications component rendering user-facing toast messages
 */

import React, { useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import { useAppContext } from '../../contexts/AppContext';
import { Notification } from '../../types';

const NOTIFICATION_LIFETIME_MS = 5000;

const slideIn = keyframes`
  from {
    transform: translateX(24px);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
`;

const Container = styled.div`
  position: fixed;
  top: 16px;
  right: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  z-index: 1000;
  max-width: 360px;
`;

const Toast = styled.div<{ $type: Notification['type'] }>`
  padding: 12px 16px;
  border-radius: 6px;
  color: white;
  font-size: 14px;
  line-height: 1.4;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  animation: ${slideIn} 0.2s ease-out;
  background-color: ${(props) => {
    switch (props.$type) {
      case 'success':
        return '#43a047';
      case 'warning':
        return '#fb8c00';
      case 'error':
        return '#e53935';
      default:
        return '#1e88e5';
    }
  }};
`;

const Notifications: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const notifications = state.uiState.notifications;

  // Auto-dismiss notifications after a fixed lifetime
  useEffect(() => {
    if (notifications.length === 0) return;

    const timers = notifications.map((notification) =>
      window.setTimeout(() => {
        dispatch({ type: 'REMOVE_NOTIFICATION', id: notification.id });
      }, NOTIFICATION_LIFETIME_MS),
    );

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [notifications, dispatch]);

  if (notifications.length === 0) {
    return null;
  }

  return (
    <Container role="status" aria-live="polite">
      {notifications.map((notification) => (
        <Toast key={notification.id} $type={notification.type}>
          {notification.message}
        </Toast>
      ))}
    </Container>
  );
};

export default Notifications;
