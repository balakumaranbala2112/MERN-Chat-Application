/**
 * Group Settings Modal Component
 * Path: src/features/chat/GroupSettingsModal.jsx
 *
 * Premium group-management modal matching the redesigned Talkative chat UI.
 * Existing rename, remove-member, admin, and leave-group behavior is preserved.
 */

import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import {
  leaveGroup,
  removeGroupMember,
  renameGroup,
} from "../../api/chatApi";
import "./GroupSettingsModal.css";

export default function GroupSettingsModal({
  isOpen,
  onClose,
  activeChat,
  onUpdateChat,
}) {
  const { user } = useAuth();

  const [groupName, setGroupName] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [processingMemberId, setProcessingMemberId] = useState(null);
  const [imageErrors, setImageErrors] = useState({});

  useEffect(() => {
    if (isOpen && activeChat) {
      setGroupName(activeChat.chatName || "");
    }
  }, [isOpen, activeChat]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === "Escape" && !isUpdating) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isUpdating, onClose]);

  const members = useMemo(() => {
    return Array.isArray(activeChat?.users) ? activeChat.users : [];
  }, [activeChat]);

  if (!isOpen || !activeChat) {
    return null;
  }

  const currentUserId = String(user?._id || "");
  const adminId = String(
    activeChat.groupAdmin?._id || activeChat.groupAdmin || "",
  );

  const isAdmin = Boolean(
    currentUserId && adminId && currentUserId === adminId,
  );

  const normalizedGroupName = groupName.trim();
  const originalGroupName = String(activeChat.chatName || "").trim();

  const canRename =
    isAdmin &&
    normalizedGroupName.length > 0 &&
    normalizedGroupName !== originalGroupName &&
    !isUpdating;

  async function handleRename(event) {
    event.preventDefault();

    if (!canRename) {
      return;
    }

    try {
      setIsUpdating(true);

      const updatedChat = await renameGroup(
        activeChat._id,
        normalizedGroupName,
      );

      if (onUpdateChat) {
        onUpdateChat(updatedChat);
      }
    } catch (error) {
      console.error("Failed to rename group:", error);
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleRemoveMember(memberId) {
    const normalizedMemberId = String(memberId || "");

    if (
      !isAdmin ||
      !normalizedMemberId ||
      normalizedMemberId === currentUserId ||
      isUpdating
    ) {
      return;
    }

    try {
      setIsUpdating(true);
      setProcessingMemberId(normalizedMemberId);

      const updatedChat = await removeGroupMember(
        activeChat._id,
        normalizedMemberId,
      );

      if (onUpdateChat) {
        onUpdateChat(updatedChat);
      }
    } catch (error) {
      console.error("Failed to remove member:", error);
    } finally {
      setProcessingMemberId(null);
      setIsUpdating(false);
    }
  }

  async function handleLeave() {
    const shouldLeave = window.confirm(
      "Are you sure you want to leave this group?",
    );

    if (!shouldLeave || isUpdating) {
      return;
    }

    try {
      setIsUpdating(true);
      await leaveGroup(activeChat._id);
      onClose();
      window.location.reload();
    } catch (error) {
      console.error("Failed to leave group:", error);
    } finally {
      setIsUpdating(false);
    }
  }

  function getInitials(name) {
    if (!name) {
      return "M";
    }

    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase()
      .substring(0, 2);
  }

  function handleBackdropClick(event) {
    if (event.target === event.currentTarget && !isUpdating) {
      onClose();
    }
  }

  return (
    <div
      className="group-settings-backdrop"
      role="presentation"
      onMouseDown={handleBackdropClick}
    >
      <section
        className="group-settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="group-settings-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="group-settings-modal__glow" aria-hidden="true" />
        <div className="group-settings-modal__grid" aria-hidden="true" />

        <header className="group-settings-header">
          <div className="group-settings-header__identity">
            <div className="group-settings-header__icon" aria-hidden="true">
              <span className="material-symbols-outlined">group</span>
            </div>

            <div>
              <span className="group-settings-header__eyebrow">
                Group management
              </span>

              <h2 id="group-settings-title">Group settings</h2>

              <p>
                Rename the group, review members, or manage your membership.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="group-settings-close"
            onClick={onClose}
            disabled={isUpdating}
            aria-label="Close group settings"
            title="Close"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="group-settings-body">
          <section className="group-settings-section">
            <div className="group-settings-section__heading">
              <div>
                <span className="material-symbols-outlined" aria-hidden="true">
                  edit
                </span>

                <div>
                  <h3>Group name</h3>
                  <p>
                    {isAdmin
                      ? "Update the name shown to every group member."
                      : "Only the group administrator can rename this group."}
                  </p>
                </div>
              </div>
            </div>

            <form
              className="group-settings-rename-form"
              onSubmit={handleRename}
            >
              <div className="group-settings-input-wrap">
                <span
                  className="material-symbols-outlined group-settings-input-icon"
                  aria-hidden="true"
                >
                  forum
                </span>

                <input
                  type="text"
                  value={groupName}
                  placeholder="Enter group name"
                  maxLength={80}
                  disabled={!isAdmin || isUpdating}
                  aria-label="Group name"
                  onChange={(event) => setGroupName(event.target.value)}
                />

                <span className="group-settings-character-count">
                  {groupName.length}/80
                </span>
              </div>

              <button
                type="submit"
                className="group-settings-save-btn"
                disabled={!canRename}
              >
                {isUpdating && !processingMemberId ? (
                  <>
                    <span
                      className="material-symbols-outlined group-settings-spinner"
                      aria-hidden="true"
                    >
                      progress_activity
                    </span>
                    Saving
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined" aria-hidden="true">
                      check
                    </span>
                    Save name
                  </>
                )}
              </button>
            </form>
          </section>

          <section className="group-settings-section group-settings-members-section">
            <div className="group-settings-section__heading">
              <div>
                <span className="material-symbols-outlined" aria-hidden="true">
                  groups
                </span>

                <div>
                  <h3>Members</h3>
                  <p>
                    {members.length}{" "}
                    {members.length === 1 ? "person" : "people"} in this group
                  </p>
                </div>
              </div>

              {isAdmin && (
                <span className="group-settings-admin-status">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    verified
                  </span>
                  You are admin
                </span>
              )}
            </div>

            <div className="group-settings-member-list">
              {members.map((member) => {
                const memberId = String(member?._id || member || "");
                const memberName = member?.name || "Teammate";
                const memberEmail = member?.email || "";
                const memberPic = member?.pic || "";

                const memberIsAdmin = memberId === adminId;
                const memberIsCurrentUser = memberId === currentUserId;
                const isRemoving = processingMemberId === memberId;

                return (
                  <article
                    key={memberId}
                    className={`group-settings-member-item ${memberIsCurrentUser
                        ? "group-settings-member-item--current"
                        : ""
                      }`}
                  >
                    <div className="group-settings-member-info">
                      <div className="group-settings-avatar-wrap">
                        {memberPic && !imageErrors[memberId] ? (
                          <img
                            src={memberPic}
                            alt={memberName}
                            className="group-settings-avatar"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImageErrors((prev) => ({
                                ...prev,
                                [memberId]: true,
                              }))
                            }
                          />
                        ) : (
                          <div className="group-settings-avatar-placeholder">
                            {getInitials(memberName)}
                          </div>
                        )}

                        {memberIsAdmin && (
                          <span
                            className="group-settings-avatar-admin"
                            title="Group administrator"
                          >
                            <span
                              className="material-symbols-outlined"
                              aria-hidden="true"
                            >
                              star
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="group-settings-member-copy">
                        <div className="group-settings-member-name-row">
                          <strong>{memberName}</strong>

                          {memberIsCurrentUser && (
                            <span className="group-settings-you-badge">
                              You
                            </span>
                          )}
                        </div>

                        <span title={memberEmail}>
                          {memberEmail || "No email available"}
                        </span>
                      </div>
                    </div>

                    <div className="group-settings-member-actions">
                      {memberIsAdmin && (
                        <span className="group-settings-role-badge">
                          Admin
                        </span>
                      )}

                      {isAdmin &&
                        !memberIsCurrentUser &&
                        !memberIsAdmin && (
                          <button
                            type="button"
                            className="group-settings-remove-btn"
                            title={`Remove ${memberName}`}
                            aria-label={`Remove ${memberName} from group`}
                            disabled={isUpdating}
                            onClick={() => handleRemoveMember(memberId)}
                          >
                            {isRemoving ? (
                              <span
                                className="material-symbols-outlined group-settings-spinner"
                                aria-hidden="true"
                              >
                                progress_activity
                              </span>
                            ) : (
                              <span
                                className="material-symbols-outlined"
                                aria-hidden="true"
                              >
                                person_remove
                              </span>
                            )}
                          </button>
                        )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="group-settings-danger-zone">
            <div className="group-settings-danger-zone__copy">
              <div className="group-settings-danger-zone__icon">
                <span className="material-symbols-outlined" aria-hidden="true">
                  logout
                </span>
              </div>

              <div>
                <h3>Leave this group</h3>
                <p>
                  You will stop receiving new messages from this conversation.
                </p>
              </div>
            </div>

            <button
              type="button"
              className="group-settings-leave-btn"
              disabled={isUpdating}
              onClick={handleLeave}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                logout
              </span>
              Leave group
            </button>
          </section>
        </div>
      </section>
    </div>
  );
}
