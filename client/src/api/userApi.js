import apiClient from "./apiClient";

export async function searchUsers(search) {
  const response = await apiClient.get("/users", {
    params: {
      search,
    },
  });

  return response.data.users;
}
