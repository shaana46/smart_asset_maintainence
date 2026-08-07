import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ children, roles }) {
  const { user, loading, hasRole } = useAuth();

  if (loading) return <div className="p-8 text-center text-slate-500">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && roles.length > 0 && !hasRole(...roles)) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-700 font-medium">You don't have access to this page.</p>
        <p className="text-slate-500 text-sm mt-1">Your role doesn't include the permissions required here.</p>
      </div>
    );
  }
  return children;
}
