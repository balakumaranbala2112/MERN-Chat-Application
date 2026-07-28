# Talkative — Production-Ready Real-Time MERN Messenger

**Talkative** is a highly secure, full-stack, enterprise-grade real-time chat application built using the MERN stack (MongoDB, Express, React, Node.js) and powered by Socket.IO.

---

## 🚀 Deployment Architecture

The application is structured for clean separation of concerns and runs on the following layout in production:
- **React + Vite Frontend**: Deployed to **Vercel** as a Static Single Page Application (SPA).
- **Express + Socket.IO Backend**: Deployed to **Render** or **Railway** as a persistent Node.js background service.
- **Database**: **MongoDB Atlas** managed cloud database.
- **Media Storage**: **Cloudinary** cloud storage for secure attachments.

---

## 🔒 Security & Architecture Features

1. **Secure Google OAuth (GSI)**: Verified directly on the backend using the official `google-auth-library` Client verifier. Ensures token signatures, expirations, and audience matches are strictly enforced. Auto-provisions accounts securely with no password leaks.
2. **Axios Response Interceptors**: Automatically captures `401 Unauthorized` responses on the client, cleanly purges local storage credentials, resets application authentication context state, disconnects active socket connections, and redirects users to login.
3. **MIME & Signature Verification**: Enforces absolute file size limitations and allowed file types (`JPEG`, `PNG`, `WebP`, `GIF`, `PDF`). Validates the actual content magic byte signature of uploaded files rather than relying solely on user-provided MIME strings.
4. **Idempotence & Race Prevention**: Restricts API calls to authorized members matching `req.user` / `socket.data.user` (preventing IDOR attacks). Employs unique direct-chat keys and client-side message IDs to prevent duplicate actions.
5. **Removed Member Eviction**: Active Socket.IO rooms immediately evict sockets belonging to members when they are removed from a group chat, ensuring they cannot read subsequent messages or typing indicators.
6. **Cursor Pagination**: Leverages MERN cursor pagination for messages, enabling loading older history incrementally on scroll up.

---

## 🔧 Environment Variables Setup

### Client Configuration (`client/.env`)
Create a `.env` file in the `client/` folder:
```env
VITE_API_URL=https://your-backend-api-domain.com/api
VITE_SOCKET_URL=https://your-backend-api-domain.com
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
```

### Server Configuration (`server/.env`)
Create a `.env` file in the `server/` folder:
```env
NODE_ENV=production
PORT=5000
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/talkative
JWT_SECRET=your-random-32char-secret-key
JWT_EXPIRES_IN=7d
CLIENT_URL=https://your-frontend-vercel-domain.vercel.app
GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
CLOUDINARY_CLOUD_NAME=your-cloudinary-name
CLOUDINARY_API_KEY=your-cloudinary-key
CLOUDINARY_API_SECRET=your-cloudinary-secret
```

---

## 🛠️ Workspace Commands

### Development
Start the client and server concurrently from the root directory:
```bash
npm run dev
```

### Production Builds
```bash
# Build the Vite client bundle
npm run build

# Start the production backend server
npm start
```

### Testing
Run client and server test suites:
```bash
npm test
```

---

## 📈 Known Scaling Limitations & Recommendations

- **In-Memory Connection Registry**: The application tracks active connection socket IDs and user presence mappings locally in memory. This is optimal and cost-effective for single-instance Node servers (Render / Railway free/hobby tiers).
- **Clustering Recommendation**: To scale horizontally across multiple instances (e.g. Autoscale on AWS ECS, Kubernetes, or Render clusters), configure Socket.IO with a **Redis Adapter** (`@socket.io/redis-adapter`) to sync presence and room broadcasts across node processes.

---

## 📄 License
MIT License © 2026 Talkative Inc.
