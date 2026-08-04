import React from 'react';
import './styles.css';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Component for configuring application settings
 */
const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  // Don't render if not open
  if (!isOpen) return null;

  return (
    <div className="settings-modal-overlay">
      <div className="settings-modal">
        <div className="settings-modal-header">
          <h2>Application Settings</h2>
          <button className="close-button" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="settings-modal-content">
          <div className="settings-section">
            <h3>Text-to-Speech Settings</h3>
            <p className="settings-description">
              Narration uses your browser's built-in speech synthesis. API keys are not accepted or
              stored in the browser because client-side storage cannot protect provider credentials.
            </p>
          </div>
          <div className="settings-actions">
            <button className="save-settings-button" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
