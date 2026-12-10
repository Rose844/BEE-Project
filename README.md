# Quiz Arena - Real-Time Leaderboard (Full-Stack)

Your original HTML/CSS/JS project, upgraded with **Node.js + Express + MongoDB (Mongoose) + JWT + bcrypt + RBAC + Multer**.
The UI is unchanged; only the data layer was replaced (LocalStorage -> REST API + MongoDB).

## Run it

```bash
cd backend
npm install
cp .env.example .env          # Windows: copy .env.example .env
# edit .env: set MONGO_URI and a long random JWT_SECRET
npm run seed:admin            # creates the admin account from .env
npm run seed:demo             # OPTIONAL: 8 demo players (password Demo@1234)
npm start                     # -> http://localhost:5000
```

Open **http://localhost:5000**. The Express server also serves the frontend, so never open the HTML files by double-clicking.
Needs Node 18+ and a MongoDB (local `mongod` or a free MongoDB Atlas URI).

Generate a JWT secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

## Project structure

```
backend/
  server.js            connects to MongoDB, starts the server
  app.js               Express app: security headers, parsers, routes, static files, error handler
  config/              db.js (Mongoose connect), constants.js (topics, points per answer)
  models/              User.js, QuizAttempt.js   (Mongoose schemas)
  routes/              auth, users, quiz, leaderboard, admin   (URL -> controller)
  controllers/         the logic behind every endpoint
  middleware/          auth.js (JWT), role.js (RBAC), upload.js (Multer), errorHandler.js
  utils/               token, validation, ranking, Open Trivia client, quiz sessions
  scripts/             seedAdmin, seedDemo, e2eTest
  uploads/avatars/     profile pictures (git-ignored)
frontend/
  html/ js/ style.css  your original pages; js/common.js is the new shared API helper
GUIDE.md               study guide: how everything works + viva questions
```

## API

| Method & URL | Who | Purpose |
|---|---|---|
| POST /api/auth/register | public | create account (always role `user`) |
| POST /api/auth/login | public | login with email **or** username |
| POST /api/auth/logout | anyone | clears the cookie |
| GET /api/auth/me | logged in | current user |
| GET /api/users/profile | logged in | my profile + rank |
| PUT /api/users/profile | logged in | update username/email/password/picture (multipart) |
| GET /api/users | admin | all users |
| GET /api/users/:id | admin or self | one user |
| GET /api/leaderboard | logged in | ranked players (public fields only) |
| GET /api/leaderboard/stats, /:id | logged in | site totals / one player's public card |
| POST /api/quiz/start | logged in | server fetches questions, returns them without answers |
| POST /api/quiz/answer | logged in | records one answer, replies right/wrong |
| POST /api/quiz/submit | logged in | server computes score, saves attempt, updates totals |
| GET /api/quiz/history, /history/:id | owner (admin: any) | quiz history |
| GET /api/admin/dashboard, /users, /attempts | admin | admin data |
| DELETE /api/admin/users/:id | admin | delete user + their attempts + picture |
| PATCH /api/admin/users/:id/role | admin | change role |

## What changed vs your original project

* Removed: `js/data.js` (fake seed players with plain passwords), `script.js` + `quizData.json` (old unused quiz engine) and the empty root `settings.html`. `quizData.json` lives on in `backend/data/` only as an **offline fallback** if Open Trivia DB is unreachable or rate-limiting.
* Signup now has an **Email** field; login accepts email or username.
* Quiz topic travels in the URL (`quiz.html?topic=Java`); results in `result.html?id=<attemptId>`.
* The **server** fetches the questions and keeps the correct answers, so scores cannot be forged from the browser console. The UI behaviour (instant green/red) is unchanged.
* Bugs fixed: `profile.html` script path, dashboard never showing the user, accuracy always 0 for real users, XSS via usernames in `innerHTML`, inline `onclick` (blocked by the security policy).
* New: `admin.html` + `js/admin.js`; navbar avatar/name now link to the profile page.
* Passwords: minimum 6 characters (was 4).
* Leaderboard refreshes automatically every 10 seconds (polling).

## Tests

`cd backend && MONGO_URI=mongodb://127.0.0.1:27017/quiz_arena_test npm test` runs 74 automated checks covering all 12 required scenarios.
**It drops the database in that URI. Use a throw-away name.**

## Security notes

* Passwords: bcrypt (12 rounds), never returned by the API.
* JWT in an **HttpOnly, SameSite=Lax** cookie (`Secure` when `NODE_ENV=production`).
* Role is checked on the server for every protected route; the Admin link in the UI is only cosmetic.
* Uploads: type filter + magic-byte check + 2 MB limit + server-generated filenames.
* helmet headers + CSP (scripts only from your own server), rate limit on login/register, 10 kb JSON limit.
* In production use HTTPS and set `NODE_ENV=production`.
* Known limit: in-progress quizzes are held in server memory (a restart cancels unfinished quizzes). Use Redis if you ever run several servers.

## React frontend (added later)

A React + Vite version of Login, Signup, Dashboard, Rooms, the quiz game and the Scorecard lives in `frontend-react/`.
The backend and the original `frontend/` pages are unchanged. See `frontend-react/README.md` to run it and `REACT-GUIDE.md` for the viva notes.
