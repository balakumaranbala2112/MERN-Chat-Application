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
