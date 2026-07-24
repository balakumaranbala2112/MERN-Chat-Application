import { useEffect, useState } from "react";

import { accessDirectChat, getMyChats } from "../../api/chatApi";

import { searchUsers } from "../../api/userApi";

import { useAuth } from "../../context/AuthContext";

import { getChatSubtitle, getChatTitle } from "./chat.utils";

function ChatPage() {
  const { user, logout } = useAuth();

  const [chats, setChats] = useState([]);

  const [selectedChat, setSelectedChat] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");

  const [searchResults, setSearchResults] = useState([]);

  const [isLoadingChats, setIsLoadingChats] = useState(true);

  const [isSearching, setIsSearching] = useState(false);

  const [accessingUserId, setAccessingUserId] = useState(null);

  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;

    async function loadChats() {
      try {
        setError("");

        const loadedChats = await getMyChats();

        if (!isActive) {
          return;
        }

        setChats(loadedChats);

        setSelectedChat(loadedChats[0] || null);
      } catch (requestError) {
        if (!isActive) {
          return;
        }

        setError(
          requestError.response?.data?.message || "Could not load chats",
        );
      } finally {
        if (isActive) {
          setIsLoadingChats(false);
        }
      }
    }

    loadChats();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    const normalizedSearch = searchTerm.trim();

    if (normalizedSearch.length < 2) {
      setSearchResults([]);
      setIsSearching(false);

      return undefined;
    }

    let isActive = true;

    const timerId = setTimeout(async () => {
      try {
        setIsSearching(true);
        setError("");

        const users = await searchUsers(normalizedSearch);

        if (!isActive) {
          return;
        }

        setSearchResults(users);
      } catch (requestError) {
        if (!isActive) {
          return;
        }

        setSearchResults([]);

        setError(
          requestError.response?.data?.message || "Could not search users",
        );
      } finally {
        if (isActive) {
          setIsSearching(false);
        }
      }
    }, 350);

    return () => {
      isActive = false;
      clearTimeout(timerId);
    };
  }, [searchTerm]);

  async function handleAccessDirectChat(targetUserId) {
    try {
      setAccessingUserId(targetUserId);
      setError("");

      const result = await accessDirectChat(targetUserId);

      const accessedChat = result.chat;

      setChats((currentChats) => {
        const existingIndex = currentChats.findIndex((chat) => {
          return chat._id === accessedChat._id;
        });

        if (existingIndex === -1) {
          return [accessedChat, ...currentChats];
        }

        const updatedChats = [...currentChats];

        updatedChats[existingIndex] = accessedChat;

        return updatedChats;
      });

      setSelectedChat(accessedChat);

      setSearchTerm("");
      setSearchResults([]);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Could not access direct chat",
      );
    } finally {
      setAccessingUserId(null);
    }
  }

  return (
    <main className="chat-page">
      <aside className="chat-sidebar">
        <header className="sidebar-header">
          <div>
            <p className="eyebrow">Signed in as</p>

            <h1 className="sidebar-title">{user.name}</h1>

            <p className="sidebar-email">{user.email}</p>
          </div>

          <button type="button" className="logout-button" onClick={logout}>
            Logout
          </button>
        </header>

        <section className="user-search">
          <label htmlFor="user-search">Find a user</label>

          <input
            id="user-search"
            type="search"
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value);
            }}
            placeholder="Search name or email"
            autoComplete="off"
          />

          {searchTerm.trim().length > 0 && searchTerm.trim().length < 2 && (
            <p className="search-hint">Enter at least 2 characters.</p>
          )}

          {isSearching && <p className="search-hint">Searching users...</p>}

          {searchResults.length > 0 && (
            <div className="search-results">
              {searchResults.map((searchUser) => {
                const isAccessing = accessingUserId === searchUser._id;

                return (
                  <button
                    key={searchUser._id}
                    type="button"
                    className="search-result"
                    disabled={isAccessing}
                    onClick={() => {
                      handleAccessDirectChat(searchUser._id);
                    }}
                  >
                    <span className="avatar">
                      {searchUser.name.charAt(0).toUpperCase()}
                    </span>

                    <span className="search-result__text">
                      <strong>{searchUser.name}</strong>

                      <small>{searchUser.email}</small>
                    </span>

                    <span className="search-result__action">
                      {isAccessing ? "Opening..." : "Chat"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {!isSearching &&
            searchTerm.trim().length >= 2 &&
            searchResults.length === 0 && (
              <p className="search-hint">No matching users found.</p>
            )}
        </section>

        <section className="chat-list-section">
          <div className="section-heading">
            <h2>Chats</h2>

            <span>{chats.length}</span>
          </div>

          {isLoadingChats && <p className="empty-message">Loading chats...</p>}

          {!isLoadingChats && chats.length === 0 && (
            <p className="empty-message">
              Search for another user to start your first chat.
            </p>
          )}

          <div className="chat-list">
            {chats.map((chat) => {
              const title = getChatTitle(chat, user._id);

              const isSelected = selectedChat?._id === chat._id;

              return (
                <button
                  key={chat._id}
                  type="button"
                  className={
                    isSelected
                      ? "chat-list-item chat-list-item--selected"
                      : "chat-list-item"
                  }
                  onClick={() => {
                    setSelectedChat(chat);
                  }}
                >
                  <span className="avatar">
                    {title.charAt(0).toUpperCase()}
                  </span>

                  <span className="chat-list-item__text">
                    <strong>{title}</strong>

                    <small>{getChatSubtitle(chat)}</small>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </aside>

      <section className="chat-workspace">
        {error && <div className="page-error">{error}</div>}

        {!selectedChat && (
          <div className="chat-placeholder">
            <p className="eyebrow">Stage 4</p>

            <h2>Select a conversation</h2>

            <p>
              Search for another registered user and create your first
              one-to-one chat.
            </p>
          </div>
        )}

        {selectedChat && (
          <div className="selected-chat">
            <header className="selected-chat__header">
              <div>
                <p className="eyebrow">Direct conversation</p>

                <h2>{getChatTitle(selectedChat, user._id)}</h2>
              </div>

              <span className="chat-id">{selectedChat._id}</span>
            </header>

            <div className="selected-chat__body">
              <div className="stage-message">
                <h3>Direct chat created</h3>

                <p>This conversation now exists permanently in MongoDB.</p>

                <p>
                  Message history and real-time communication will be added in
                  later stages.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default ChatPage;
