import { useCallback, useEffect, useState } from "react";

import { accessDirectChat, getMyChats } from "../../api/chatApi";
import { searchUsers } from "../../api/userApi";

import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";

import ConnectionStatus from "../../components/ConnectionStatus";

import CreateGroupModal from "./CreateGroupModal";
import ChatWindow from "./ChatWindow";
import ChatListItem from "./ChatListItem";
import NotificationSettings from "../../components/NotificationSettings";
import NotificationToast from "../../components/NotificationToast";

import { useNotifications } from "../../context/NotificationContext";

import {
  getChatSubtitle,
  getChatTitle,
  sameId,
  upsertChatAtTop,
} from "./chat.utils";

import { SOCKET_EVENTS } from "../../socket/socket.events";

function ChatPage() {
  const { user, logout } = useAuth();

  const { socket, isConnected, isUserOnline } = useSocket();
  const {
    getUnreadCount,
    markChatRead,

    setActiveChatId,

    toast,
    dismissToast,

    requestedChatId,
    clearRequestedChat,
  } = useNotifications();

  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);

  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [accessingUserId, setAccessingUserId] = useState(null);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);

  const [error, setError] = useState("");

  /* Create one chat-selection function */
  const selectChat = useCallback(
    (chat) => {
      setSelectedChat(chat);

      if (chat?._id) {
        markChatRead(chat._id);
      }
    },
    [markChatRead],
  );

  /* Synchronize selected chat with NotificationContext */
  useEffect(() => {
    setActiveChatId(selectedChat?._id || "");

    return () => {
      setActiveChatId("");
    };
  }, [selectedChat?._id, setActiveChatId]);

  /* Handle desktop-notification clicks */
  useEffect(() => {
    if (!requestedChatId) {
      return;
    }

    const requestedChat = chats.find((chat) => {
      return chat._id === requestedChatId;
    });

    if (!requestedChat) {
      return;
    }

    selectChat(requestedChat);

    clearRequestedChat();
  }, [requestedChatId, chats, selectChat, clearRequestedChat]);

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

  function handleChatUpdated(chat) {
    setChats((currentChats) => {
      return upsertChatAtTop(currentChats, chat);
    });

    selectChat(chat);
  }

  function handleGroupLeft(chatId) {
    setChats((currentChats) => {
      return currentChats.filter((chat) => {
        return chat._id !== chatId;
      });
    });

    setSelectedChat((currentSelectedChat) => {
      if (currentSelectedChat?._id === chatId) {
        return null;
      }

      return currentSelectedChat;
    });
  }

  async function handleAccessDirectChat(targetUserId) {
    try {
      setAccessingUserId(targetUserId);
      setError("");

      const result = await accessDirectChat(targetUserId);

      handleChatUpdated(result.chat);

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

  const handleMessageConfirmed = useCallback((message) => {
    setChats((currentChats) => {
      const matchingChat = currentChats.find((chat) => {
        return sameId(chat, message.chat);
      });

      if (!matchingChat) {
        return currentChats;
      }

      const updatedChat = {
        ...matchingChat,

        latestMessage: message,

        updatedAt: message.createdAt,
      };

      return upsertChatAtTop(currentChats, updatedChat);
    });

    setSelectedChat((currentSelectedChat) => {
      if (!currentSelectedChat || !sameId(currentSelectedChat, message.chat)) {
        return currentSelectedChat;
      }

      return {
        ...currentSelectedChat,

        latestMessage: message,

        updatedAt: message.createdAt,
      };
    });
  }, []);

  useEffect(() => {
    if (!socket) {
      return undefined;
    }

    function handleIncomingMessage(payload) {
      const message = payload?.message;

      if (!message) {
        return;
      }

      handleMessageConfirmed(message);
    }

    socket.on(SOCKET_EVENTS.MESSAGE_NEW, handleIncomingMessage);

    return () => {
      socket.off(SOCKET_EVENTS.MESSAGE_NEW, handleIncomingMessage);
    };
  }, [socket, handleMessageConfirmed]);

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

        <ConnectionStatus />

        <NotificationSettings />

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
            autoComplete="on"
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
        </section>

        <section className="chat-list-section">
          <div className="section-heading">
            <h2>Chats</h2>

            <div className="section-heading__actions">
              <span>{chats.length}</span>

              <button
                type="button"
                className="new-group-button"
                onClick={() => {
                  setIsCreateGroupOpen(true);
                }}
              >
                New group
              </button>
            </div>
          </div>

          {isLoadingChats && <p className="empty-message">Loading chats...</p>}

          {!isLoadingChats && chats.length === 0 && (
            <p className="empty-message">
              Search for another user or create a group.
            </p>
          )}

          <div className="chat-list">
            {chats.map((chat) => {
              const isSelected = selectedChat?._id === chat._id;

              return (
                <ChatListItem
                  key={chat._id}
                  chat={chat}
                  currentUserId={user._id}
                  isSelected={isSelected}
                  isConnected={isConnected}
                  isUserOnline={isUserOnline}
                  unreadCount={getUnreadCount(chat._id)}
                  onSelect={() => {
                    selectChat(chat);
                  }}
                />
              );
            })}
          </div>
        </section>
      </aside>

      <section className="chat-workspace">
        {error && <div className="page-error">{error}</div>}

        {!selectedChat && (
          <div className="chat-placeholder">
            <p className="eyebrow">Stage 5</p>

            <h2>Select a conversation</h2>

            <p>Start a direct chat or create and manage a group.</p>
          </div>
        )}

        {selectedChat && (
          <ChatWindow
            chat={selectedChat}
            currentUser={user}
            onChatUpdated={handleChatUpdated}
            onGroupLeft={handleGroupLeft}
            onMessageConfirmed={handleMessageConfirmed}
          />
        )}
      </section>

      <CreateGroupModal
        isOpen={isCreateGroupOpen}
        onClose={() => {
          setIsCreateGroupOpen(false);
        }}
        onCreated={handleChatUpdated}
      />

      <NotificationToast
        notification={toast}
        onOpen={() => {
          if (!toast?.chatId) {
            dismissToast();

            return;
          }

          const targetChat = chats.find((chat) => {
            return chat._id === toast.chatId;
          });

          if (targetChat) {
            selectChat(targetChat);
          }

          dismissToast();
        }}
        onDismiss={dismissToast}
      />
    </main>
  );
}

export default ChatPage;
