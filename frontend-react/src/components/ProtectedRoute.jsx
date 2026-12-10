import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import Navbar from "./Navbar.jsx";

// Wraps every page that needs a login (like requireAuth() in your old common.js).
export default function ProtectedRoute({ children }) {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return <p className="page-message">Loading...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Fragment <>...</>: returns the Navbar AND the page without adding an extra <div>
  return (
    <>
      <Navbar />
      {children}
    </>
  );
}
