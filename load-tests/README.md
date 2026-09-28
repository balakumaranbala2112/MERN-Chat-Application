# Talkative Load Test Suite

A complete k6-based load testing system for the deployed Talkative MERN Chat Application.

---

## Prerequisites

### 1. k6 Installation

**Windows (via winget):**
```powershell
winget install GrafanaLabs.k6
# Then restart your terminal to refresh PATH
k6 version
# Expected: k6.exe v2.2.0 (or later)
```

**macOS (via Homebrew):**
```bash
brew install k6
k6 version
```

**Linux:**
```bash
sudo gpg --no-default-keyring --keyring /usr/share/keyrings/k6-archive-keyring.gpg \
  --keyserver hkp://keyserver.ubuntu.com:80 --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69
echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] https://dl.k6.io/deb stable main" \
  | sudo tee /etc/apt/sources.list.d/k6.list
sudo apt-get update && sudo apt-get install k6
```

### 2. Dedicated Test Account

Create a dedicated load-test account in your deployed Talkative application **before** running tests.

- Log in to: https://talkative-theta.vercel.app/
- Register a new account (e.g. `loadtest@yourdomain.com`)
- Use this account **only** for load testing, not for personal use

### 3. Environment Variables

All configuration is provided via environment variables — never in committed files.

**PowerShell (Windows):**
```powershell
$env:BASE_URL     = "https://talkative-server-vdbm.onrender.com/api"
$env:SOCKET_URL   = "https://talkative-server-vdbm.onrender.com"
$env:TEST_EMAIL   = "your-loadtest-account@example.com"
$env:TEST_PASSWORD = "your-test-password"
```

**Or source from `.env.loadtest`** (copy `.env.loadtest.example` → `.env.loadtest`, fill values):
```powershell
Get-Content .env.loadtest | ForEach-Object {
  if ($_ -match '^([^#\s][^=]*)=(.*)$') {
    Set-Item "env:$($Matches[1])" $Matches[2]
  }
}
```

---

## Directory Structure

```
load-tests/
├── README.md              ← this file
├── config/
│   └── README.md          ← environment variable reference
├── scripts/
│   ├── health.js          ← Stage 0: health check & warm-up
│   ├── auth.js            ← Stage 1: authentication test (login + /me)
│   ├── api.js             ← Stage 2: REST API load test (read-heavy)
│   └── socket.js          ← Stage 3: Socket.IO connection test
├── scenarios/
│   └── full-chat.js       ← Staged: full realistic chat session
├── results/
│   └── .gitkeep           ← result JSON files go here (gitignored)
└── utils/
    └── helpers.js         ← shared utility functions
```

---

## Running Tests

### ⚠ Always Run Health Check First

```powershell
k6 run load-tests/scripts/health.js
```

This warms up the Render backend (free-tier cold start can be 20–60 seconds)
and confirms the database is connected before any load test begins.

**Do NOT proceed if health check fails.**

---

### Stage 1: Authentication Test

Tests login endpoint with 5 concurrent users (rate-limit aware).

```powershell
k6 run load-tests/scripts/auth.js

# Save results:
k6 run --out json=load-tests/results/auth_test.json load-tests/scripts/auth.js
```

---

### Stage 2: REST API Load Test

Tests authenticated endpoints (health, /me, chats, messages, users).

```powershell
# Default: 10 VUs, 2 minutes
k6 run load-tests/scripts/api.js

# Override VU count and duration:
k6 run -e VU_COUNT=25 -e TEST_DURATION=3m load-tests/scripts/api.js

# With a specific chat ID for message tests:
k6 run -e TEST_CHAT_ID=<24-char-mongo-id> load-tests/scripts/api.js

# Save results:
k6 run --out json=load-tests/results/api_10vu_2m.json load-tests/scripts/api.js
```

---

### Stage 3: Socket.IO Connection Test

Tests WebSocket/Socket.IO connections using manual Engine.IO protocol framing.

```powershell
k6 run load-tests/scripts/socket.js

# Save results:
k6 run --out json=load-tests/results/socket_10vu_1m.json load-tests/scripts/socket.js
```

> ⚠ **Limitation**: k6 does not have a native Socket.IO client library.
> This test manually implements the Engine.IO/Socket.IO protocol.
> It accurately tests connection establishment, auth, and connection:ready events.
> For full Socket.IO fidelity (event routing, reconnection), use Artillery.io.

---

### Staged Full-Chat Scenario

Simulates a complete realistic user session with REST + Socket.IO phases.
Ramps load gradually: 10 → 25 → 50 VUs.

```powershell
# Read-only mode (default — safe for production):
k6 run load-tests/scenarios/full-chat.js

# Enable test messages (creates real data in production DB):
k6 run -e ENABLE_WRITE_OPS=true -e TEST_CHAT_ID=<chatId> load-tests/scenarios/full-chat.js

# Save results:
k6 run --out json=load-tests/results/full_chat_staged.json load-tests/scenarios/full-chat.js
```

**To extend to higher VU stages (100, 250, 500+):**
1. Evaluate the 50 VU stage results (error rate, p95 latency)
2. Only if PASS: uncomment the next stage in `scenarios/full-chat.js`
3. Re-run the test

---

## Staged Load Progression Reference

| Stage | Target VUs | Status |
|---|---|---|
| Stage 1 | 10 VUs | Run first, always |
| Stage 2 | 25 VUs | Only if Stage 1 passes |
| Stage 3 | 50 VUs | Only if Stage 2 passes |
| Stage 4 | 100 VUs | Only if Stage 3 passes — edit full-chat.js |
| Stage 5 | 250 VUs | Only if Stage 4 passes — edit full-chat.js |
| Stage 6 | 500 VUs | Only if Stage 5 passes — edit full-chat.js |

---

## Stop Conditions

**STOP the test immediately if:**
- HTTP error rate exceeds **1%**
- p95 latency exceeds **5,000ms** sustained
- Socket.IO auth errors appear (indicates credential issue)
- Render logs show 5xx errors or OOM
- MongoDB Atlas shows abnormal connection spike or CPU

---

## Interpreting Results

### k6 Summary Output (terminal)

After each test, k6 prints a summary. Key metrics to watch:

```
http_req_duration: avg=XXXms  p(90)=XXXms  p(95)=XXXms  p(99)=XXXms
http_req_failed:   X.XX%
checks_succeeded:  X.XX%
```

### Thresholds

Thresholds are defined in each script. A `✓` means the threshold passed.
A `✗` means the threshold was violated — this stage **FAILED**.

### JSON Results

```powershell
# Parse k6 JSON output with PowerShell:
$data = Get-Content load-tests/results/api_test.json | ConvertFrom-Json
# (Note: k6 JSON output is line-delimited, not a single JSON object)
```

---

## CORS Considerations

The Talkative backend's CORS policy only allows the Vercel frontend origin.
k6 makes server-to-server requests without an `Origin` header, which the
`isAllowedOrigin()` function in `cors.js` allows (origin === undefined → returns true).

If you see CORS errors, ensure your k6 scripts do NOT send an `Origin` header
with a value that is not in the server's `CLIENT_URL` list.

---

## Rate Limiting

The backend has two rate limiters:

| Route | Limit | Window |
|---|---|---|
| `/api/auth/*` | 30 requests | 15 minutes |
| `/api/*` (all others) | 300 requests | 15 minutes |

**Auth limiter**: The `auth.js` script uses 5 VUs to stay safely within limits.
**API limiter**: With 10 VUs at realistic pacing, the API limiter should not trigger.
At higher VU counts (50+), monitor for 429 responses — they count as errors.

---

## Alternative: Artillery.io for Full Socket.IO Testing

For complete Socket.IO client fidelity, use [Artillery](https://www.artillery.io/):

```powershell
npm install -g artillery artillery-plugin-socketio

# Create an artillery config: load-tests/artillery/socket-io.yml
artillery run load-tests/artillery/socket-io.yml
```

Artillery has a native Socket.IO plugin that uses `socket.io-client` internally,
providing full protocol fidelity including automatic reconnection and namespace handling.

---

## Safety Checklist

Before running any load test:

- [ ] Health check passes (`health.js`)
- [ ] Test account is dedicated (not a real user)
- [ ] Credentials are in env vars, NOT in committed files
- [ ] `.env.loadtest` is gitignored
- [ ] `ENABLE_WRITE_OPS` is false (unless specifically testing writes)
- [ ] You are monitoring Render dashboard during the test
- [ ] You have a stop plan if the backend degrades
