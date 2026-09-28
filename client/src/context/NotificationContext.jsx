import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useAuth } from "./AuthContext";

import { useSocket } from "./SocketContext";

import { SOCKET_EVENTS } from "../socket/socket.events";

const NotificationContext = createContext(null);

const SOUND_PREFERENCE_KEY = "talkative_notification_sound";

const DEFAULT_DOCUMENT_TITLE = "Talkative";

function normalizeId(value) {
  if (!value) {
    return "";
  }

  if (typeof value === "object" && value._id) {
    return String(value._id);
  }

  return String(value);
}

function getUnreadStorageKey(userId) {
  return `talkative_unread:` + String(userId);
}

function sanitizeUnreadState(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const sanitized = {};

  for (const [chatId, entry] of Object.entries(value)) {
    const count = Number(entry?.count);

    if (!chatId || !Number.isInteger(count) || count < 1) {
      continue;
    }

    sanitized[chatId] = {
      count,

      lastMessageKey: String(entry.lastMessageKey || ""),

      updatedAt: String(entry.updatedAt || ""),
    };
  }

  return sanitized;
}

function readUnreadState(storageKey) {
  if (!storageKey) {
    return {};
  }

  try {
    const storedValue = localStorage.getItem(storageKey);

    if (!storedValue) {
      return {};
    }

    return sanitizeUnreadState(JSON.parse(storedValue));
  } catch {
    return {};
  }
}

function createMessageKey(message) {
  const permanentId = normalizeId(message?._id);

  if (permanentId) {
    return permanentId;
  }

  return [
    normalizeId(message?.sender),

    String(message?.clientMessageId || ""),
  ].join(":");
}

function getAudioContextClass() {
  return window.AudioContext || window.webkitAudioContext || null;
}

function playNote({ audioContext, frequency, startOffset, duration, volume }) {
  const startTime = audioContext.currentTime + startOffset;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(gain);

  gain.connect(audioContext.destination);

  oscillator.start(startTime);
  oscillator.stop(startTime + duration);
}

function playNotificationChime(audioContext, volume = 0.07) {
  playNote({
    audioContext,
    frequency: 660,
    startOffset: 0,
    duration: 0.16,
    volume,
  });

  playNote({
    audioContext,
    frequency: 880,
    startOffset: 0.11,
    duration: 0.2,
    volume,
  });
}

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const { socket } = useSocket();

  const activeChatIdRef = useRef("");
  const documentVisibleRef = useRef(document.visibilityState === "visible");
  const audioContextRef = useRef(null);
  const toastTimerRef = useRef(null);

  const [unreadByChat, setUnreadByChat] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [toast, setToast] = useState(null);
  const [requestedChatId, setRequestedChatId] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(() => {
    return localStorage.getItem(SOUND_PREFERENCE_KEY) === "true";
  });
  const [soundReady, setSoundReady] = useState(false);
  const [desktopPermission, setDesktopPermission] = useState(() => {
    if (!("Notification" in window)) {
      return "unsupported";
    }

    return Notification.permission;
  });

  const unreadStorageKey = useMemo(() => {
    if (!user?._id) {
      return "";
    }
    return getUnreadStorageKey(user._id);
  }, [user && user?._id]);

  const persistUnread = useCallback(
    (nextUnread) => {
      if (!unreadStorageKey) {
        return;
      }

      localStorage.setItem(
        unreadStorageKey,

        JSON.stringify(nextUnread),
      );
    },
    [unreadStorageKey],
  );

  const updateUnread = useCallback(
    (updater) => {
      setUnreadByChat((currentUnread) => {
        const nextUnread = updater(currentUnread);

        persistUnread(nextUnread);

        return nextUnread;
      });
    },
    [persistUnread],
  );

  const markChatRead = useCallback(
    (chatId) => {
      const normalizedChatId = normalizeId(chatId);

      if (!normalizedChatId) {
        return;
      }

      updateUnread((currentUnread) => {
        if (!currentUnread[normalizedChatId]) {
          return currentUnread;
        }

        const nextUnread = {
          ...currentUnread,
        };

        delete nextUnread[normalizedChatId];

        return nextUnread;
      });
    },
    [updateUnread],
  );

  const markAllRead = useCallback(() => {
    updateUnread(() => {
      return {};
    });
    setNotifications((prev) =>
      prev.map((n) => ({
        ...n,
        read: true,
      })),
    );
  }, [updateUnread]);

  const markNotificationRead = useCallback((notificationId) => {
    setNotifications((prev) =>
      prev.map((n) => {
        if (n.id === notificationId) {
          return { ...n, read: true };
        }
        return n;
      }),
    );
  }, []);

  const incrementUnread = useCallback(
    (message) => {
      const chatId = normalizeId(message?.chat);
      const messageKey = createMessageKey(message);

      if (!chatId || !messageKey) {
        return;
      }

      updateUnread((currentUnread) => {
        const currentEntry = currentUnread[chatId];

        if (currentEntry?.lastMessageKey === messageKey) {
          return currentUnread;
        }

        return {
          ...currentUnread,

          [chatId]: {
            count: (currentEntry?.count || 0) + 1,

            lastMessageKey: messageKey,

            updatedAt: new Date().toISOString(),
          },
        };
      });
    },
    [updateUnread],
  );

  const getUnreadCount = useCallback(
    (chatId) => {
      const normalizedChatId = normalizeId(chatId);

      return unreadByChat[normalizedChatId]?.count || 0;
    },
    [unreadByChat],
  );

  const totalUnread = useMemo(() => {
    return Object.values(unreadByChat).reduce((total, entry) => {
      return total + Number(entry.count || 0);
    }, 0);
  }, [unreadByChat]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);

      toastTimerRef.current = null;
    }

    setToast(null);
  }, []);

  const showToast = useCallback(
    (message) => {
      dismissToast();

      const nextToast = {
        id: createMessageKey(message),

        chatId: normalizeId(message.chat),

        senderName: message.sender?.name || "New message",

        content: String(message.content || ""),

        createdAt: message.createdAt || new Date().toISOString(),
      };

      setToast(nextToast);

      toastTimerRef.current = setTimeout(() => {
        setToast(null);

        toastTimerRef.current = null;
      }, 5000);
    },
    [dismissToast],
  );

  const ensureAudioReady = useCallback(async ({ preview = false } = {}) => {
    const AudioContextClass = getAudioContextClass();

    if (!AudioContextClass) {
      setSoundReady(false);

      return false;
    }

    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContextClass();
    }

    const audioContext = audioContextRef.current;

    if (audioContext.state === "suspended") {
      try {
        await audioContext.resume();
      } catch {
        // Suppress browser autoplay policy warning until user gesture
      }
    }

    const ready = audioContext.state === "running";

    setSoundReady(ready);

    if (ready && preview) {
      playNotificationChime(audioContext, 0.035);
    }

    return ready;
  }, []);

  const enableSound = useCallback(async () => {
    setSoundEnabled(true);

    localStorage.setItem(SOUND_PREFERENCE_KEY, "true");

    try {
      await ensureAudioReady({
        preview: true,
      });
    } catch {
      setSoundReady(false);
    }
  }, [ensureAudioReady]);

  const disableSound = useCallback(() => {
    setSoundEnabled(false);

    setSoundReady(false);

    localStorage.setItem(SOUND_PREFERENCE_KEY, "false");
  }, []);

  const playSound = useCallback(() => {
    if (!soundEnabled) {
      return;
    }

    const audioContext = audioContextRef.current;

    if (!audioContext || audioContext.state !== "running") {
      setSoundReady(false);

      return;
    }

    playNotificationChime(audioContext);
  }, [soundEnabled]);

  const requestDesktopPermission = useCallback(async () => {
    if (!("Notification" in window)) {
      setDesktopPermission("unsupported");

      return "unsupported";
    }

    try {
      const permission = await Notification.requestPermission();

      setDesktopPermission(permission);

      return permission;
    } catch {
      setDesktopPermission(Notification.permission);

      return Notification.permission;
    }
  }, []);

  const showDesktopNotification = useCallback((message) => {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      return;
    }

    const chatId = normalizeId(message.chat);

    try {
      const notification = new Notification(
        message.sender?.name || "New message",
        {
          body: String(message.content || "").slice(0, 140),

          tag: `talkative-chat-${chatId}`,
        },
      );

      notification.onclick = () => {
        window.focus();

        setRequestedChatId(chatId);

        notification.close();
      };
    } catch (error) {
      console.error("Desktop notification failed:", error);
    }
  }, []);

  const setActiveChatId = useCallback(
    (chatId) => {
      const normalizedChatId = normalizeId(chatId);

      activeChatIdRef.current = normalizedChatId;

      if (normalizedChatId && documentVisibleRef.current) {
        markChatRead(normalizedChatId);
      }
    },
    [markChatRead],
  );

  const clearRequestedChat = useCallback(() => {
    setRequestedChatId("");
  }, []);

  /* Effect 1: load/reset unread state when user changes */
  useEffect(() => {
    if (!user?._id) {
      setUnreadByChat({});
      setNotifications([]);
      dismissToast();
      setRequestedChatId("");
      return;
    }

    setUnreadByChat(readUnreadState(unreadStorageKey));
  }, [user?._id, unreadStorageKey, dismissToast]);

  /* Effect 2: synchronize localStorage across browser tabs */
  useEffect(() => {
    function handleStorage(event) {
      if (event.key === unreadStorageKey) {
        if (!event.newValue) {
          setUnreadByChat({});

          return;
        }

        try {
          setUnreadByChat(sanitizeUnreadState(JSON.parse(event.newValue)));
        } catch {
          setUnreadByChat({});
        }
      }

      if (event.key === SOUND_PREFERENCE_KEY) {
        setSoundEnabled(event.newValue === "true");
      }
    }

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, [unreadStorageKey]);

  /* Effect 3: track tab visibility */
  useEffect(() => {
    function handleVisibilityChange() {
      const visible = document.visibilityState === "visible";

      documentVisibleRef.current = visible;

      if (visible && activeChatIdRef.current) {
        markChatRead(activeChatIdRef.current);
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [markChatRead]);

  /* Effect 4: update browser-tab title */
  useEffect(() => {
    const baseTitle = document.title || DEFAULT_DOCUMENT_TITLE;

    document.title =
      totalUnread > 0
        ? `(${totalUnread}) ${DEFAULT_DOCUMENT_TITLE}`
        : DEFAULT_DOCUMENT_TITLE;

    return () => {
      document.title = baseTitle;
    };
  }, [totalUnread]);

  /* Effect 5: unlock audio after user interaction */
  useEffect(() => {
    if (!soundEnabled || soundReady) {
      return undefined;
    }

    async function unlockSound() {
      try {
        await ensureAudioReady();
      } catch {
        setSoundReady(false);
      }
    }

    window.addEventListener("pointerdown", unlockSound, {
      once: true,
    });

    window.addEventListener("keydown", unlockSound, {
      once: true,
    });

    return () => {
      window.removeEventListener("pointerdown", unlockSound);
      window.removeEventListener("keydown", unlockSound);
    };
  }, [soundEnabled, soundReady, ensureAudioReady]);

  /* Effect 6: listen for Socket.IO notifications */
  useEffect(() => {
    if (!socket || !user?._id) {
      return undefined;
    }

    function handleNotificationNew(payload) {
      const message = payload?.message;

      if (!message) {
        return;
      }

      const senderId = normalizeId(message.sender);

      if (senderId === String(user._id)) {
        return;
      }

      const chatId = normalizeId(message.chat);

      if (!chatId) {
        return;
      }

      const activeAndVisible =
        activeChatIdRef.current === chatId && documentVisibleRef.current;

      if (activeAndVisible) {
        markChatRead(chatId);

        return;
      }

      incrementUnread(message);

      setNotifications((prev) =>
        [
          {
            id: createMessageKey(message),
            messageId: message._id,
            chatId,
            senderId,
            senderName: message.sender?.name || "Teammate",
            content: String(message.content || ""),
            createdAt: message.createdAt || new Date().toISOString(),
            read: false,
          },
          ...prev,
        ].slice(0, 50),
      );

      showToast(message);

      playSound();

      if (!documentVisibleRef.current) {
        showDesktopNotification(message);
      }
    }

    socket.on(SOCKET_EVENTS.NOTIFICATION_NEW, handleNotificationNew);

    return () => {
      socket.off(SOCKET_EVENTS.NOTIFICATION_NEW, handleNotificationNew);
    };
  }, [
    socket,
    user?._id,
    markChatRead,
    incrementUnread,
    showToast,
    playSound,
    showDesktopNotification,
  ]);

  /* Effect 7: final component cleanup */
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }

      audioContextRef.current?.close().catch(() => {});
    };
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadByChat,
      totalUnread,

      getUnreadCount,
      markChatRead,
      markAllRead,
      markNotificationRead,

      toast,
      dismissToast,

      requestedChatId,
      clearRequestedChat,

      setActiveChatId,

      soundEnabled,
      soundReady,
      enableSound,
      disableSound,

      desktopPermission,

      desktopSupported: "Notification" in window,

      requestDesktopPermission,
    }),
    [
      notifications,
      unreadByChat,
      totalUnread,
      getUnreadCount,
      markChatRead,
      markAllRead,
      markNotificationRead,
      toast,
      dismissToast,
      requestedChatId,
      clearRequestedChat,
      setActiveChatId,
      soundEnabled,
      soundReady,
      enableSound,
      disableSound,
      desktopPermission,
      requestDesktopPermission,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used inside NotificationProvider",
    );
  }

  return context;
}
