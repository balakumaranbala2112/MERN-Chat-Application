function removeTrailingSlash(value) {
  return (value || "").replace(/\/$/, "");
}

const isProd = import.meta.env.PROD;

function validateEnv(key, value) {
  if (isProd) {
    if (!value) {
      throw new Error(`Missing required frontend environment variable: ${key}`);
    }
    const placeholders = [
      "YOUR_GOOGLE_CLIENT_ID_PLACEHOLDER",
      "localhost",
      "change-me",
    ];
    if (placeholders.some((p) => value.includes(p))) {
      throw new Error(
        `Frontend environment variable ${key} contains insecure placeholder or local development value: "${value}"`
      );
    }
  }
  return value;
}

const rawApiUrl = import.meta.env.VITE_API_URL;
const rawSocketUrl = import.meta.env.VITE_SOCKET_URL;
const rawGoogleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const env = Object.freeze({
  apiUrl: removeTrailingSlash(
    validateEnv("VITE_API_URL", rawApiUrl || (isProd ? "" : "http://localhost:5000/api"))
  ),

  socketUrl: removeTrailingSlash(
    validateEnv("VITE_SOCKET_URL", rawSocketUrl || (isProd ? "" : "http://localhost:5000"))
  ),

  googleClientId: validateEnv("VITE_GOOGLE_CLIENT_ID", rawGoogleClientId || ""),
});

export default env;
