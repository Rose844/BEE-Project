import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Rooms from "./pages/Rooms.jsx";
import QuizRoom from "./pages/QuizRoom.jsx";
import Scorecard from "./pages/Scorecard.jsx";

// One URL -> one page component (React Router DOM)
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      {/* public pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      {/* pages that need a logged-in user */}
      <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/rooms" element={<ProtectedRoute><Rooms /></ProtectedRoute>} />
      <Route path="/rooms/:topic" element={<ProtectedRoute><QuizRoom /></ProtectedRoute>} />
      <Route path="/scorecard/:id" element={<ProtectedRoute><Scorecard /></ProtectedRoute>} />

      {/* anything else */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
