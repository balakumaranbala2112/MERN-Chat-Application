import apiClient from "./apiClient";

export async function getMyChats() {
  const response = await apiClient.get("/chats");

  return response.data.chats;
}

export async function accessDirectChat(userId) {
  const response = await apiClient.post("/chats/direct", {
    userId,
  });

  return {
    chat: response.data.chat,
    created: response.data.created,
  };
}

export async function createGroup({ chatName, userIds }) {
  const response = await apiClient.post("/chats/group", {
    chatName,
    userIds,
  });

  return response.data.chat;
}

export async function renameGroup(chatId, chatName) {
  const response = await apiClient.patch(`/chats/group/${chatId}/name`, {
    chatName,
  });

  return response.data.chat;
}

export async function addGroupMember(chatId, userId) {
  const response = await apiClient.post(`/chats/group/${chatId}/members`, {
    userId,
  });

  return response.data.chat;
}

export async function removeGroupMember(chatId, userId) {
  const response = await apiClient.delete(
    `/chats/group/${chatId}/members/${userId}`,
  );

  return response.data.chat;
}

export async function leaveGroup(chatId) {
  const response = await apiClient.post(`/chats/group/${chatId}/leave`);

  return {
    chat: response.data.chat,

    adminReassigned: response.data.adminReassigned,

    newAdminId: response.data.newAdminId,
  };
}
