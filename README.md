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

## 🌐 Production Deployment Guides

### Frontend Vercel Project Settings
Configure the frontend on Vercel as follows:
- **Root directory**: `client`
- **Framework preset**: `Vite`
- **Install command**: `npm ci`
- **Build command**: `npm run build`
- **Output directory**: `dist`

**Frontend Environment Variables**:
```env
VITE_API_URL=https://YOUR_RENDER_OR_RAILWAY_URL/api
VITE_SOCKET_URL=https://YOUR_RENDER_OR_RAILWAY_URL
VITE_GOOGLE_CLIENT_ID=YOUR_REAL_GOOGLE_CLIENT_ID.apps.googleusercontent.com
```
> [!IMPORTANT]
> Because Vite embeds environment variables in the bundle at build time, any changes to `VITE_*` variables require a redeployment (re-run build) of the frontend.

---

### Backend — Render (Recommended)
Configure the backend on Render as a **Web Service**:
- **Service type**: Web Service
- **Root directory**: `server`
- **Environment**: Node
- **Build command**: `npm ci`
- **Start command**: `npm start`
- **Health check path**: `/api/health`

> [!IMPORTANT]
> Render automatically provides a `PORT` environment variable. Do **not** set `PORT` manually unless Render documentation requires it.

**Backend Environment Variables** (set in Render dashboard):
```env
NODE_ENV=production
CLIENT_URL=https://talkative-theta.vercel.app
MONGO_URI=YOUR_MONGODB_ATLAS_CONNECTION_STRING
JWT_SECRET=YOUR_LONG_RANDOM_SECRET
JWT_EXPIRES_IN=7d
GOOGLE_CLIENT_ID=YOUR_REAL_GOOGLE_CLIENT_ID.apps.googleusercontent.com
CLOUDINARY_CLOUD_NAME=YOUR_CLOUDINARY_NAME
CLOUDINARY_API_KEY=YOUR_CLOUDINARY_API_KEY
CLOUDINARY_API_SECRET=YOUR_CLOUDINARY_API_SECRET
```

After deploying, update the frontend Vercel environment variables:
```env
VITE_API_URL=https://YOUR_RENDER_SERVICE.onrender.com/api
VITE_SOCKET_URL=https://YOUR_RENDER_SERVICE.onrender.com
```

> [!IMPORTANT]
> `VITE_API_URL` must include `/api`. `VITE_SOCKET_URL` must **not** include `/api`.

---

### Backend — Railway (Alternative)
Configure the backend on Railway:
- **Root directory**: `server`
- **Build command**: `npm ci`
- **Start command**: `npm start`

Use the same environment variables listed above for Render.

After deploying, update the frontend Vercel environment variables with the Railway URL:
```env
VITE_API_URL=https://YOUR_RAILWAY_SERVICE.up.railway.app/api
VITE_SOCKET_URL=https://YOUR_RAILWAY_SERVICE.up.railway.app
```

> [!WARNING]
> Do **not** deploy the backend to both Render and Railway simultaneously. Choose one provider.

> [!IMPORTANT]
> Changes to backend environment variables on Render or Railway take effect on the next deploy or service restart.

### MongoDB Atlas Database Configuration
To connect the backend application successfully, configure MongoDB Atlas with these requirements:

#### 1. MongoDB Database User:
- Create a dedicated database user in the **Database Access** section of your Atlas Dashboard.
- Provide the user with the required read and write permissions (e.g. `readWriteAnyDatabase` or specific database role).
- *Note: Your Atlas website login account is different from a MongoDB Database User.*

#### 2. Network Access Whitelisting:
- For Render or Railway production deployment, add `0.0.0.0/0` (Allow access from anywhere) to the IP Whitelist in the **Network Access** section.
  > [!WARNING]
  > Allowing access from anywhere requires that you use strong database passwords.
- Stricter security options include configuring static IP integrations or VPC private networking when available.

#### 3. Connection String Formatting (`MONGO_URI`):
- Format your connection string exactly as follows:
  ```env
  MONGO_URI=mongodb+srv://DATABASE_USERNAME:ENCODED_DATABASE_PASSWORD@CLUSTER_HOST/talkative?retryWrites=true&w=majority
  ```
- Make sure reserved characters in your database user's password (e.g. `@`, `:`, `/`, `+`) are properly percent-encoded (e.g. `@` becomes `%40`).
- Remember to redeploy your hosting provider (Render or Railway) after updating environment variables.

---

### Google Cloud Console OAuth Configuration
For the OAuth 2.0 Web Client, configure the following settings:

#### Authorized JavaScript origins:
- `https://talkative-theta.vercel.app`
- `http://localhost:5173`
*(Ensure these contain only the protocol and host; do NOT include paths like `/login` or `/api/auth/google`.)*

#### Authorized redirect URIs:
- The callback mode is implemented entirely in client-side Javascript using `response.credential` (it does not redirect back from Google to the server). Therefore, no Authorized Redirect URIs are required in production or development. You should remove the callback URI `http://localhost:5000/api/auth/google/callback` from your Google Console settings.

---

## 📈 Known Scaling Limitations & Recommendations

- **In-Memory Connection Registry**: The application tracks active connection socket IDs and user presence mappings locally in memory. This is optimal and cost-effective for single-instance Node servers (Render / Railway free/hobby tiers).
- **Clustering Recommendation**: To scale horizontally across multiple instances (e.g. Autoscale on AWS ECS, Kubernetes, or Render clusters), configure Socket.IO with a **Redis Adapter** (`@socket.io/redis-adapter`) to sync presence and room broadcasts across node processes.

---

## 📄 License
MIT License © 2026 Talkative Inc.
