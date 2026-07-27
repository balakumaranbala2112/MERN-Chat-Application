import { useEffect, useRef, useState } from "react";

import { getMessages } from "../../api/messageApi";

import { useSocket } from "../../context/SocketContext";

import { SOCKET_EVENTS } from "../../socket/socket.events";

import GroupSettings from "./GroupSettings";
import MessageComposer from "./MessageComposer";
import MessageList from "./MessageList";

import { getChatTitle, sameId } from "./chat.utils";

import {
  createOptimisticMessage,
  generateClientMessageId,
  mergeMessages,
  messagesMatch,
  upsertMessage,
} from "./message.utils";

import TypingIndicator from "./TypingIndicator";

import { useTypingIndicator } from "./useTypingIndicator";

import { getChatPresenceLabel } from "./presence.utils";

import { uploadAttachment } from "../../api/messageApi";

function ChatWindow({
  chat,
  currentUser,
  onChatUpdated,
  onGroupLeft,
  onMessageConfirmed,
}) {
  const { socket, isConnected, isUserOnline } = useSocket();

  const activeChatIdRef = useRef(chat._id);

  const [messages, setMessages] = useState([]);

  const [nextCursor, setNextCursor] = useState(null);

  const [hasMore, setHasMore] = useState(false);

  const [isLoading, setIsLoading] = useState(true);

  const [isLoadingOlder, setIsLoadingOlder] = useState(false);

  const [roomStatus, setRoomStatus] = useState("not-joined");

  const { typingUsers, noteTypingActivity, stopTyping } = useTypingIndicator({
    socket,

    enabled: isConnected && roomStatus === "joined",

    chatId: chat._id,

    currentUserId: currentUser._id,
  });

  const presenceLabel = getChatPresenceLabel({
    chat,

    currentUserId: currentUser._id,

    isConnected,

    isUserOnline,
  });

  const [error, setError] = useState("");

  const [showGroupSettings, setShowGroupSettings] = useState(false);

  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);

  const [attachmentUploadProgress, setAttachmentUploadProgress] = useState(0);

  useEffect(() => {
    if (showGroupSettings) {
      stopTyping();
    }
  }, [showGroupSettings, stopTyping]);

  useEffect(() => {
    activeChatIdRef.current = chat._id;

    setMessages([]);
    setNextCursor(null);
    setHasMore(false);
    setError("");
    setIsLoading(true);
    setShowGroupSettings(false);

    let isActive = true;

    async function loadInitialMessages() {
      try {
        const result = await getMessages(chat._id);

        if (!isActive) {
          return;
        }

        setMessages((currentMessages) => {
          return mergeMessages(result.messages, currentMessages);
        });

        setNextCursor(result.pagination.nextCursor);

        setHasMore(result.pagination.hasMore);
      } catch (requestError) {
        if (!isActive) {
          return;
        }

        setError(
          requestError.response?.data?.message || "Could not load messages",
        );
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    loadInitialMessages();

    return () => {
      isActive = false;
    };
  }, [chat._id]);

  useEffect(() => {
    if (!socket || !isConnected) {
      setRoomStatus("not-joined");

      return undefined;
    }

    let isActive = true;

    setRoomStatus("joining");

    socket.timeout(5000).emit(
      SOCKET_EVENTS.CHAT_JOIN,
      {
        chatId: chat._id,
      },
      (timeoutError, response) => {
        if (!isActive) {
          return;
        }

        if (timeoutError) {
          setRoomStatus("error");

          setError("Chat-room join acknowledgement timed out");

          return;
        }

        if (!response?.ok) {
          setRoomStatus("error");

          setError(response?.message || "Could not join chat room");

          return;
        }

        setRoomStatus("joined");
      },
    );

    return () => {
      isActive = false;

      socket.emit(SOCKET_EVENTS.CHAT_LEAVE, {
        chatId: chat._id,
      });
    };
  }, [socket, isConnected, chat._id]);

  useEffect(() => {
    if (!socket) {
      return undefined;
    }

    function handleNewMessage(payload) {
      const message = payload?.message;

      if (!message || !sameId(message.chat, chat._id)) {
        return;
      }

      setMessages((currentMessages) => {
        return upsertMessage(currentMessages, message);
      });
    }

    socket.on(SOCKET_EVENTS.MESSAGE_NEW, handleNewMessage);

    return () => {
      socket.off(SOCKET_EVENTS.MESSAGE_NEW, handleNewMessage);
    };
  }, [socket, chat._id]);

  async function loadOlderMessages() {
    if (!nextCursor || isLoadingOlder) {
      return;
    }

    setIsLoadingOlder(true);
    setError("");

    try {
      const result = await getMessages(chat._id, {
        cursor: nextCursor,
      });

      setMessages((currentMessages) => {
        return mergeMessages(result.messages, currentMessages);
      });

      setNextCursor(result.pagination.nextCursor);

      setHasMore(result.pagination.hasMore);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Could not load older messages",
      );
    } finally {
      setIsLoadingOlder(false);
    }
  }

  function markMessageFailed(clientMessageId, failureReason) {
    setMessages((currentMessages) => {
      return currentMessages.map((message) => {
        if (message.clientMessageId !== clientMessageId) {
          return message;
        }

        return {
          ...message,

          deliveryStatus: "failed",

          failureReason,
        };
      });
    });
  }

  function emitTextMessage({ content, clientMessageId, addOptimisticMessage }) {
    const chatId = chat._id;

    if (!socket || !isConnected) {
      markMessageFailed(clientMessageId, "Real-time connection is unavailable");

      return;
    }

    if (addOptimisticMessage) {
      const optimisticMessage = createOptimisticMessage({
        currentUser,
        chatId,
        content,
        clientMessageId,
      });

      setMessages((currentMessages) => {
        return upsertMessage(currentMessages, optimisticMessage);
      });
    } else {
      setMessages((currentMessages) => {
        return currentMessages.map((message) => {
          if (message.clientMessageId !== clientMessageId) {
            return message;
          }

          return {
            ...message,

            deliveryStatus: "sending",

            failureReason: "",
          };
        });
      });
    }

    socket.timeout(10000).emit(
      SOCKET_EVENTS.MESSAGE_SEND,

      {
        chatId,
        content,
        clientMessageId,
      },

      (timeoutError, response) => {
        if (timeoutError) {
          if (activeChatIdRef.current === chatId) {
            markMessageFailed(
              clientMessageId,

              "Server acknowledgement timed out. Retry safely using the same message ID.",
            );
          }

          return;
        }

        if (!response?.ok) {
          if (activeChatIdRef.current === chatId) {
            markMessageFailed(
              clientMessageId,

              response?.message || "Message could not be sent",
            );
          }

          return;
        }

        const savedMessage = response.message;

        if (activeChatIdRef.current === chatId) {
          setMessages((currentMessages) => {
            return upsertMessage(
              currentMessages,

              {
                ...savedMessage,

                deliveryStatus: "sent",

                failureReason: "",
              },
            );
          });
        }

        onMessageConfirmed(savedMessage);
      },
    );
  }

  function handleSend(content) {
    const clientMessageId = generateClientMessageId();

    emitTextMessage({
      content,
      clientMessageId,
      addOptimisticMessage: true,
    });
  }

  async function handleSendAttachment({ file, caption }) {
    if (isUploadingAttachment) {
      return;
    }

    const clientMessageId = generateClientMessageId();

    setIsUploadingAttachment(true);

    setAttachmentUploadProgress(0);

    setError("");

    try {
      const result = await uploadAttachment(
        chat._id,

        {
          file,

          caption,

          clientMessageId,

          onProgress(percentage) {
            setAttachmentUploadProgress(percentage);
          },
        },
      );

      setMessages((currentMessages) => {
        return upsertMessage(
          currentMessages,

          result.message,
        );
      });

      onMessageConfirmed(result.message);

      return result.message;
    } catch (requestError) {
      const message =
        requestError.response?.data?.message ||
        "Attachment could not be uploaded";

      setError(message);

      throw requestError;
    } finally {
      setIsUploadingAttachment(false);

      setAttachmentUploadProgress(0);
    }
  }

  function handleRetry(message) {
    emitTextMessage({
      content: message.content,

      clientMessageId: message.clientMessageId,

      addOptimisticMessage: false,
    });
  }

  return (
    <div className="selected-chat">
      <header className="selected-chat__header">
        <div>
          <p className="eyebrow">
            {chat.isGroupChat ? "Group conversation" : "Direct conversation"}
          </p>

          <h2>{getChatTitle(chat, currentUser._id)}</h2>

          <div className="chat-live-status">
            <small className="room-status">Room: {roomStatus}</small>

            <small
              className={
                presenceLabel === "Online"
                  ? "presence-label presence-label--online"
                  : "presence-label"
              }
            >
              {presenceLabel}
            </small>
          </div>
        </div>

        <div className="chat-header-actions">
          {chat.isGroupChat && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setShowGroupSettings((current) => !current);
              }}
            >
              {showGroupSettings ? "Back to messages" : "Group settings"}
            </button>
          )}
        </div>
      </header>

      {error && <div className="chat-error">{error}</div>}

      {showGroupSettings && chat.isGroupChat ? (
        <div className="group-settings-container">
          <GroupSettings
            chat={chat}
            currentUserId={currentUser._id}
            onChatUpdated={onChatUpdated}
            onLeft={onGroupLeft}
          />
        </div>
      ) : (
        <>
          <MessageList
            messages={messages}
            currentUserId={currentUser._id}
            hasMore={hasMore}
            isLoading={isLoading}
            isLoadingOlder={isLoadingOlder}
            onLoadOlder={loadOlderMessages}
            onRetry={handleRetry}
          />

          <TypingIndicator users={typingUsers} />

          <MessageComposer
            disabled={!isConnected}
            onSend={handleSend}
            onSendAttachment={handleSendAttachment}
            onTypingActivity={noteTypingActivity}
            onTypingStop={stopTyping}
            isUploadingAttachment={isUploadingAttachment}
            uploadProgress={attachmentUploadProgress}
          />
        </>
      )}
    </div>
  );
}

export default ChatWindow;
