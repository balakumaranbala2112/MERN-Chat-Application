import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from "react";
import apiClient, { AUTH_TOKEN_KEY } from "../api/apiClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    async function restoreSession() {
      const token = localStorage.getItem(AUTH_TOKEN_KEY);

      if (!token) {
        if (isActive) {
          setIsLoading(false);
        }

        return;
      }

      try {
        const response = await apiClient.get("/auth/me");

        if (!isActive) {
          return;
        }

        setUser(response.data.user);
      } catch {
        localStorage.removeItem(AUTH_TOKEN_KEY);

        if (isActive) {
          setUser(null);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    const interceptor = apiClient.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response && error.response.status === 401) {
          localStorage.removeItem(AUTH_TOKEN_KEY);
          setUser(null);
        }
        return Promise.reject(error);
      },
    );

    return () => {
      apiClient.interceptors.response.eject(interceptor);
    };
  }, []);

  const register = useCallback(async (formData) => {
    const response = await apiClient.post("/auth/register", formData);

    localStorage.setItem(AUTH_TOKEN_KEY, response.data.token);

    setUser(response.data.user);

    return response.data.user;
  }, []);

  const login = useCallback(async (credentials) => {
    const response = await apiClient.post("/auth/login", credentials);

    localStorage.setItem(AUTH_TOKEN_KEY, response.data.token);

    setUser(response.data.user);

    return response.data.user;
  }, []);

  const loginWithGoogle = useCallback(async (googleToken) => {
    const response = await apiClient.post("/auth/google", {
      token: googleToken,
    });

    localStorage.setItem(AUTH_TOKEN_KEY, response.data.token);

    setUser(response.data.user);

    return response.data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      register,
      login,
      loginWithGoogle,
      logout,
    }),
    [user, isLoading, register, login, loginWithGoogle, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
