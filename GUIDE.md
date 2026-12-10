# Study Guide: how Quiz Arena works (for practical + viva)

Read this top to bottom once, then use the viva sections as revision.

---

## 0. The big picture

```
Browser (HTML/CSS/JS)  --HTTP + JSON-->  Express (Node.js)  --Mongoose-->  MongoDB
   frontend/js/*.js        /api/...       routes -> middleware -> controllers      users, quizattempts
```

* **Frontend** shows pages and calls the API with `fetch()` (all calls go through `QA.api()` in `js/common.js`).
* **Backend** (Express) receives the request, checks who you are, validates input, talks to MongoDB, replies with JSON.
* **MongoDB** stores data permanently in two collections: `users` and `quizattempts`.

**Request lifecycle (memorise this):**
`Request -> app.js (helmet, JSON parser, cookie parser) -> route -> protect (JWT) -> authorize (role) -> multer (if upload) -> controller -> Mongoose -> MongoDB -> JSON response`. Any error thrown goes to `middleware/errorHandler.js`.

---

## 1. Node.js, Express, REST

**Node.js** runs JavaScript outside the browser (V8 engine, event-driven, non-blocking I/O). **Express** is a small web framework on top: it maps URLs to functions.

**REST API**: URLs name resources (`/api/users`), HTTP methods say the action: GET read, POST create, PUT update, DELETE remove. Replies use status codes: 200 OK, 201 Created, 400 bad input, 401 not logged in, 403 not allowed, 404 not found, 409 conflict (duplicate), 500 server error.

**Middleware** = a function `(req, res, next)` that runs between request and response. It can stop the request (send an error) or call `next()` to pass on. Express runs middleware in the order you register it.

**MVC-style layout used here**
* `models/` data shape (Mongoose schemas)
* `routes/` which URL goes where
* `controllers/` the actual logic
* `middleware/` reusable checks (auth, role, upload, errors)

Files: `server.js` (connect DB + listen), `app.js` (build the Express app, so tests can reuse it).

### Viva
* **What is middleware?** A function with access to req, res and next, run in order; used for auth, parsing, logging, errors.
* **Why split app.js and server.js?** app.js builds the app (testable without a port); server.js connects to the DB and starts listening.
* **Difference between PUT and POST?** POST creates / triggers an action; PUT replaces/updates an existing resource.
* **401 vs 403?** 401 = not authenticated (we don't know who you are); 403 = authenticated but not permitted.
* **What does `express.json()` do?** Parses a JSON request body into `req.body`.
* **Why `asyncHandler`?** Express 4 doesn't catch rejected promises from async functions; the wrapper passes them to `next(err)`.

---

## 2. MongoDB + Mongoose

**MongoDB** is a NoSQL document database: data is stored as JSON-like documents in collections (no fixed tables/joins). **Mongoose** is an ODM (Object Data Modeling) library: you define a **Schema** (fields, types, validation) and a **Model** (class to query the collection).

### `models/User.js`
| Field | Why |
|---|---|
| `username`, `email` (unique), `password` (hash, `select:false`) | identity; `select:false` means queries never return the hash unless asked with `.select("+password")` |
| `usernameKey` (unique, lower-case copy) | makes "Rahul" and "rahul" the same name |
| `profilePicture` | path string like `/uploads/avatars/abc.png` (the image itself is on disk, not in the DB) |
| `role` enum `user`/`admin` | RBAC |
| `totalScore, quizzesPlayed, correctAnswers, totalQuestions, totalTime` | running totals so the leaderboard is one fast sorted query |
| `createdAt` | automatic via `timestamps` |

Important code:
* `pre("validate")` copies username to lower-case `usernameKey`.
* `pre("save")` hashes the password with bcrypt **only if it changed** (`isModified`).
* `comparePassword()` wraps `bcrypt.compare`.
* `toJSON()` decides what leaves the server (never the password); `toPublic()` also drops the email for other players.
* `accuracy` is a **virtual** (calculated, not stored): `correct / totalQuestions`.

### `models/QuizAttempt.js`
`user` is an **ObjectId reference** (`ref: "User"`) = the relationship "one user has many attempts". Fields: category, score, totalQuestions, correctAnswers, incorrectAnswers, timeTaken, attemptDate. Index `{user:1, attemptDate:-1}` makes "my history, newest first" fast.

### Avoiding duplicate data
Attempts are the source of truth; user totals are a deliberate cache updated atomically with `$inc` for speed. Deleting a user also deletes their attempts so nothing is orphaned.

### Ranking (`utils/rank.js`)
Sort by `totalScore` desc, then `totalTime` asc (faster wins), then oldest account. A user's rank = 1 + number of users that sort before them.

### Viva
* **SQL vs MongoDB?** Tables/rows/joins/fixed schema vs collections/documents/flexible schema.
* **What is a Schema? A Model?** Schema = structure + validation rules; Model = interface to query/save in a collection.
* **What is `ref` / `populate`?** `ref` links an ObjectId to another model; `populate` replaces the id with the real document (used in admin attempts list).
* **What is an index? Why unique index on email?** A lookup structure that speeds queries; unique index makes MongoDB itself reject duplicates (even under race conditions, error code 11000 -> our 409).
* **Why `$inc`?** It's atomic: the DB adds the number itself, so two simultaneous quizzes can't overwrite each other.
* **`select: false`?** Field excluded from query results by default.

---

## 3. Authentication: bcrypt + JWT + cookies

### Passwords - bcrypt
Never store plain passwords. bcrypt is a slow, salted one-way hash: same password gives different hashes (random **salt**), and the **cost factor** (12) makes brute-force slow. Login = `bcrypt.compare(typed, storedHash)`. You cannot "decrypt" a hash.

### JWT (JSON Web Token)
A signed string `header.payload.signature` (three base64url parts):
* **Header**: algorithm (HS256) and type.
* **Payload**: claims; ours is `{ id: <userId>, iat, exp }`.
* **Signature**: HMAC of header+payload using `JWT_SECRET`. If anyone changes the payload the signature no longer matches, so the server rejects it.
The payload is only encoded, **not encrypted**: never put secrets in it.

**Why JWT?** HTTP is stateless. After login the server gives a token; the browser sends it with every request, so the server needn't keep sessions.

### Where the token lives: HTTP-only cookie
`utils/token.js` sets cookie `token` with:
* `httpOnly` - JavaScript can't read it, so an XSS bug can't steal it (localStorage can be read by any script).
* `sameSite: "lax"` - the browser doesn't send it on cross-site POSTs (CSRF protection).
* `secure` in production - HTTPS only.
* `maxAge` 7 days (same as JWT expiry).
The browser attaches the cookie automatically to same-origin `fetch()` calls; our frontend code never touches the token.

### Flow: register / login / logout
1. `POST /api/auth/register` -> `validateRegister` -> check duplicates (409) -> `User.create` (hook hashes password) -> `sendToken` (cookie) -> 201.
2. `POST /api/auth/login` -> find by email **or** username (`$or`) with `+password` -> `bcrypt.compare` -> same generic message "Invalid email/username or password" for unknown user and wrong password (don't reveal which accounts exist) -> cookie.
3. `POST /api/auth/logout` -> `clearCookie` (JWTs can't be "revoked" server-side, so deleting the cookie is the logout).
4. `GET /api/auth/me` -> returns the user; the frontend uses it on every page (`QA.requireAuth()`) to decide "logged in or redirect to login".

### `middleware/auth.js` -> `protect`
1. Read token from cookie (or `Authorization: Bearer`).
2. `jwt.verify` (checks signature + expiry). Expired -> 401 "Session expired"; bad -> 401.
3. Load the user from MongoDB (so deleted users / changed roles take effect immediately).
4. Put it on `req.user`, call `next()`.

**Token expires?** The API answers 401, `QA.requireAuth()` redirects to `index.html` to log in again.

### Viva
* **What are the 3 parts of a JWT?** Header, payload, signature.
* **Is JWT encrypted?** No, signed. Anyone can read the payload; nobody can forge it without the secret.
* **Cookie vs localStorage for tokens?** HttpOnly cookie is safer against XSS; localStorage needs CSRF-free but is script-readable.
* **What is a salt?** Random data mixed into the password before hashing so equal passwords hash differently and rainbow tables fail.
* **Why the same error for wrong user and wrong password?** Prevents username enumeration.
* **Authentication vs authorization?** Who are you vs what may you do.
* **What is CSRF and how are you protected?** Another site making the browser send your cookie; SameSite=Lax cookies aren't sent on cross-site POST/PUT/DELETE.
* **NoSQL injection?** Sending `{ "$ne": "" }` instead of a string; we validate that credentials are strings.

---

## 4. Authorization: RBAC

Roles: `user`, `admin`. Two separate middleware (as required):
* `protect` (auth.js) = authentication.
* `authorize("admin")` (role.js) = checks `req.user.role` and answers 403 otherwise.

```js
router.get("/", protect, authorize("admin"), getAllUsers);   // admin only
router.get("/:id", protect, getUserById);                    // controller: admin OR same user
```
Other rules enforced **on the server**:
* Nobody can self-register as admin (role is never read from the body; admin comes from `npm run seed:admin`).
* Users read quiz attempts/profiles only if they own them (`getHistoryById`, `getUserById`).
* `PUT /api/users/profile` has no `:id`: it edits `req.user` only, so you can never change someone else's account or picture.
* Admin can't delete themselves or other admins.
Hiding the Admin link in the UI is cosmetic; the real protection is the 403 from the API.

**Viva:** *Why not just hide buttons?* Anyone can call the API directly (curl/Postman); only server checks count. *What does `authorize` return?* A middleware function (closure over the allowed roles).

---

## 5. Multer: file uploads

**Problem:** `express.json()` can't read files. Browsers send files as **`multipart/form-data`**: the body is split into parts by a boundary string; each part is a text field or a file with its own headers. **Multer** is middleware that parses this, writes files to disk and fills `req.file` (the file) and `req.body` (text fields).

`middleware/upload.js`:
* **storage = `diskStorage`**: `destination` (uploads/avatars) and `filename` (`userId-timestamp-random.ext`). The name is generated by us; we never trust `originalname` (path tricks, collisions).
* **fileFilter**: accept only `image/jpeg|png|webp`; rejects before saving.
* **limits**: 2 MB, 1 file. Exceeding gives a `MulterError` -> our error handler -> 400.
* `.single("profilePicture")`: the form field name must match.
* Extra safety: after saving we read the first bytes ("magic numbers": JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF....WEBP`) because the mimetype can be faked.

Flow: settings page builds `FormData` -> `PUT /api/users/profile` -> `protect` -> `uploadAvatar` (saves file) -> `updateProfile` (validates, saves path in MongoDB, deletes the old file; deletes the new file if anything fails) -> JSON -> UI shows `<img src="/uploads/avatars/...">`. `app.js` serves `/uploads` statically. Only the **path string** goes to MongoDB.

**Viva:** *What is multipart/form-data?* The encoding browsers use to send files with fields. *Why save the path, not the image, in MongoDB?* Keeps DB small/fast; files are served efficiently as static files (GridFS/S3 for big systems). *Where in the chain is Multer?* After authentication, before the controller, because it needs `req.user.id` for the file name and shouldn't accept files from strangers.

---

## 6. Quiz flow and server-side scoring

Why? If the browser computed the score, anybody could type a fake score in the console. Now:

1. `POST /api/quiz/start {topic}`: topic must be in the whitelist (`config/constants.js`). The **server** calls Open Trivia DB (`utils/trivia.js`, falls back to local questions if the API is down/rate-limited), stores the **correct answers in server memory** (`utils/quizSessions.js`, keyed by a random `quizId`) and returns questions + options only.
2. `POST /api/quiz/answer {quizId, index, answer}`: server records the pick (locked, can't change) and replies `{correct, correctAnswer}` so the UI can colour the options immediately.
3. `POST /api/quiz/submit {quizId}`: server counts correct answers, score = correct x 10, time = server clock (start to submit), saves a `QuizAttempt`, `$inc`s the user's totals, deletes the session (can't submit twice), returns the attempt + new rank. Any `score`/`time` the browser sends is ignored.
4. `result.html?id=...` loads the saved attempt from `GET /api/quiz/history/:id`.

**Viva:** *How do you stop score cheating?* Answers never leave the server before the player has answered, score and time are computed server-side, sessions are single-use and tied to the user. *What if the user closes the tab mid-quiz?* The session expires (1 hour) and nothing is saved.

---

## 7. Leaderboard and statistics

`GET /api/leaderboard` = `User.find().sort({totalScore:-1,totalTime:1,createdAt:1})`, mapped to public fields with `rank` and `isYou`. The page polls every 10 s (simple "real-time"; WebSockets/Socket.io would be the push-based upgrade). Player accuracy/status/sort-filter on the Players page are calculated in the browser from API data; About-page totals come from `GET /api/leaderboard/stats` (MongoDB `countDocuments` + `aggregate $group $sum`).

---

## 8. Error handling and validation

* `utils/validate.js`: checks username/email/password format, rejects non-string input.
* Mongoose validators in the schema (second layer).
* `AppError(message, status)` is thrown anywhere; `errorHandler.js` converts it - and Mongoose `ValidationError`, `CastError` (bad id), duplicate key 11000, `MulterError`, JWT errors - into `{success:false, message}` JSON with the right status. Stack traces are hidden in production.

---

## 9. Frontend integration

* `js/common.js` = `QA.api`, `requireAuth`, `initNav`, `avatarHTML`, `escapeHTML`, `logout`.
* Every page script starts with `const user = await QA.requireAuth()`: no valid cookie -> redirect to login.
* `escapeHTML` is used wherever a username goes into `innerHTML` (prevents XSS).
* No LocalStorage is used for users, scores or login any more.

---

## 10. Final viva cheat-sheet

1. **Explain what happens when I press Login.** Form -> `QA.api("/auth/login")` -> Express route -> `validateLogin` -> find user in MongoDB -> bcrypt compare -> sign JWT -> `Set-Cookie: token=...; HttpOnly` -> frontend redirects to dashboard -> next request carries the cookie -> `protect` verifies.
2. **Why bcrypt and not SHA/MD5?** Fast hashes are easy to brute-force; bcrypt is deliberately slow and salted.
3. **How does the server know who I am on later requests?** The JWT cookie, verified each time.
4. **Why store JWT in cookie?** HttpOnly + SameSite protects against XSS/CSRF.
5. **How is admin separated from user?** `role` field + `authorize("admin")` middleware.
6. **What is `req.user`?** The user document attached by `protect`.
7. **How do uploads work?** Multer parses multipart, saves the file, controller stores its path.
8. **What does Mongoose add over the plain driver?** Schemas, validation, hooks, population, nicer API.
9. **How do you protect the API?** Auth, RBAC, validation, rate limiting, helmet/CSP, hashed passwords, upload checks, server-side scoring.
10. **What would you improve?** Socket.io push updates, Redis for quiz sessions, refresh tokens, email verification, password reset, HTTPS deployment.

## Common errors and fixes

| Error | Cause / fix |
|---|---|
| `MONGO_URI is not set` / cannot connect | create `backend/.env` from `.env.example`; start `mongod` or use an Atlas URI (allow your IP in Atlas) |
| `JWT_SECRET is missing or too short` | put a long random string in `.env` |
| Page redirects to login immediately | you opened the HTML file directly; use `http://localhost:5000` |
| 401 after restart | JWT secret changed or cookie expired: log in again |
| `E11000 duplicate key` | email/username already used (shown as 409 message) |
| Upload fails "Only JPEG..." | wrong type; max 2 MB |
| Quiz uses local questions | Open Trivia DB unreachable or rate-limited (1 request/5 s per IP); automatic fallback |
