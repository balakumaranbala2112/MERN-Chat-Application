# Talkative - Modern Real-Time MERN Messenger

**Talkative** is a full-stack, enterprise-grade real-time chat application built using the MERN stack (MongoDB, Express, React, Node.js) styled with Google Stitch design system and powered by Socket.IO.

---

## Key Features

- **Google Stitch UI Design**: Beautiful, responsive interface with custom modular CSS, design tokens, dark mode elements, smooth glassmorphism header, and Google Inter typography.
- **Authentication**: JWT authentication with persistent sessions, registration, login, and secure token validation.
- **Real-Time Direct & Group Messaging**:
  - One-on-one direct messaging with instant user search (`/api/users?search=...`).
  - Unique `directChatKey` index to prevent duplicate 1-on-1 chats under high concurrency.
  - Group chats with minimum member pre-validation (3 total members), rename, add/remove members, and admin reassignment.
  - Real-time socket delivery (`message:new`, `chat:created`, `chat:updated`, `chat:removed`).
- **Optimistic UI & Idempotent Sending**:
  - Messages display optimistic `"sending"` status with unique `clientMessageId`.
  - Reconciles with server response or flags `"failed"` status for retry without losing text input.
- **Presence & Typing Indicators**:
  - Multi-tab presence handling (`presence:sync`, `presence:user-online`).
  - Scoped typing indicators (`typing:started`, `typing:stopped`).
- **Unified Notification System**:
  - Single authoritative state model for unread badges across sidebars, navigation rail, browser title, toasts, and desktop notifications.
  - Audio chime toggle and permission-gated browser desktop notifications.
- **Attachments & Media**:
  - Image and file attachments via Cloudinary with progress tracking.
  - Preserves selected file and caption on upload errors for easy retry.
- **Responsive Mobile Navigation**:
  - Seamless single-pane navigation (`show-sidebar` vs `show-chat`) on mobile devices.

---

## Technology Stack

- **Frontend**: React 18, Vite 8, React Context, Axios, Socket.IO Client, Vanilla CSS (Google Stitch Design Tokens), Material Symbols Outlined icons.
- **Backend**: Node.js, Express.js, MongoDB / Mongoose, Socket.IO, JWT, bcryptjs, Multer, Cloudinary.

---

## Prerequisites

- **Node.js**: `v18.0.0` or higher
- **MongoDB**: Local MongoDB instance (`mongodb://127.0.0.1:27017/talkative`) or MongoDB Atlas cluster.

---

## Installation & Setup

### 1. Clone & Install Dependencies

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Environment Configuration

Create a `.env` file in `server/`:

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
JSON_BODY_LIMIT=100kb

MONGO_URI=mongodb://127.0.0.1:27017/talkative
JWT_SECRET=your_long_random_jwt_secret_min_32_chars
JWT_EXPIRES_IN=7d

# Optional Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

---

## Running the Application

### Development Mode

Start backend and frontend concurrently from project root or in separate terminals:

```bash
# Terminal 1: Backend Server
cd server
npm run dev

# Terminal 2: Frontend Client
cd client
npm run dev
```

- **Frontend Application**: `http://localhost:5173`
- **Backend REST API**: `http://localhost:5000/api`
- **Health Check**: `http://localhost:5000/api/health`

---

## Verification & Testing

To run syntax and build checks:

```bash
# Check server syntax
cd server
npm run check

# Build client production bundle
cd client
npm run build
```

---

## License

MIT License © 2026 Talkative Inc.
