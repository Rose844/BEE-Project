import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import "./style.css";
import "./extra.css";

// React builds a Virtual DOM from <App /> and renders it inside <div id="root">.
// BrowserRouter  -> lets us have many pages (URLs) without reloading
// AuthProvider   -> makes the logged-in user available to every component (Context API)
ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
    </AuthProvider>
  </BrowserRouter>
);
