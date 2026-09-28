import apiClient from "./apiClient";

export async function getMessages(
  chatId,
  { cursor = null, limit = 30, signal = null } = {},
) {
  const params = {
    limit,
  };

  if (cursor) {
    params.cursor = cursor;
  }

  const response = await apiClient.get(`/messages/${chatId}`, {
    params,
    signal,
  });

  return {
    messages: response.data.messages,
    pagination: response.data.pagination,
  };
}

export async function sendTextMessage(chatId, { content, clientMessageId }) {
  const response = await apiClient.post(`/messages/${chatId}`, {
    content,
    clientMessageId,
  });

  return {
    created: response.data.created,
    message: response.data.message,
  };
}

export async function uploadAttachment(
  chatId,
  { file, caption = "", clientMessageId, onProgress },
) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("caption", caption);
  formData.append("clientMessageId", clientMessageId);

  const response = await apiClient.post(
    `/messages/${chatId}/attachments`,
    formData,
    {
      onUploadProgress(progressEvent) {
        if (typeof onProgress !== "function") {
          return;
        }

        const total = progressEvent.total;
        if (!total) {
          return;
        }

        const percentage = Math.min(
          100,
          Math.round((progressEvent.loaded / total) * 100),
        );

        onProgress(percentage);
      },
    },
  );

  return {
    created: response.data.created,
    message: response.data.message,
  };
}
