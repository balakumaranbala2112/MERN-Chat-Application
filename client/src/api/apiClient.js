import axios from "axios";
import env from "../config/env";

export const AUTH_TOKEN_KEY = "talkative_access_token";

const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 30000,
  headers: {
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use(
  function attachAccessToken(config) {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    config.headers = config.headers ?? {};

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },

  function handleRequestError(error) {
    return Promise.reject(error);
  },
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 503) {
      error.message =
        "The database is temporarily unavailable. Please try again shortly.";
    } else if (
      error.code === "ECONNABORTED" ||
      (error.message && error.message.toLowerCase().includes("timeout"))
    ) {
      error.message = "The server took too long to respond. Please try again.";
    }
    return Promise.reject(error);
  },
);

export default apiClient;
