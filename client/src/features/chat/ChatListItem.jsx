import {
  getChatSubtitle,
  getChatTitle,
  getDirectChatPartner,
} from "./chat.utils";

import { getOnlineMemberCount } from "./presence.utils";

function ChatListItem({
  chat,
  currentUserId,
  isSelected,
  isConnected,
  isUserOnline,
  unreadCount,
  onSelect,
}) {
  const title = getChatTitle(chat, currentUserId);

  const directPartner = getDirectChatPartner(chat, currentUserId);

  const directPartnerIsOnline = directPartner
    ? isUserOnline(directPartner._id)
    : false;

  const groupOnlineCount = chat.isGroupChat
    ? getOnlineMemberCount({
        chat,
        currentUserId,
        isConnected,
        isUserOnline,
      })
    : 0;

  return (
    <button
      type="button"
      className={
        isSelected
          ? "chat-list-item chat-list-item--selected"
          : "chat-list-item"
      }
      onClick={onSelect}
    >
      <span className="avatar-wrapper">
        <span className="avatar">{title.charAt(0).toUpperCase()}</span>

        {!chat.isGroupChat && (
          <span
            className={
              directPartnerIsOnline
                ? "presence-dot presence-dot--online"
                : "presence-dot"
            }
            aria-label={directPartnerIsOnline ? "Online" : "Offline"}
          />
        )}
      </span>

      <span className="chat-list-item__text">
        <strong>{title}</strong>

        <small>{getChatSubtitle(chat)}</small>

        {chat.isGroupChat && (
          <span className="chat-presence-summary">
            {groupOnlineCount} online
          </span>
        )}
      </span>

      {unreadCount > 0 && (
        <span className="unread-badge">
          {unreadCount > 99 ? "99+" : unreadCount}
        </span>
      )}
    </button>
  );
}

export default ChatListItem;
