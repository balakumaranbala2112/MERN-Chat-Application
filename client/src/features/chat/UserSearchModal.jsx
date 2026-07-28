/**
 * User Search Modal Component
 * Path: src/features/chat/UserSearchModal.jsx
 *
 * Premium direct conversation dialog matching the redesigned Talkative
 * chat workspace. Existing search & chat access behavior is preserved.
 */

import React, { useEffect, useState } from "react";
import { searchUsers } from "../../api/userApi";
import { accessDirectChat } from "../../api/chatApi";
import "./UserSearchModal.css";

export default function UserSearchModal({
  isOpen,
  onClose,
  onChatCreated,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAccessing, setIsAccessing] = useState(false);
  const [imageErrors, setImageErrors] = useState({});

  useEffect(() => {
    if (!isOpen) {
      setSearchTerm("");
      setResults([]);
      setIsLoading(false);
      setIsAccessing(false);
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape" && !isAccessing) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isAccessing, onClose]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const trimmed = searchTerm.trim();

    if (trimmed.length < 2) {
      setResults([]);
      setIsLoading(false);
      return undefined;
    }

    let isActive = true;

    const timer = window.setTimeout(async () => {
      try {
        setIsLoading(true);

        const users = await searchUsers(trimmed);

        if (isActive) {
          setResults(Array.isArray(users) ? users : []);
        }
      } catch (err) {
        if (isActive) {
          console.error("Failed to search users:", err);
          setResults([]);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }, 300);

    return () => {
      isActive = false;
      window.clearTimeout(timer);
    };
  }, [searchTerm, isOpen]);

  if (!isOpen) {
    return null;
  }

  function getInitials(name) {
    if (!name) {
      return "U";
    }

    return name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget && !isAccessing) {
      onClose();
    }
  }

  async function handleSelectUser(userId) {
    try {
      setIsAccessing(true);

      const res = await accessDirectChat(userId);

      if (onChatCreated) {
        onChatCreated(res.chat);
      }

      onClose();
    } catch (err) {
      console.error("Failed to access direct chat:", err);
    } finally {
      setIsAccessing(false);
    }
  }

  return (
    <div
      className="user-search-backdrop"
      role="presentation"
      onMouseDown={handleBackdropClick}
    >
      <section
        className="user-search-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-search-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div
          className="user-search-modal__grid"
          aria-hidden="true"
        />

        <div
          className="user-search-modal__glow"
          aria-hidden="true"
        />

        <header className="user-search-header">
          <div className="user-search-header__identity">
            <div className="user-search-header__icon">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                person_add
              </span>
            </div>

            <div>
              <span className="user-search-header__eyebrow">
                Direct message
              </span>

              <h2 id="user-search-title">
                New conversation
              </h2>

              <p>
                Find a teammate to start a 1-on-1 real-time chat.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="user-search-close-btn"
            aria-label="Close user search dialog"
            title="Close"
            disabled={isAccessing}
            onClick={onClose}
          >
            <span
              className="material-symbols-outlined"
              aria-hidden="true"
            >
              close
            </span>
          </button>
        </header>

        <div className="user-search-body">
          <div className="user-search-input-wrap">
            <span
              className="material-symbols-outlined user-search-input-icon"
              aria-hidden="true"
            >
              search
            </span>

            <input
              autoFocus
              type="search"
              value={searchTerm}
              disabled={isAccessing}
              autoComplete="off"
              placeholder="Search teammates by name or email..."
              aria-label="Search workspace teammates"
              onChange={(event) => setSearchTerm(event.target.value)}
            />

            {searchTerm && (
              <button
                type="button"
                className="user-search-input-clear"
                aria-label="Clear search"
                title="Clear"
                disabled={isAccessing}
                onClick={() => {
                  setSearchTerm("");
                  setResults([]);
                }}
              >
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  close
                </span>
              </button>
            )}
          </div>

          <div className="user-search-results-area">
            {isLoading || isAccessing ? (
              <div
                className="user-search-state"
                role="status"
              >
                <div className="user-search-spinner">
                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    progress_activity
                  </span>
                </div>

                <div>
                  <strong>
                    {isAccessing
                      ? "Connecting chat..."
                      : "Searching teammates..."}
                  </strong>
                  <span>
                    {isAccessing
                      ? "Preparing your conversation window..."
                      : "Looking for workspace users matching your query..."}
                  </span>
                </div>
              </div>
            ) : searchTerm.trim().length < 2 ? (
              <div className="user-search-state">
                <div className="user-search-state__icon">
                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    person_search
                  </span>
                </div>

                <div>
                  <strong>Search workspace teammates</strong>
                  <span>
                    Type at least two characters to search by name or email.
                  </span>
                </div>
              </div>
            ) : results.length === 0 ? (
              <div className="user-search-state">
                <div className="user-search-state__icon">
                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    person_off
                  </span>
                </div>

                <div>
                  <strong>No teammates found</strong>
                  <span>
                    No registered user matched "{searchTerm.trim()}".
                  </span>
                </div>
              </div>
            ) : (
              <div className="user-search-list">
                {results.map((targetUser) => (
                  <button
                    key={targetUser._id}
                    type="button"
                    className="user-search-item"
                    disabled={isAccessing}
                    onClick={() => handleSelectUser(targetUser._id)}
                  >
                    <span className="user-search-avatar">
                      {targetUser.pic && !imageErrors[targetUser._id] ? (
                        <img
                          src={targetUser.pic}
                          alt={targetUser.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setImageErrors((prev) => ({
                              ...prev,
                              [targetUser._id]: true,
                            }))
                          }
                        />
                      ) : (
                        getInitials(targetUser.name)
                      )}
                    </span>

                    <span className="user-search-item__copy">
                      <strong>{targetUser.name}</strong>
                      <span title={targetUser.email}>
                        {targetUser.email}
                      </span>
                    </span>

                    <span className="user-search-item__action">
                      <span
                        className="material-symbols-outlined"
                        aria-hidden="true"
                      >
                        chat
                      </span>
                      <span>Message</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <footer className="user-search-footer">
          <span
            className="material-symbols-outlined"
            aria-hidden="true"
          >
            shield_lock
          </span>

          <span>
            Direct chats are private and encrypted for workspace members.
          </span>
        </footer>
      </section>
    </div>
  );
}
