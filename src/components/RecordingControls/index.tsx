/**
 * RecordingControls component for controlling recording process
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { useAppContext } from '../../contexts/AppContext';
import { recordingService } from '../../services/RecordingService';
import { streamCompositor } from '../../services/StreamCompositorService';
import { AUDIO_BITRATE, QUALITY_PRESETS } from '../../constants';
import { resolveMimeTypeForFormat } from '../../utils/featureDetection';
import { logError } from '../../utils/errorHandling';
import { formatTime } from '../../utils/format';
import { createNotification } from '../../utils/notifications';
import { releaseMediaResources } from '../../utils/media';

// Styled components
const ControlsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 20px;
  background-color: #f5f5f5;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
`;

const SectionTitle = styled.h3`
  margin: 0 0 10px 0;
  color: #333;
  font-size: 18px;
  font-weight: 600;
`;

const StatusIndicator = styled.div<{ $status: string }>`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  background-color: ${(props) => {
    switch (props.$status) {
      case 'recording':
        return '#ffebee';
      case 'paused':
        return '#fff8e1';
      case 'processing':
        return '#e8f5e9';
      case 'completed':
        return '#e3f2fd';
      case 'error':
        return '#ffebee';
      default:
        return '#f5f5f5';
    }
  }};
  border-radius: 4px;
  margin-bottom: 16px;
`;

const StatusIcon = styled.div<{ $status: string }>`
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background-color: ${(props) => {
    switch (props.$status) {
      case 'recording':
        return '#d32f2f';
      case 'paused':
        return '#ffa000';
      case 'processing':
        return '#43a047';
      case 'completed':
        return '#1976d2';
      case 'error':
        return '#d32f2f';
      default:
        return '#9e9e9e';
    }
  }};

  ${(props) =>
    props.$status === 'recording' &&
    `
    animation: pulse 1.5s infinite;
    @keyframes pulse {
      0% { opacity: 1; }
      50% { opacity: 0.5; }
      100% { opacity: 1; }
    }
  `}
`;

const StatusText = styled.span`
  font-weight: 500;
  font-size: 16px;
`;

const TimerDisplay = styled.div`
  font-size: 32px;
  font-weight: bold;
  text-align: center;
  margin: 20px 0;
  font-family: monospace;
`;

const ControlsRow = styled.div`
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-bottom: 16px;
`;

interface ControlButtonProps {
  $variant: 'primary' | 'secondary' | 'danger';
}

const ControlButton = styled.button<ControlButtonProps>`
  padding: 12px 24px;
  background-color: ${(props) => {
    switch (props.$variant) {
      case 'primary':
        return '#4285f4';
      case 'secondary':
        return '#9e9e9e';
      case 'danger':
        return '#d32f2f';
      default:
        return '#4285f4';
    }
  }};
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s;

  &:hover {
    background-color: ${(props) => {
      switch (props.$variant) {
        case 'primary':
          return '#3367d6';
        case 'secondary':
          return '#757575';
        case 'danger':
          return '#b71c1c';
        default:
          return '#3367d6';
      }
    }};
  }

  &:disabled {
    background-color: #ccc;
    cursor: not-allowed;
  }
`;

const ErrorMessage = styled.div`
  color: #d32f2f;
  margin-top: 8px;
  padding: 8px;
  background-color: #ffebee;
  border-radius: 4px;
  font-size: 14px;
`;

// Component
const RecordingControls: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const [error, setError] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const timerRef = useRef<number | null>(null);

  // Stop the duration timer
  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Start the duration timer. Duration is kept in local state (updated from
  // the recording service) so the global context is not updated many times
  // per second during recording.
  const startTimer = useCallback(() => {
    stopTimer();
    setDuration(recordingService.getDuration());
    timerRef.current = window.setInterval(() => {
      setDuration(recordingService.getDuration());
    }, 250);
  }, [stopTimer]);

  // Handle successful completion of a recording
  const handleRecordingComplete = useCallback(
    (blob: Blob) => {
      stopTimer();
      releaseMediaResources();

      dispatch({
        type: 'SET_RECORDING_DURATION',
        duration: recordingService.getDuration(),
      });
      dispatch({
        type: 'SET_OUTPUT_BLOB',
        output: blob,
      });
      dispatch({
        type: 'SET_DOWNLOAD_URL',
        url: URL.createObjectURL(blob),
      });
      dispatch({
        type: 'SET_RECORDING_STATUS',
        status: 'completed',
      });
      dispatch({ type: 'RELEASE_MEDIA_STATE' });
      dispatch({
        type: 'SET_ACTIVE_PANEL',
        panel: 'output',
      });
    },
    [dispatch, stopTimer],
  );

  // Handle recorder errors
  const handleRecorderError = useCallback(
    (err: Error) => {
      stopTimer();
      releaseMediaResources();

      setError(`Recording error: ${err.message}`);
      dispatch({
        type: 'SET_RECORDING_ERROR',
        error: err,
      });
      dispatch({
        type: 'SET_RECORDING_STATUS',
        status: 'error',
      });
      dispatch({ type: 'RELEASE_MEDIA_STATE' });
    },
    [dispatch, stopTimer],
  );

  // Start recording
  const startRecording = async () => {
    setError(null);
    dispatch({ type: 'SET_RECORDING_ERROR', error: null });

    try {
      const screenStream = state.mediaState.streams.screen;
      if (!screenStream) {
        throw new Error('No screen stream available. Please go back and capture screen first.');
      }

      const quality =
        state.outputState.quality === 'custom'
          ? state.outputState.customSettings
          : QUALITY_PRESETS[state.outputState.quality];

      // Composite screen + webcam overlay and mix all audio sources into a
      // single stream so everything is included in the recording.
      const combinedStream = await streamCompositor.start({
        screenStream,
        webcamStream: state.mediaState.streams.webcam,
        microphoneStream: state.mediaState.streams.audio,
        webcamPosition: state.uiState.webcamPosition,
        resolution: quality.resolution,
        frameRate: quality.frameRate,
      });

      const mimeType = resolveMimeTypeForFormat(state.outputState.format);
      const options: MediaRecorderOptions = {
        videoBitsPerSecond: quality.bitrate,
        audioBitsPerSecond: AUDIO_BITRATE,
      };
      if (mimeType) {
        options.mimeType = mimeType;
      }

      if (!recordingService.initialize(combinedStream, options)) {
        throw new Error('Failed to initialize recorder. Please try again.');
      }

      recordingService.setOnRecordingComplete(handleRecordingComplete);
      recordingService.setOnError(handleRecorderError);

      if (!recordingService.start()) {
        throw new Error('Failed to start recording. Please try again.');
      }

      dispatch({
        type: 'SET_RECORDING_STATUS',
        status: 'recording',
      });
      dispatch({
        type: 'SET_RECORDING_START_TIME',
        startTime: Date.now(),
      });

      startTimer();
    } catch (err) {
      logError(err, 'RecordingControls.startRecording');
      streamCompositor.stop();
      const recordingError = err instanceof Error ? err : new Error('Failed to start recording.');
      setError(recordingError.message);
      dispatch({ type: 'SET_RECORDING_ERROR', error: recordingError });
      dispatch({ type: 'SET_RECORDING_STATUS', status: 'error' });
    }
  };

  // Pause recording
  const pauseRecording = () => {
    const paused = recordingService.pause();

    if (paused) {
      dispatch({
        type: 'SET_RECORDING_STATUS',
        status: 'paused',
      });
    } else {
      setError('Failed to pause recording. This browser may not support pausing recordings.');
    }
  };

  // Resume recording
  const resumeRecording = () => {
    const resumed = recordingService.resume();

    if (resumed) {
      dispatch({
        type: 'SET_RECORDING_STATUS',
        status: 'recording',
      });
    } else {
      setError('Failed to resume recording. Please try again.');
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (!recordingService.stop()) {
      setError('Failed to stop recording. Please try again.');
      return;
    }

    dispatch({
      type: 'SET_RECORDING_STATUS',
      status: 'processing',
    });
    stopTimer();
  };

  // Handler for going back to preview panel
  const handleBackToPreview = () => {
    const recorderState = recordingService.getState();

    if (recorderState === 'recording' || recorderState === 'paused') {
      // Detach callbacks so discarding the recording does not trigger the
      // completion flow, then stop and release the recorded data.
      recordingService.setOnRecordingComplete(null);
      recordingService.setOnError(null);
      recordingService.stop();
      recordingService.resetRecording();
    }

    streamCompositor.stop();
    stopTimer();

    dispatch({
      type: 'RESET_RECORDING_STATE',
    });
    dispatch({
      type: 'SET_ACTIVE_PANEL',
      panel: 'preview',
    });
  };

  // Clean up on unmount. If a recording is still active when the user
  // navigates away, stop it so the result is saved rather than lost.
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }

      const recorderState = recordingService.getState();
      if (recorderState === 'recording' || recorderState === 'paused') {
        dispatch({
          type: 'ADD_NOTIFICATION',
          notification: createNotification(
            'Recording stopped because you left the recording screen. It has been saved.',
            'info',
          ),
        });
        dispatch({
          type: 'SET_RECORDING_STATUS',
          status: 'processing',
        });
        recordingService.stop();
      }
    };
  }, [dispatch]);

  // Determine which controls to show based on recording state
  const renderControls = () => {
    switch (state.recordingState.status) {
      case 'idle':
        return (
          <ControlsRow>
            <ControlButton $variant="secondary" onClick={handleBackToPreview}>
              Back
            </ControlButton>
            <ControlButton $variant="primary" onClick={startRecording}>
              Start Recording
            </ControlButton>
          </ControlsRow>
        );

      case 'recording':
        return (
          <ControlsRow>
            <ControlButton $variant="secondary" onClick={pauseRecording}>
              Pause
            </ControlButton>
            <ControlButton $variant="danger" onClick={stopRecording}>
              Stop Recording
            </ControlButton>
          </ControlsRow>
        );

      case 'paused':
        return (
          <ControlsRow>
            <ControlButton $variant="primary" onClick={resumeRecording}>
              Resume
            </ControlButton>
            <ControlButton $variant="danger" onClick={stopRecording}>
              Stop Recording
            </ControlButton>
          </ControlsRow>
        );

      case 'processing':
        return (
          <ControlsRow>
            <ControlButton $variant="secondary" disabled>
              Processing...
            </ControlButton>
          </ControlsRow>
        );

      case 'error':
        return (
          <ControlsRow>
            <ControlButton $variant="secondary" onClick={handleBackToPreview}>
              Back
            </ControlButton>
            <ControlButton $variant="primary" onClick={startRecording}>
              Try Again
            </ControlButton>
          </ControlsRow>
        );

      default:
        return null;
    }
  };

  const getStatusText = () => {
    switch (state.recordingState.status) {
      case 'idle':
        return 'Ready to record';
      case 'recording':
        return 'Recording in progress';
      case 'paused':
        return 'Recording paused';
      case 'processing':
        return 'Processing recording';
      case 'completed':
        return 'Recording completed';
      case 'error':
        return 'Recording error';
      default:
        return 'Unknown status';
    }
  };

  return (
    <ControlsContainer>
      <div>
        <SectionTitle>Recording</SectionTitle>

        <StatusIndicator $status={state.recordingState.status}>
          <StatusIcon $status={state.recordingState.status} />
          <StatusText>{getStatusText()}</StatusText>
        </StatusIndicator>

        <TimerDisplay>{formatTime(duration)}</TimerDisplay>

        {renderControls()}

        {error && <ErrorMessage>{error}</ErrorMessage>}
        {state.recordingState.error && (
          <ErrorMessage>{state.recordingState.error.message}</ErrorMessage>
        )}
      </div>
    </ControlsContainer>
  );
};

export default RecordingControls;
