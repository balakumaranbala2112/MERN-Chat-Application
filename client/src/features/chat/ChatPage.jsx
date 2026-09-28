import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { accessDirectChat, getMyChats } from "../../api/chatApi";
import {
  getMessages,
  sendTextMessage as sendTextMessageApi,
} from "../../api/messageApi";
import { useAuth } from "../../context/AuthContext";
import { useNotifications } from "../../context/NotificationContext";
import { useSocket } from "../../context/SocketContext";
import { SOCKET_EVENTS } from "../../socket/socket.events";
import { sameId, upsertChatAtTop } from "./chat.utils";
import {
  createOptimisticMessage,
  generateClientMessageId,
  upsertMessage,
} from "./message.utils";
import { useTypingIndicator } from "./useTypingIndicator";

import ComingSoonModal from "../../components/ComingSoonModal";
import MobileBottomNavigation from "../../components/MobileBottomNavigation";
import CreateGroupModal from "./CreateGroupModal";
import GroupSettingsModal from "./GroupSettingsModal";
import MobileNotificationsPage from "./MobileNotificationsPage";
import MobileProfilePage from "./MobileProfilePage";
import NavRail from "./NavRail";
import NotificationsDrawer from "./NotificationsDrawer";
import UserProfileModal from "./UserProfileModal";
import UserSearchModal from "./UserSearchModal";
import ChatSidebar from "./ChatSidebar";
import ChatWindow from "./ChatWindow";

import "./ChatPage.css";

export default function ChatPage() {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const { chatId: urlChatId } = useParams();

  const {
    getUnreadCount,
    markChatRead,
    setActiveChatId: setNotificationActiveChatId,
    requestedChatId,
    clearRequestedChat,
  } = useNotifications();

  // Primary data state
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(urlChatId || null);
  const [messages, setMessages] = useState([]);
  const [isLoadingChats, setIsLoadingChats] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [activeTab, setActiveTab] = useState("chats");

  // Pagination states
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);

  // Drawer & Modal visibility
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [isGroupSettingsOpen, setIsGroupSettingsOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  // Coming Soon modal
  const [comingSoonConfig, setComingSoonConfig] = useState({
    isOpen: false,
    title: "",
    description: "",
    icon: "call",
  });

  const path = location.pathname;
  const isMobileConversationRoute = Boolean(
    urlChatId || (path.startsWith("/chats/") && path.length > 7),
  );
  const isMobileNotificationsRoute = path === "/notifications";
  const isMobileProfileRoute = path === "/profile";

  const activeChat = chats.find((c) => sameId(c._id, activeChatId)) || null;

  // Typing indicator hook
  const { typingUsers, noteTypingActivity, stopTyping } = useTypingIndicator({
    socket,
    enabled: Boolean(activeChatId && isConnected),
    chatId: activeChatId,
    currentUserId: user?._id,
  });

  // Sync activeChatId with urlChatId
  useEffect(() => {
    if (urlChatId && urlChatId !== activeChatId) {
      setActiveChatId(urlChatId);
    }
  }, [urlChatId, activeChatId]);

  // Synchronize desktop drawer/modal state when route is /notifications or /profile
  useEffect(() => {
    if (isMobileNotificationsRoute) {
      setIsNotificationsOpen(true);
    }
    if (isMobileProfileRoute) {
      setIsProfileOpen(true);
    }
  }, [isMobileNotificationsRoute, isMobileProfileRoute]);

  // Synchronize notification active chat ID & mark unread read
  useEffect(() => {
    if (activeChatId) {
      setNotificationActiveChatId(activeChatId);
      markChatRead(activeChatId);
    }
  }, [activeChatId, setNotificationActiveChatId, markChatRead]);

  // Handle desktop notification / toast click requests
  useEffect(() => {
    if (requestedChatId) {
      setActiveChatId(requestedChatId);
      navigate(`/chats/${requestedChatId}`);
      clearRequestedChat();
    }
  }, [requestedChatId, clearRequestedChat, navigate]);

  // Fetch initial chats
  useEffect(() => {
    async function loadChats() {
      try {
        setIsLoadingChats(true);
        const fetchedChats = await getMyChats();
        setChats(fetchedChats || []);
        if (
          fetchedChats &&
          fetchedChats.length > 0 &&
          !activeChatId &&
          !urlChatId
        ) {
          setActiveChatId(fetchedChats[0]._id);
        }
      } catch (err) {
        console.error("Failed to load chats:", err);
      } finally {
        setIsLoadingChats(false);
      }
    }
    loadChats();
  }, []);

  // Join room & fetch messages when active chat changes (with AbortController race condition protection)
  useEffect(() => {
    if (!activeChatId) {
      setMessages([]);
      setNextCursor(null);
      setHasMore(false);
      return;
    }

    const controller = new AbortController();
    setIsLoadingMessages(true);

    async function loadMessages() {
      try {
        const res = await getMessages(activeChatId, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setMessages(res.messages || []);
          setNextCursor(res.pagination?.nextCursor || null);
          setHasMore(res.pagination?.hasMore || false);
        }
      } catch (err) {
        if (err.name !== "CanceledError" && err.name !== "AbortError") {
          console.error("Failed to load messages:", err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingMessages(false);
        }
      }
    }
    loadMessages();

    if (socket && isConnected) {
      socket.emit(SOCKET_EVENTS.CHAT_JOIN, { chatId: activeChatId });
    }

    return () => {
      controller.abort();
      if (socket && isConnected) {
        socket.emit(SOCKET_EVENTS.CHAT_LEAVE, { chatId: activeChatId });
      }
    };
  }, [activeChatId, socket, isConnected]);

  const loadOlderMessages = useCallback(async () => {
    if (isLoadingOlder || !hasMore || !nextCursor || !activeChatId) {
      return;
    }

    setIsLoadingOlder(true);
    try {
      const res = await getMessages(activeChatId, { cursor: nextCursor });

      setMessages((prev) => {
        const newMsgs = res.messages || [];
        const merged = [...newMsgs, ...prev];
        const unique = [];
        const seen = new Set();
        for (const m of merged) {
          const key = m._id || m.clientMessageId;
          if (key && !seen.has(key)) {
            seen.add(key);
            unique.push(m);
          }
        }
        return unique;
      });
      setNextCursor(res.pagination?.nextCursor || null);
      setHasMore(res.pagination?.hasMore || false);
    } catch (err) {
      console.error("Failed to load older messages:", err);
    } finally {
      setIsLoadingOlder(false);
    }
  }, [isLoadingOlder, hasMore, nextCursor, activeChatId]);

  // Listen for socket real-time events
  const handleIncomingMessage = useCallback(
    (payload) => {
      const msg = payload?.message || payload;
      if (!msg) return;

      const targetChatId = msg.chat?._id || msg.chat;

      // Update active message list if current chat
      if (sameId(targetChatId, activeChatId)) {
        setMessages((prev) => upsertMessage(prev, msg));
      }

      // Update sidebar chat list & latestMessage
      setChats((prevChats) => {
        const matchingChat = prevChats.find((c) => sameId(c._id, targetChatId));

        if (!matchingChat) {
          getMyChats().then((fetched) => setChats(fetched || []));
          return prevChats;
        }

        const updatedChat = {
          ...matchingChat,
          latestMessage: msg,
          updatedAt: msg.createdAt || new Date().toISOString(),
          unreadCount: sameId(targetChatId, activeChatId)
            ? 0
            : (matchingChat.unreadCount || 0) + 1,
        };

        return upsertChatAtTop(prevChats, updatedChat);
      });
    },
    [activeChatId],
  );

  const handleChatCreated = useCallback((payload) => {
    const newChat = payload?.chat;
    if (!newChat) return;
    setChats((prev) => upsertChatAtTop(prev, newChat));
  }, []);

  const handleChatUpdated = useCallback((payload) => {
    const updatedChat = payload?.chat;
    if (!updatedChat) return;
    setChats((prev) =>
      prev.map((c) => (sameId(c._id, updatedChat._id) ? updatedChat : c)),
    );
  }, []);

  const handleChatRemoved = useCallback(
    (payload) => {
      const removedChatId = payload?.chat?._id || payload?.chatId;
      if (!removedChatId) return;
      setChats((prev) => prev.filter((c) => !sameId(c._id, removedChatId)));
      if (sameId(activeChatId, removedChatId)) {
        setActiveChatId(null);
        navigate("/chats");
      }
    },
    [activeChatId, navigate],
  );

  useEffect(() => {
    if (!socket) return;

    socket.on(SOCKET_EVENTS.MESSAGE_NEW, handleIncomingMessage);
    socket.on(SOCKET_EVENTS.CHAT_CREATED, handleChatCreated);
    socket.on(SOCKET_EVENTS.CHAT_UPDATED, handleChatUpdated);
    socket.on(SOCKET_EVENTS.CHAT_REMOVED, handleChatRemoved);

    return () => {
      socket.off(SOCKET_EVENTS.MESSAGE_NEW, handleIncomingMessage);
      socket.off(SOCKET_EVENTS.CHAT_CREATED, handleChatCreated);
      socket.off(SOCKET_EVENTS.CHAT_UPDATED, handleChatUpdated);
      socket.off(SOCKET_EVENTS.CHAT_REMOVED, handleChatRemoved);
    };
  }, [
    socket,
    handleIncomingMessage,
    handleChatCreated,
    handleChatUpdated,
    handleChatRemoved,
  ]);

  // Handle direct chat access (from user search)
  async function handleAccessDirectChat(targetUserId) {
    try {
      const res = await accessDirectChat(targetUserId);
      const targetChat = res.chat;
      if (targetChat) {
        setChats((prev) => upsertChatAtTop(prev, targetChat));
        setActiveChatId(targetChat._id);
        navigate(`/chats/${targetChat._id}`);
      }
    } catch (err) {
      console.error("Failed to access direct chat:", err);
    }
  }

  // Handle message sending with optimistic UI & fallback REST delivery
  async function handleSendMessage(data) {
    if (!activeChatId) return;

    if (data._id || data.attachment) {
      setMessages((prev) => upsertMessage(prev, data));
      setChats((prev) => {
        const match = prev.find((c) => sameId(c._id, activeChatId));
        if (!match) return prev;
        return upsertChatAtTop(prev, {
          ...match,
          latestMessage: data,
          updatedAt: new Date().toISOString(),
        });
      });
      return;
    }

    const clientMessageId = data.clientMessageId || generateClientMessageId();

    const optimisticMsg = createOptimisticMessage({
      currentUser: user,
      chatId: activeChatId,
      content: data.content,
      clientMessageId,
    });

    setMessages((prev) => upsertMessage(prev, optimisticMsg));

    if (socket && isConnected) {
      socket.timeout(5000).emit(
        SOCKET_EVENTS.MESSAGE_SEND,
        {
          chatId: activeChatId,
          content: data.content,
          clientMessageId,
        },
        async (err, response) => {
          if (!err && response?.ok && response?.message) {
            const savedMsg = response.message;
            setMessages((prev) => upsertMessage(prev, savedMsg));
            setChats((prev) => {
              const match = prev.find((c) => sameId(c._id, activeChatId));
              if (!match) return prev;
              return upsertChatAtTop(prev, {
                ...match,
                latestMessage: savedMsg,
                updatedAt: new Date().toISOString(),
              });
            });
          } else {
            try {
              const res = await sendTextMessageApi(activeChatId, {
                content: data.content,
                clientMessageId,
              });
              if (res.message) {
                setMessages((prev) => upsertMessage(prev, res.message));
                setChats((prev) => {
                  const match = prev.find((c) => sameId(c._id, activeChatId));
                  if (!match) return prev;
                  return upsertChatAtTop(prev, {
                    ...match,
                    latestMessage: res.message,
                    updatedAt: new Date().toISOString(),
                  });
                });
              }
            } catch (restErr) {
              console.error("REST send fallback failed:", restErr);
            }
          }
        },
      );
    } else {
      try {
        const res = await sendTextMessageApi(activeChatId, {
          content: data.content,
          clientMessageId,
        });
        if (res.message) {
          setMessages((prev) => upsertMessage(prev, res.message));
          setChats((prev) => {
            const match = prev.find((c) => sameId(c._id, activeChatId));
            if (!match) return prev;
            return upsertChatAtTop(prev, {
              ...match,
              latestMessage: res.message,
              updatedAt: new Date().toISOString(),
            });
          });
        }
      } catch (restErr) {
        console.error("REST send failed:", restErr);
      }
    }
  }

  function triggerComingSoon(config) {
    setComingSoonConfig({
      isOpen: true,
      title: config.title || "Feature Coming Soon",
      description:
        config.description ||
        "This feature is currently under active development.",
      icon: config.icon || "call",
    });
  }

  const totalUnreadCount = chats.reduce(
    (acc, c) => acc + getUnreadCount(c._id),
    0,
  );

  function handleSelectChat(id) {
    setActiveChatId(id);
    navigate(`/chats/${id}`);
  }

  return (
    <div
      className={`chat-page-layout ${
        isConnected ? "is-connected" : "is-disconnected"
      }`}
    >
      <div className="chat-page-background-grid" aria-hidden="true" />
      <div
        className="chat-page-background-orb chat-page-background-orb-left"
        aria-hidden="true"
      />
      <div
        className="chat-page-background-orb chat-page-background-orb-right"
        aria-hidden="true"
      />
      {/* 1. Desktop Nav Rail (Hidden on mobile <768px) */}
      <NavRail
        activeTab={activeTab}
        onOpenNotifications={() => setIsNotificationsOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onTabChange={(tab) => {
          setActiveTab(tab);
          if (tab === "notifications") setIsNotificationsOpen(true);
          if (tab === "settings") setIsProfileOpen(true);
        }}
        onTriggerComingSoon={triggerComingSoon}
        unreadCount={totalUnreadCount}
      />

      {/* 2. Responsive Content Container */}
      <div className="chat-page-main-wrap">
        <section className="chat-page-surface">
          {/* Mobile-Only Views: Notifications & Profile Screens (<768px) */}
          {isMobileNotificationsRoute && (
            <div className="chat-mobile-route md:hidden w-full">
              <MobileNotificationsPage onSelectChat={handleSelectChat} />
            </div>
          )}

          {isMobileProfileRoute && (
            <div className="chat-mobile-route md:hidden w-full">
              <MobileProfilePage />
            </div>
          )}

          {/* Primary Workspace: Always rendered for Desktop (>=768px) and Mobile Conversation/Chats routes */}
          <div
            className={`chat-workspace-split ${
              isMobileConversationRoute
                ? "mobile-show-chat"
                : "mobile-show-sidebar"
            } ${
              isMobileNotificationsRoute || isMobileProfileRoute
                ? "hidden md:flex"
                : ""
            }`}
          >
            <ChatSidebar
              activeChatId={activeChatId}
              chats={chats}
              isLoadingChats={isLoadingChats}
              onAccessDirectChat={handleAccessDirectChat}
              onOpenCreateGroup={() => setIsCreateGroupOpen(true)}
              onOpenNewChat={() => setIsSearchOpen(true)}
              onSelectChat={handleSelectChat}
            />

            <ChatWindow
              activeChat={activeChat}
              isLoadingMessages={isLoadingMessages}
              messages={messages}
              hasMore={hasMore}
              isLoadingOlder={isLoadingOlder}
              onLoadOlder={loadOlderMessages}
              onBackToSidebar={() => navigate("/chats")}
              onOpenGroupSettings={() => setIsGroupSettingsOpen(true)}
              onSendMessage={handleSendMessage}
              onTriggerComingSoon={triggerComingSoon}
              onTypingStart={() => noteTypingActivity(true)}
              onTypingStop={stopTyping}
              typingUsers={typingUsers}
            />
          </div>
        </section>
      </div>

      {/* 3. Mobile Bottom Navigation (Visible <768px, Hidden in active chat conversation) */}
      {!isMobileConversationRoute && (
        <MobileBottomNavigation
          activeTab={
            isMobileNotificationsRoute
              ? "notifications"
              : isMobileProfileRoute
                ? "profile"
                : "chats"
          }
          onTabChange={(tab) => {
            if (tab === "chats") navigate("/chats");
            if (tab === "notifications") navigate("/notifications");
            if (tab === "profile") navigate("/profile");
          }}
        />
      )}

      {/* Modals & Drawers */}
      <UserSearchModal
        isOpen={isSearchOpen}
        onChatCreated={(newChat) => {
          setChats((prev) => upsertChatAtTop(prev, newChat));
          setActiveChatId(newChat._id);
          navigate(`/chats/${newChat._id}`);
        }}
        onClose={() => setIsSearchOpen(false)}
      />

      <CreateGroupModal
        isOpen={isCreateGroupOpen}
        onClose={() => setIsCreateGroupOpen(false)}
        onGroupCreated={(newGroup) => {
          setChats((prev) => upsertChatAtTop(prev, newGroup));
          setActiveChatId(newGroup._id);
          navigate(`/chats/${newGroup._id}`);
        }}
      />

      <GroupSettingsModal
        activeChat={activeChat}
        isOpen={isGroupSettingsOpen}
        onClose={() => setIsGroupSettingsOpen(false)}
        onUpdateChat={(updated) => {
          setChats((prev) =>
            prev.map((c) => (sameId(c._id, updated._id) ? updated : c)),
          );
        }}
      />

      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
      />

      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />

      <ComingSoonModal
        description={comingSoonConfig.description}
        icon={comingSoonConfig.icon}
        isOpen={comingSoonConfig.isOpen}
        title={comingSoonConfig.title}
        onClose={() =>
          setComingSoonConfig((prev) => ({ ...prev, isOpen: false }))
        }
      />
    </div>
  );
}
