function normalizeUrl(value) {
  return String(value || "")
    .trim()
    .replace(/\/+$/, "");
}

function readEnvironmentVariable(key, developmentFallback = "") {
  const value = String(import.meta.env[key] || "").trim();

  if (import.meta.env.PROD && !value) {
    throw new Error(`Missing required production environment variable: ${key}`);
  }

  return value || developmentFallback;
}

/**
 * Validates whether the given value is a proper HTTP/HTTPS URL.
 */
function validateUrl(url, variableName) {
  try {
    const parsedUrl = new URL(url);

    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      throw new Error();
    }

    return normalizeUrl(parsedUrl.toString());
  } catch {
    throw new Error(
      `${variableName} must be a valid HTTP or HTTPS URL.\nReceived: "${url}"`,
    );
  }
}

/**
 * Reads an environment variable,
 * applies fallback (development),
 * normalizes it,
 * validates it.
 */
function readUrlEnvironmentVariable(key, developmentFallback) {
  const value = readEnvironmentVariable(key, developmentFallback);

  return validateUrl(value, key);
}

const apiUrl = readUrlEnvironmentVariable(
  "VITE_API_URL",
  "http://localhost:5000/api",
);

const socketUrl = readUrlEnvironmentVariable(
  "VITE_SOCKET_URL",
  "http://localhost:5000",
);

const googleClientId = readEnvironmentVariable("VITE_GOOGLE_CLIENT_ID");

if (import.meta.env.PROD && !apiUrl.endsWith("/api")) {
  throw new Error(
    "VITE_API_URL must end with '/api' in production.\n" +
      `Current value: "${apiUrl}"`,
  );
}

const env = Object.freeze({
  apiUrl,
  socketUrl,
  googleClientId,
});

export default env;
