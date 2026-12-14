import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import Navbar from "./Navbar.jsx";

 
export default function ProtectedRoute({ children }) {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return <p className="page-message">Loading...</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

   
  return (
    <>
      <Navbar />
      {children}
    </>
  );
}
