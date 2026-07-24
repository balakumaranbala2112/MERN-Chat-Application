import { useState } from "react";

import { createGroup } from "../../api/chatApi";

import UserSearchPicker from "./UserSearchPicker";

function CreateGroupModal({ isOpen, onClose, onCreated }) {
  const [chatName, setChatName] = useState("");

  const [selectedUsers, setSelectedUsers] = useState([]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [error, setError] = useState("");

  if (!isOpen) {
    return null;
  }

  function addSelectedUser(user) {
    setSelectedUsers((currentUsers) => {
      const alreadySelected = currentUsers.some((currentUser) => {
        return currentUser._id === user._id;
      });

      if (alreadySelected) {
        return currentUsers;
      }

      return [...currentUsers, user];
    });
  }

  function removeSelectedUser(userId) {
    setSelectedUsers((currentUsers) => {
      return currentUsers.filter((user) => {
        return user._id !== userId;
      });
    });
  }

  function resetAndClose() {
    setChatName("");
    setSelectedUsers([]);
    setError("");
    setIsSubmitting(false);

    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setIsSubmitting(true);

    try {
      const chat = await createGroup({
        chatName,

        userIds: selectedUsers.map((user) => user._id),
      });

      onCreated(chat);

      resetAndClose();
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Could not create group",
      );

      setIsSubmitting(false);
    }
  }

  const cannotSubmit =
    isSubmitting || chatName.trim().length < 3 || selectedUsers.length < 2;

  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-group-title"
      >
        <header className="modal-header">
          <div>
            <p className="eyebrow">New conversation</p>

            <h2 id="create-group-title">Create group</h2>
          </div>

          <button type="button" className="icon-button" onClick={resetAndClose}>
            ×
          </button>
        </header>

        <form className="group-form" onSubmit={handleSubmit}>
          <label>
            <span>Group name</span>

            <input
              type="text"
              value={chatName}
              maxLength={80}
              placeholder="MERN Developers"
              onChange={(event) => {
                setChatName(event.target.value);
              }}
            />
          </label>

          <div>
            <span className="field-label">Add at least 2 users</span>

            <UserSearchPicker
              excludedUserIds={selectedUsers.map((user) => user._id)}
              onSelect={addSelectedUser}
              placeholder="Search users to add"
            />
          </div>

          <div className="selected-members">
            {selectedUsers.map((user) => {
              return (
                <div key={user._id} className="member-chip">
                  <span>{user.name}</span>

                  <button
                    type="button"
                    onClick={() => {
                      removeSelectedUser(user._id);
                    }}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>

          <p className="field-hint">
            Total members after creation: {selectedUsers.length + 1}
          </p>

          {error && <p className="field-error">{error}</p>}

          <footer className="modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={resetAndClose}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="primary-button"
              disabled={cannotSubmit}
            >
              {isSubmitting ? "Creating..." : "Create group"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default CreateGroupModal;
