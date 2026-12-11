# Secure Connect and Communication Platform

Lab 4 — Web Dev III. A backend built with **Node.js + Express** implementing signup/login,
JWT authentication, protected routes, role-based access control, a secure Notes API,
real-time chat with **Socket.IO**, and event-driven logging with Node's **EventEmitter**.

No authentication/chat boilerplate libraries were used — auth, hashing, tokens, sessions,
and chat wiring are all written by hand on top of `express`, `jsonwebtoken`, `bcrypt`,
`dotenv`, `socket.io`, and `mongoose`.

## 1. Setup

```bash
cd secure-connect
npm install
cp .env.example .env
# edit .env: set MONGO_URI and a strong JWT_SECRET
```

Requires a running MongoDB instance (local `mongod`, Docker, or Atlas) reachable at `MONGO_URI`.

## 2. Run

```bash
npm run dev     # nodemon, auto-restart
# or
npm start
```

Server starts at `http://localhost:5000` (or `PORT` from `.env`).

## 3. Project structure

```
server.js                 entry point: Express + HTTP server + Socket.IO
config/db.js              Mongoose connection
models/User.js            username, email, passwordHash, role
models/Note.js            title, content, owner (ref` User)
utils/token.js            JWT sign/verify helpers
middleware/auth.js        requireAuth (JWT check), requireRole (RBAC)
controllers/authController.js   signup, login, logout, me
controllers/notesController.js CRUD for notes, ownership checks
routes/auth.js            /api/auth/*
routes/notes.js           /api/notes/*
events/appEvents.js       shared EventEmitter instance
events/listeners.js       side-effect logging for user/note/chat events
socket/chat.js            JWT-authenticated Socket.IO chat rooms
public/chat.html          minimal browser client to test chat manually
```

## 4. API reference

### Auth — `/api/auth`

| Method | Route     | Body                                   | Notes                           |
|--------|-----------|-----------------------------------------|----------------------------------|
| POST   | `/signup` | `{ username, email, password }`         | 201, hashes password with bcrypt |
| POST   | `/login`  | `{ email, password }`                   | 200, sets HttpOnly cookie + returns JWT in body |
| POST   | `/logout` | —                                        | clears cookie |
| GET    | `/me`     | — (needs token)                          | returns current user |

**Signup example (matches Fig. 1 in the lab doc):**

```json
POST /api/auth/signup
{ "username": "victor", "email": "victor@example.com", "password": "123456" }

201 Created
{ "message": "User registered", "id": "...", "username": "victor", "email": "victor@example.com" }
```

### Notes — `/api/notes` (all routes require a valid JWT)

| Method | Route | Notes |
|--------|-------|-------|
| GET    | `/`     | caller's own notes (admins see all) |
| GET    | `/:id`  | owner or admin only |
| POST   | `/`     | `{ title, content }` |
| PUT    | `/:id`  | owner or admin only |
| DELETE | `/:id`  | owner or admin only |
| DELETE | `/`     | **admin only** (RBAC demo) — wipes all notes |

Send the token either as the `token` cookie (set automatically after login in a browser/Postman
with cookies enabled) or as `Authorization: Bearer <token>`.

Without a token, any `/api/notes/*` route returns (matches Fig. 2):

```json
403 Forbidden
{ "message": "No token provided" }
```

### Real-time chat (Socket.IO)

Connect with the JWT in the handshake `auth` payload:

```js
const socket = io("http://localhost:5000", {
  auth: { token: "<jwt>", room: "general" }
});

socket.emit("chat:message", { room: "general", message: "hello team" });
socket.on("chat:message", (payload) => console.log(payload));
```

A ready-made test page is served at `http://localhost:5000/chat.html` — paste a JWT from
`/api/auth/login` and send messages between two browser tabs to see Fig. 3 style console logs.

### Event-driven features

`events/appEvents.js` exposes a shared `EventEmitter`. Controllers and the socket layer
`emit` domain events (`user.registered`, `user.login`, `note.created`, `note.updated`,
`note.deleted`, `chat.message`, `chat.userConnected`, `chat.userDisconnected`);
`events/listeners.js` subscribes to them and logs/audits — demonstrating a decoupled,
event-driven architecture on top of plain Node `EventEmitter`.

## 5. Security notes

- Passwords are never stored in plain text — only `bcrypt` hashes (`SALT_ROUNDS = 10`).
- JWTs are short-lived (`JWT_EXPIRES_IN`, default 1h) and signed with a secret from `.env`
  (never hardcoded).
- The JWT is set as an `HttpOnly` cookie on login (XSS-resistant) and also returned in the
  response body so it can be used as a `Bearer` token in Postman or other API clients.
- Notes are always scoped to `req.user.id` from the verified token — a user can never
  read/edit/delete another user's notes unless their role is `admin`.
