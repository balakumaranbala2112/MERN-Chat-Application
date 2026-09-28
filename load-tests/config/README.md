# Load-Tests Configuration

This directory contains environment-specific configuration for Talkative load tests.

## Configuration via Environment Variables

All deployment-specific values are passed as environment variables at test runtime.
**Never put real credentials in files that are committed to Git.**

## Required Variables

| Variable | Description | Example |
|---|---|---|
| `BASE_URL` | Backend REST API URL (include `/api`) | `https://talkative-server-vdbm.onrender.com/api` |
| `SOCKET_URL` | Backend Socket.IO URL (no `/api`) | `https://talkative-server-vdbm.onrender.com` |
| `TEST_EMAIL` | Email of dedicated test account | `loadtest@example.com` |
| `TEST_PASSWORD` | Password of dedicated test account | _(from your env only)_ |

## Optional Variables

| Variable | Description | Default |
|---|---|---|
| `TEST_CHAT_ID` | MongoDB ObjectID of a specific chat for message tests | Auto-discovered |
| `TEST_USER_TOKEN` | Pre-obtained JWT (skip auto-login if using short-lived token) | Auto-obtained |
| `VU_COUNT` | Override VU count for api.js / socket.js | `10` |
| `TEST_DURATION` | Override test duration (e.g., `3m`, `5m`) | `2m` |
| `ENABLE_WRITE_OPS` | Enable test message sending in full-chat scenario | `false` |

## Setting Variables (PowerShell)

```powershell
$env:BASE_URL    = "https://talkative-server-vdbm.onrender.com/api"
$env:SOCKET_URL  = "https://talkative-server-vdbm.onrender.com"
$env:TEST_EMAIL  = "your-loadtest-account@example.com"
$env:TEST_PASSWORD = "your-test-password"
```

## Example Configuration File

See `.env.loadtest.example` in the project root for a complete template.
Copy it to `.env.loadtest` (which is gitignored) and fill in your values.
Then source it before running tests.

> **Never commit `.env.loadtest` to Git.**
