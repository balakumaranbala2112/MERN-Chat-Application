function removeTrailingSlash(value) {
  return value.replace(/\/$/, "");
}

const env = Object.freeze({
  apiUrl: removeTrailingSlash(
    import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  ),

  socketUrl: removeTrailingSlash(
    import.meta.env.VITE_SOCKET_URL || "http://localhost:5000",
  ),
});

export default env;
