function normalizeUrl(value) {
  return String(value || "")
    .trim()
    .replace(/\/+$/, "");
}

function readEnvironmentVariable(
  key,
  developmentFallback = "",
) {
  const value = String(import.meta.env[key] || "").trim();

  if (import.meta.env.PROD && !value) {
    throw new Error(
      `Missing required production environment variable: ${key}`,
    );
  }

  return value || developmentFallback;
}

const apiUrl = normalizeUrl(
  readEnvironmentVariable(
    "VITE_API_URL",
    "http://localhost:5000/api",
  ),
);

const socketUrl = normalizeUrl(
  readEnvironmentVariable(
    "VITE_SOCKET_URL",
    "http://localhost:5000",
  ),
);

const googleClientId = readEnvironmentVariable(
  "VITE_GOOGLE_CLIENT_ID",
);

if (import.meta.env.PROD && !apiUrl.endsWith("/api")) {
  throw new Error(
    "VITE_API_URL must end with /api in production",
  );
}

const env = Object.freeze({
  apiUrl,
  socketUrl,
  googleClientId,
});

export default env;
