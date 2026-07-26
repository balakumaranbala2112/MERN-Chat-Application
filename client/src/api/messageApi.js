import apiClient from "./apiClient";

export async function getMessages(chatId, { cursor = null, limit = 30 } = {}) {
  const params = {
    limit,
  };

  if (cursor) {
    params.cursor = cursor;
  }

  const response = await apiClient.get(`/messages/${chatId}`, {
    params,
  });

  return {
    messages: response.data.messages,
    pagination: response.data.pagination,
  };
}
