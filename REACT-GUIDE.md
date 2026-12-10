# React viva guide - Quiz Arena

Run: backend `npm start` (port 5000) + `cd frontend-react && npm install && npm run dev` (port 5173).

## Folder map
```
frontend-react/
  vite.config.js            Vite + Babel plugin + proxy to the backend
  index.html                has <div id="root">
  src/main.jsx              starts React, wraps the app in Router + Context
  src/App.jsx               all routes
  src/api.js                fetch helper (same job as QA.api in old common.js)
  src/context/AuthContext.jsx   logged-in user (Context API)
  src/components/           Navbar, RoomCard, Timer, ScoreBox, StatCard, ProfileCard, Avatar, ProtectedRoute
  src/pages/                Login, Signup, Dashboard, Rooms, QuizRoom, Scorecard
  src/data/rooms.js         the 6 rooms
```
Note: "Rooms" = your 6 quiz topics. "Coins" = your points: the coin wallet starts at your saved total score
and grows by 10 for every correct answer (the server still decides and saves the real score).

## 1. Components
**Files:** `components/Navbar.jsx`, `RoomCard.jsx`, `Timer.jsx`
A component is a function that returns JSX (a piece of UI) and can be reused.
*Viva:* "RoomCard is written once and used 6 times in Rooms.jsx with different data."

## 2. Fragments
**File:** `components/ProtectedRoute.jsx`
`<> ... </>` lets a component return Navbar + page without an extra `<div>`.
*Viva:* "A component can return only one parent element. A Fragment is that parent but adds nothing to the HTML."

## 3. useState
**Files:** `pages/QuizRoom.jsx` (coins, score, answers, current question), `components/Timer.jsx` (seconds)
State = data that changes; when it changes React re-renders the component.
*Viva:* "setCoins(coins + data.points) after a correct answer makes the coin box update by itself."

## 4. useEffect
**Files:** `Timer.jsx` (setInterval + cleanup), `Dashboard.jsx` (load stats), `QuizRoom.jsx` (POST /quiz/start), `Scorecard.jsx`, `AuthContext.jsx` (GET /auth/me)
useEffect runs code after the component is shown. The `[ ]` list says when to run it again; `[]` = only once.
*Viva:* "Timer starts an interval in useEffect and returns clearInterval so old timers are removed."

## 5. Virtual DOM
**Files:** `Timer.jsx`, `main.jsx`
React keeps a light copy of the page in memory, compares old and new copy (diffing) and changes only the difference in the real DOM.
*Viva:* "Every second only the text 00:05 -> 00:06 changes in the browser, not the whole quiz page."

## 6. Babel (JSX)
**Files:** `vite.config.js` (react() plugin), every `.jsx` file
Browsers do not understand JSX. Babel (inside the Vite React plugin) converts it to normal JavaScript.
`<h2>{topic}</h2>` becomes `React.createElement("h2", null, topic)` (or the jsx() function in new React).
*Viva:* "JSX is just a nicer way to write createElement; Babel translates it before the browser runs it."

## 7. Forms, events, controlled components
**Files:** `pages/Login.jsx`, `pages/Signup.jsx`
Each input has `value={state}` and `onChange={(e) => setState(e.target.value)}`. So React state always holds what is typed. `onSubmit` + `event.preventDefault()` stops the page reload and calls the API.
*Viva:* "It is 'controlled' because React, not the DOM, owns the input value."
Other events: `onClick` on options and Next button in `QuizRoom.jsx`.

## 8. Props
**Files:** `Rooms.jsx -> RoomCard.jsx` (room details), `QuizRoom.jsx / Scorecard.jsx -> ScoreBox.jsx` (scores), `Dashboard.jsx -> StatCard.jsx`
Props are inputs from parent to child; the child cannot change them. Functions can be props too (`onStart`).
*Viva:* "Rooms passes title, difficulty and onStart to RoomCard; RoomCard only displays them."

## 9. Props drilling
**Files:** `Dashboard.jsx -> ProfileCard.jsx -> Avatar.jsx`
Dashboard has the user, Avatar needs the name/picture, so the data is passed through ProfileCard by props. Fine for 2 levels, painful for many.
*Viva:* "ProfileCard does not use the picture itself; it only forwards it. That is props drilling."

## 10. Context API
**Files:** `context/AuthContext.jsx` (creates + provides), `main.jsx` (wraps app), `Navbar.jsx`, `ProtectedRoute.jsx`, `QuizRoom.jsx`, `Login.jsx` (use it with useContext)
createContext -> Provider with `value` -> useContext(AuthContext) anywhere.
*Viva:* "Navbar needs the username on every page. With Context it reads it directly instead of every page passing it down."

## 11. React Router DOM
**Files:** `main.jsx` (BrowserRouter), `App.jsx` (Routes/Route), `Navbar.jsx` (NavLink), `Login.jsx` (Link, useNavigate), `QuizRoom.jsx` (useParams), `ProtectedRoute.jsx` (Navigate)
| URL | Page |
|---|---|
| /login, /signup | Login, Signup |
| /dashboard | Dashboard |
| /rooms | Rooms |
| /rooms/:topic | QuizRoom (the game) |
| /scorecard/:id | Scorecard |
*Viva:* "Changing URL swaps the component without reloading, so React state and the Navbar stay alive. `:topic` is read with useParams."

## How React talks to the backend
React -> `api()` in `src/api.js` -> `/api/...` -> Vite proxy -> Express (port 5000) -> MongoDB.
The JWT stays in the HTTP-only cookie; React never touches the token. `ProtectedRoute` asks `/api/auth/me` (through AuthContext) and redirects to /login if the answer is 401.

## Extra viva questions
1. *Why proxy in vite.config.js?* So the browser sees one origin and the cookie works with no backend change (no CORS needed).
2. *Why `key` in `.map()`?* It lets React match list items between renders.
3. *Why does the server, not React, score the quiz?* The browser could be edited; the correct answers never leave the server.
4. *State vs props?* State is owned and changed inside a component; props come from the parent and are read-only.
5. *What if useEffect has no `[]`?* It runs after every render (usually a bug).
