/**
 * Feature Coming Soon Modal Component
 * Path: src/components/ComingSoonModal.jsx
 *
 * Premium responsive feature-preview dialog matching the redesigned
 * Talkative chat workspace.
 */

import React, { useEffect } from "react";
import "./ComingSoonModal.css";

export default function ComingSoonModal({
  isOpen,
  onClose,
  title,
  description,
  icon = "call",
}) {
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  return (
    <div
      className="coming-soon-backdrop"
      role="presentation"
      onMouseDown={handleBackdropClick}
    >
      <section
        className="coming-soon-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="coming-soon-title"
        aria-describedby="coming-soon-description"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div
          className="coming-soon-card__grid"
          aria-hidden="true"
        />

        <div
          className="coming-soon-card__glow coming-soon-card__glow--top"
          aria-hidden="true"
        />

        <div
          className="coming-soon-card__glow coming-soon-card__glow--bottom"
          aria-hidden="true"
        />

        <button
          type="button"
          className="coming-soon-close-btn"
          aria-label="Close dialog"
          title="Close"
          onClick={onClose}
        >
          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            close
          </span>
        </button>

        <div className="coming-soon-body">
          <div className="coming-soon-status">
            <span
              className="coming-soon-status__dot"
              aria-hidden="true"
            />

            <span>In development</span>
          </div>

          <div className="coming-soon-icon-wrap">
            <div className="coming-soon-icon-ring">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                {icon}
              </span>
            </div>

            <span
              className="coming-soon-icon-orbit"
              aria-hidden="true"
            />
          </div>

          <span className="coming-soon-eyebrow">
            Talkative preview
          </span>

          <h2
            id="coming-soon-title"
            className="coming-soon-title"
          >
            {title || "Feature coming soon"}
          </h2>

          <p
            id="coming-soon-description"
            className="coming-soon-desc"
          >
            {description ||
              "We are currently perfecting this feature for a future release. You can continue your conversation through real-time messaging."}
          </p>

          <div className="coming-soon-preview-list">
            <div className="coming-soon-preview-item">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                construction
              </span>

              <div>
                <strong>Currently being built</strong>
                <span>
                  The interface is ready while backend support is still in progress.
                </span>
              </div>
            </div>

            <div className="coming-soon-preview-item">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                forum
              </span>

              <div>
                <strong>Messaging remains available</strong>
                <span>
                  Continue using secure real-time text conversations.
                </span>
              </div>
            </div>
          </div>

          <div className="coming-soon-actions">
            <button
              type="button"
              className="coming-soon-primary-btn"
              onClick={onClose}
            >
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                chat
              </span>

              <span>Continue messaging</span>
            </button>

            <button
              type="button"
              className="coming-soon-secondary-btn"
              onClick={onClose}
            >
              Dismiss
            </button>
          </div>
        </div>

        <div
          className="coming-soon-accent-bar"
          aria-hidden="true"
        />
      </section>
    </div>
  );
}
