# Quiz Arena - React (Vite) frontend

This folder is the new React frontend. Your backend and your original HTML pages are NOT changed.

## Run it (two terminals)

```bash
# terminal 1 - backend (same as before)
cd backend
npm start                # http://localhost:5000

# terminal 2 - React
cd frontend-react
npm install
npm run dev              # http://localhost:5173  <- open THIS one
```

Vite forwards /api, /uploads and your old pages (/html/...) to the backend on port 5000 (see vite.config.js),
so the JWT cookie, MongoDB and the quiz logic work exactly as before.

## React pages (new)         Old HTML pages (unchanged, linked from the Navbar)
/login /signup               Leaderboard, Players, Profile, Settings, About, Admin
/dashboard /rooms
/rooms/:topic (the game)
/scorecard/:id

`npm run build` creates frontend-react/dist (production build).
