import axios from "axios";

import env from "../config/env";

export const AUTH_TOKEN_KEY = "talkative_access_token";

const apiClient = axios.create({
  baseURL: env.apiUrl,
  timeout: 10000,
});

apiClient.interceptors.request.use(
  function attachAccessToken(config) {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },

  function handleRequestError(error) {
    return Promise.reject(error);
  },
);

export default apiClient;
