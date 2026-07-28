/**
 * Create Group Modal Component
 * Path: src/features/chat/CreateGroupModal.jsx
 *
 * Premium multi-select group creation flow matching the redesigned
 * Talkative chat workspace. Existing validation and API behavior is preserved.
 */

import React, { useEffect, useMemo, useState } from "react";
import { searchUsers } from "../../api/userApi";
import { createGroup } from "../../api/chatApi";
import "./CreateGroupModal.css";

export default function CreateGroupModal({
  isOpen,
  onClose,
  onGroupCreated,
}) {
  const [groupName, setGroupName] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [error, setError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageErrors, setImageErrors] = useState({});

  useEffect(() => {
    if (!isOpen) {
      setGroupName("");
      setSearchTerm("");
      setSearchResults([]);
      setSelectedUsers([]);
      setError("");
      setIsSearching(false);
      setIsSubmitting(false);
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isSubmitting, onClose]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const trimmedSearch = searchTerm.trim();

    if (trimmedSearch.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return undefined;
    }

    let isActive = true;

    const timer = window.setTimeout(async () => {
      try {
        setIsSearching(true);

        const users = await searchUsers(trimmedSearch);

        if (isActive) {
          setSearchResults(Array.isArray(users) ? users : []);
        }
      } catch (searchError) {
        if (isActive) {
          console.error("Failed to search users:", searchError);
          setSearchResults([]);
        }
      } finally {
        if (isActive) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => {
      isActive = false;
      window.clearTimeout(timer);
    };
  }, [searchTerm, isOpen]);

  const normalizedGroupName = groupName.trim();
  const hasValidName = normalizedGroupName.length >= 3;
  const hasEnoughMembers = selectedUsers.length >= 2;
  const isValid = hasValidName && hasEnoughMembers;

  const selectedUserIds = useMemo(() => {
    return new Set(
      selectedUsers.map((selectedUser) =>
        String(selectedUser._id),
      ),
    );
  }, [selectedUsers]);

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

  function handleToggleUser(searchUser) {
    setError("");

    setSelectedUsers((currentUsers) => {
      const alreadySelected = currentUsers.some(
        (selectedUser) =>
          String(selectedUser._id) === String(searchUser._id),
      );

      if (alreadySelected) {
        return currentUsers.filter(
          (selectedUser) =>
            String(selectedUser._id) !== String(searchUser._id),
        );
      }

      return [...currentUsers, searchUser];
    });
  }

  function handleBackdropClick(event) {
    if (
      event.target === event.currentTarget &&
      !isSubmitting
    ) {
      onClose();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (normalizedGroupName.length < 3) {
      setError(
        "Group name must contain at least 3 characters.",
      );
      return;
    }

    if (selectedUsers.length < 2) {
      setError(
        "Please select at least 2 other members to form a group chat.",
      );
      return;
    }

    if (isSubmitting) {
      return;
    }

    try {
      setIsSubmitting(true);

      const newGroup = await createGroup({
        chatName: normalizedGroupName,
        userIds: selectedUsers.map(
          (selectedUser) => selectedUser._id,
        ),
      });

      if (onGroupCreated) {
        onGroupCreated(newGroup);
      }

      onClose();
    } catch (submitError) {
      const message =
        submitError.response?.data?.message ||
        submitError.message ||
        "Failed to create group chat";

      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="create-group-backdrop"
      role="presentation"
      onMouseDown={handleBackdropClick}
    >
      <section
        className="create-group-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-group-title"
        aria-describedby="create-group-description"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div
          className="create-group-modal__grid"
          aria-hidden="true"
        />

        <div
          className="create-group-modal__glow"
          aria-hidden="true"
        />

        <header className="create-group-header">
          <div className="create-group-header__identity">
            <div className="create-group-header__icon">
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                group_add
              </span>
            </div>

            <div>
              <span className="create-group-header__eyebrow">
                New conversation
              </span>

              <h2 id="create-group-title">
                Create group chat
              </h2>

              <p id="create-group-description">
                Choose a name and add at least two teammates.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="create-group-close-btn"
            aria-label="Close create group dialog"
            title="Close"
            disabled={isSubmitting}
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

        <form
          className="create-group-body"
          onSubmit={handleSubmit}
        >
          {error && (
            <div
              className="create-group-error"
              role="alert"
            >
              <span
                className="material-symbols-outlined"
                aria-hidden="true"
              >
                error
              </span>

              <span>{error}</span>
            </div>
          )}

          <section className="create-group-section">
            <div className="create-group-section__heading">
              <div>
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  edit
                </span>

                <div>
                  <h3>Group name</h3>
                  <p>
                    Use a clear name your teammates will recognize.
                  </p>
                </div>
              </div>

              <span
                className={`create-group-step-status ${hasValidName ? "is-complete" : ""
                  }`}
              >
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  {hasValidName
                    ? "check_circle"
                    : "radio_button_unchecked"}
                </span>

                {hasValidName ? "Ready" : "Required"}
              </span>
            </div>

            <div className="create-group-name-field">
              <span
                className="material-symbols-outlined create-group-name-field__icon"
                aria-hidden="true"
              >
                forum
              </span>

              <input
                id="groupName"
                type="text"
                value={groupName}
                required
                maxLength={80}
                autoComplete="off"
                disabled={isSubmitting}
                placeholder="e.g. Engineering Sync"
                aria-describedby="create-group-name-help"
                onChange={(event) => {
                  setError("");
                  setGroupName(event.target.value);
                }}
              />

              <span className="create-group-name-field__count">
                {groupName.length}/80
              </span>
            </div>

            <div
              id="create-group-name-help"
              className="create-group-name-help"
            >
              <span>
                Minimum 3 characters
              </span>

              <span
                className={
                  hasValidName
                    ? "is-valid"
                    : groupName.length > 0
                      ? "is-invalid"
                      : ""
                }
              >
                {hasValidName
                  ? "Name looks good"
                  : groupName.length > 0
                    ? `${Math.max(
                      0,
                      3 - normalizedGroupName.length,
                    )} more ${3 - normalizedGroupName.length === 1
                      ? "character"
                      : "characters"
                    } needed`
                    : "Required"}
              </span>
            </div>
          </section>

          <section className="create-group-section">
            <div className="create-group-section__heading">
              <div>
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  groups
                </span>

                <div>
                  <h3>Add members</h3>
                  <p>
                    Select at least two people for this group.
                  </p>
                </div>
              </div>

              <span
                className={`create-group-step-status ${hasEnoughMembers ? "is-complete" : ""
                  }`}
              >
                <span
                  className="material-symbols-outlined"
                  aria-hidden="true"
                >
                  {hasEnoughMembers
                    ? "check_circle"
                    : "radio_button_unchecked"}
                </span>

                {selectedUsers.length}/2 selected
              </span>
            </div>

            {selectedUsers.length > 0 && (
              <div className="create-group-selected">
                <div className="create-group-selected__header">
                  <span>
                    Selected members
                  </span>

                  <small>
                    {selectedUsers.length}{" "}
                    {selectedUsers.length === 1
                      ? "person"
                      : "people"}
                  </small>
                </div>

                <div className="create-group-selected__pills">
                  {selectedUsers.map((selectedUser) => (
                    <span
                      key={selectedUser._id}
                      className="create-group-member-pill"
                    >
                      <span className="create-group-member-pill__avatar">
                        {selectedUser.pic && !imageErrors[selectedUser._id] ? (
                          <img
                            src={selectedUser.pic}
                            alt={selectedUser.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImageErrors((prev) => ({
                                ...prev,
                                [selectedUser._id]: true,
                              }))
                            }
                          />
                        ) : (
                          getInitials(selectedUser.name)
                        )}
                      </span>

                      <span
                        className="create-group-member-pill__name"
                        title={selectedUser.name}
                      >
                        {selectedUser.name}
                      </span>

                      <button
                        type="button"
                        className="create-group-member-pill__remove"
                        aria-label={`Remove ${selectedUser.name}`}
                        title={`Remove ${selectedUser.name}`}
                        disabled={isSubmitting}
                        onClick={() =>
                          handleToggleUser(selectedUser)
                        }
                      >
                        <span
                          className="material-symbols-outlined"
                          aria-hidden="true"
                        >
                          close
                        </span>
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="create-group-search-wrap">
              <span
                className="material-symbols-outlined create-group-search-icon"
                aria-hidden="true"
              >
                search
              </span>

              <input
                type="search"
                value={searchTerm}
                disabled={isSubmitting}
                autoComplete="off"
                placeholder="Search teammates by name or email..."
                aria-label="Search teammates"
                onChange={(event) =>
                  setSearchTerm(event.target.value)
                }
              />

              {searchTerm && (
                <button
                  type="button"
                  className="create-group-search-clear"
                  aria-label="Clear teammate search"
                  title="Clear search"
                  disabled={isSubmitting}
                  onClick={() => {
                    setSearchTerm("");
                    setSearchResults([]);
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

            <div className="create-group-search-list">
              {isSearching ? (
                <div
                  className="create-group-search-state"
                  role="status"
                >
                  <span className="create-group-spinner">
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      progress_activity
                    </span>
                  </span>

                  <div>
                    <strong>Searching teammates</strong>
                    <span>
                      Looking for matching workspace users...
                    </span>
                  </div>
                </div>
              ) : searchTerm.trim().length < 2 ? (
                <div className="create-group-search-state">
                  <span className="create-group-search-state__icon">
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      person_search
                    </span>
                  </span>

                  <div>
                    <strong>Find teammates</strong>
                    <span>
                      Enter at least two characters to search.
                    </span>
                  </div>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="create-group-search-state">
                  <span className="create-group-search-state__icon">
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      person_off
                    </span>
                  </span>

                  <div>
                    <strong>No teammates found</strong>
                    <span>
                      Try another name or email address.
                    </span>
                  </div>
                </div>
              ) : (
                searchResults.map((searchUser) => {
                  const isSelected = selectedUserIds.has(
                    String(searchUser._id),
                  );

                  return (
                    <button
                      key={searchUser._id}
                      type="button"
                      className={`create-group-user-item ${isSelected ? "is-selected" : ""
                        }`}
                      aria-pressed={isSelected}
                      disabled={isSubmitting}
                      onClick={() =>
                        handleToggleUser(searchUser)
                      }
                    >
                      <span className="create-group-user-avatar">
                        {searchUser.pic && !imageErrors[searchUser._id] ? (
                          <img
                            src={searchUser.pic}
                            alt={searchUser.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImageErrors((prev) => ({
                                ...prev,
                                [searchUser._id]: true,
                              }))
                            }
                          />
                        ) : (
                          getInitials(searchUser.name)
                        )}
                      </span>

                      <span className="create-group-user-copy">
                        <strong>{searchUser.name}</strong>

                        <span title={searchUser.email}>
                          {searchUser.email}
                        </span>
                      </span>

                      <span
                        className={`material-symbols-outlined create-group-user-action ${isSelected ? "fill-1" : ""
                          }`}
                        aria-hidden="true"
                      >
                        {isSelected
                          ? "check_circle"
                          : "add_circle"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          <div className="create-group-footer">
            <div className="create-group-progress">
              <div className="create-group-progress__copy">
                <span>Group setup</span>

                <strong>
                  {isValid
                    ? "Ready to create"
                    : !hasValidName
                      ? "Add a valid group name"
                      : "Select at least two members"}
                </strong>
              </div>

              <div
                className="create-group-progress__bar"
                aria-hidden="true"
              >
                <span
                  style={{
                    width: `${(hasValidName ? 50 : 0) +
                      (hasEnoughMembers ? 50 : 0)
                      }%`,
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              className="create-group-submit-btn"
              disabled={!isValid || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span
                    className="material-symbols-outlined create-group-submit-spinner"
                    aria-hidden="true"
                  >
                    progress_activity
                  </span>

                  <span>Creating group...</span>
                </>
              ) : (
                <>
                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    group_add
                  </span>

                  <span>
                    Create group
                  </span>

                  <small>
                    {selectedUsers.length}
                  </small>
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
