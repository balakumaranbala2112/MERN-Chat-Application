import { useCallback, useEffect, useRef, useState } from "react";

import { SOCKET_EVENTS } from "../../socket/socket.events";

import { sameId } from "./chat.utils";

const LOCAL_TYPING_IDLE_MS = 1400;

const REMOTE_TYPING_EXPIRY_MS = 5000;

function removeTypingUser(users, userId) {
  return users.filter((user) => {
    return !sameId(user, userId);
  });
}

export function useTypingIndicator({ socket, enabled, chatId, currentUserId }) {
  const localTypingRef = useRef(false);

  const localStopTimerRef = useRef(null);

  const remoteTimerMapRef = useRef(new Map());

  const [typingUsers, setTypingUsers] = useState([]);

  const clearLocalStopTimer = useCallback(() => {
    if (localStopTimerRef.current) {
      clearTimeout(localStopTimerRef.current);

      localStopTimerRef.current = null;
    }
  }, []);

  const stopTyping = useCallback(() => {
    clearLocalStopTimer();

    if (!localTypingRef.current) {
      return;
    }

    localTypingRef.current = false;

    if (socket?.connected) {
      socket.volatile.emit(SOCKET_EVENTS.TYPING_STOP, {
        chatId,
      });
    }
  }, [socket, chatId, clearLocalStopTimer]);

  const noteTypingActivity = useCallback(
    (content) => {
      const hasContent = Boolean(String(content || "").trim());

      if (!enabled || !socket?.connected) {
        return;
      }

      if (!hasContent) {
        stopTyping();

        return;
      }

      if (!localTypingRef.current) {
        localTypingRef.current = true;

        socket.volatile.emit(SOCKET_EVENTS.TYPING_START, {
          chatId,
        });
      }

      clearLocalStopTimer();

      localStopTimerRef.current = setTimeout(() => {
        stopTyping();
      }, LOCAL_TYPING_IDLE_MS);
    },
    [enabled, socket, chatId, stopTyping, clearLocalStopTimer],
  );

  useEffect(() => {
    if (enabled) {
      return;
    }

    clearLocalStopTimer();

    localTypingRef.current = false;
  }, [enabled, clearLocalStopTimer]);

  useEffect(() => {
    if (!socket) {
      return undefined;
    }

    function clearRemoteTimer(userId) {
      const normalizedUserId = String(userId);

      const timerId = remoteTimerMapRef.current.get(normalizedUserId);

      if (timerId) {
        clearTimeout(timerId);

        remoteTimerMapRef.current.delete(normalizedUserId);
      }
    }

    function removeRemoteUser(userId) {
      clearRemoteTimer(userId);

      setTypingUsers((currentUsers) => {
        return removeTypingUser(currentUsers, userId);
      });
    }

    function scheduleRemoteExpiry(userId) {
      clearRemoteTimer(userId);

      const timerId = setTimeout(() => {
        removeRemoteUser(userId);
      }, REMOTE_TYPING_EXPIRY_MS);

      remoteTimerMapRef.current.set(String(userId), timerId);
    }

    function handleTypingStarted(payload) {
      const remoteUser = payload?.user;

      if (
        !sameId(payload?.chatId, chatId) ||
        !remoteUser ||
        sameId(remoteUser, currentUserId)
      ) {
        return;
      }

      setTypingUsers((currentUsers) => {
        const existingIndex = currentUsers.findIndex((user) => {
          return sameId(user, remoteUser);
        });

        if (existingIndex === -1) {
          return [...currentUsers, remoteUser];
        }

        const nextUsers = [...currentUsers];

        nextUsers[existingIndex] = remoteUser;

        return nextUsers;
      });

      scheduleRemoteExpiry(remoteUser._id);
    }

    function handleTypingStopped(payload) {
      if (!sameId(payload?.chatId, chatId)) {
        return;
      }

      const remoteUserId = payload?.userId;

      if (!remoteUserId) {
        return;
      }

      removeRemoteUser(remoteUserId);
    }

    socket.on(SOCKET_EVENTS.TYPING_STARTED, handleTypingStarted);

    socket.on(SOCKET_EVENTS.TYPING_STOPPED, handleTypingStopped);

    return () => {
      socket.off(SOCKET_EVENTS.TYPING_STARTED, handleTypingStarted);

      socket.off(SOCKET_EVENTS.TYPING_STOPPED, handleTypingStopped);

      for (const timerId of remoteTimerMapRef.current.values()) {
        clearTimeout(timerId);
      }

      remoteTimerMapRef.current.clear();
    };
  }, [socket, chatId, currentUserId]);

  useEffect(() => {
    setTypingUsers([]);
  }, [chatId]);

  useEffect(() => {
    return () => {
      stopTyping();
    };
  }, [stopTyping]);

  return {
    typingUsers,
    noteTypingActivity,
    stopTyping,
  };
}
