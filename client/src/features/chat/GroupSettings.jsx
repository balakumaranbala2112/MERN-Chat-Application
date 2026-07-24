import { useEffect, useState } from "react";

import {
  addGroupMember,
  leaveGroup,
  removeGroupMember,
  renameGroup,
} from "../../api/chatApi";

import { sameId } from "./chat.utils";

import UserSearchPicker from "./UserSearchPicker";

function GroupSettings({ chat, currentUserId, onChatUpdated, onLeft }) {
  const [groupName, setGroupName] = useState(chat.chatName);

  const [busyAction, setBusyAction] = useState("");

  const [error, setError] = useState("");

  useEffect(() => {
    setGroupName(chat.chatName);
    setError("");
    setBusyAction("");
  }, [chat._id, chat.chatName]);

  const currentUserIsAdmin = sameId(chat.groupAdmin, currentUserId);

  const memberIds = chat.users.map((member) => {
    return member._id;
  });

  async function handleRename(event) {
    event.preventDefault();

    setBusyAction("rename");
    setError("");

    try {
      const updatedChat = await renameGroup(chat._id, groupName);

      onChatUpdated(updatedChat);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Could not rename group",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleAddMember(user) {
    setBusyAction(`add:${user._id}`);
    setError("");

    try {
      const updatedChat = await addGroupMember(chat._id, user._id);

      onChatUpdated(updatedChat);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not add member");
    } finally {
      setBusyAction("");
    }
  }

  async function handleRemoveMember(member) {
    const confirmed = window.confirm(`Remove ${member.name} from this group?`);

    if (!confirmed) {
      return;
    }

    setBusyAction(`remove:${member._id}`);

    setError("");

    try {
      const updatedChat = await removeGroupMember(chat._id, member._id);

      onChatUpdated(updatedChat);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Could not remove member",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleLeave() {
    const confirmed = window.confirm("Leave this group?");

    if (!confirmed) {
      return;
    }

    setBusyAction("leave");
    setError("");

    try {
      await leaveGroup(chat._id);

      onLeft(chat._id);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not leave group");
    } finally {
      setBusyAction("");
    }
  }

  return (
    <div className="group-settings">
      <section className="group-settings__section">
        <div className="group-summary">
          <div>
            <p className="eyebrow">Group details</p>

            <h3>{chat.chatName}</h3>
          </div>

          <span className="member-count">{chat.users.length} members</span>
        </div>
      </section>

      {currentUserIsAdmin && (
        <section className="group-settings__section">
          <h4>Rename group</h4>

          <form className="inline-form" onSubmit={handleRename}>
            <input
              type="text"
              value={groupName}
              maxLength={80}
              onChange={(event) => {
                setGroupName(event.target.value);
              }}
            />

            <button
              type="submit"
              className="primary-button"
              disabled={busyAction === "rename" || groupName.trim().length < 3}
            >
              {busyAction === "rename" ? "Saving..." : "Save"}
            </button>
          </form>
        </section>
      )}

      {currentUserIsAdmin && (
        <section className="group-settings__section">
          <h4>Add member</h4>

          <UserSearchPicker
            excludedUserIds={memberIds}
            onSelect={handleAddMember}
            disabled={chat.users.length >= 50}
            placeholder={
              chat.users.length >= 50 ? "Group is full" : "Search another user"
            }
          />
        </section>
      )}

      <section className="group-settings__section">
        <h4>Members</h4>

        <div className="member-list">
          {chat.users.map((member) => {
            const isAdmin = sameId(member, chat.groupAdmin);

            const isCurrentUser = sameId(member, currentUserId);

            const isRemoving = busyAction === `remove:${member._id}`;

            return (
              <div key={member._id} className="member-row">
                <span className="avatar">
                  {member.name.charAt(0).toUpperCase()}
                </span>

                <span className="member-row__identity">
                  <strong>
                    {member.name}

                    {isCurrentUser ? " (You)" : ""}
                  </strong>

                  <small>{member.email}</small>
                </span>

                {isAdmin && <span className="admin-badge">Admin</span>}

                {currentUserIsAdmin && !isCurrentUser && (
                  <button
                    type="button"
                    className="danger-text-button"
                    disabled={isRemoving}
                    onClick={() => {
                      handleRemoveMember(member);
                    }}
                  >
                    {isRemoving ? "Removing..." : "Remove"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {!currentUserIsAdmin && (
        <section className="group-settings__section">
          <p className="field-hint">
            Only the group administrator can rename the group or manage members.
          </p>
        </section>
      )}

      {error && <p className="field-error">{error}</p>}

      <section className="group-settings__section">
        <button
          type="button"
          className="danger-button"
          disabled={busyAction === "leave"}
          onClick={handleLeave}
        >
          {busyAction === "leave" ? "Leaving..." : "Leave group"}
        </button>
      </section>
    </div>
  );
}

export default GroupSettings;
