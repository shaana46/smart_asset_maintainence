import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import NavBar from "./components/NavBar.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import AssetRegistry from "./pages/AssetRegistry.jsx";
import AssetDetail from "./pages/AssetDetail.jsx";
import WorkOrders from "./pages/WorkOrders.jsx";
import AIReview from "./pages/AIReview.jsx";
import Courses from "./pages/Courses.jsx";
import Support from "./pages/Support.jsx";
import Notifications from "./pages/Notifications.jsx";
import AuditLog from "./pages/AuditLog.jsx";

function AppLayout({ children }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <NavBar />
      <main>{children}</main>
    </div>
  );
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <Register />} />

      <Route path="/dashboard" element={
        <ProtectedRoute>
          <AppLayout><Dashboard /></AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/assets" element={
        <ProtectedRoute roles={["maintenance_admin","operations_manager","platform_manager","technician","vendor"]}>
          <AppLayout><AssetRegistry /></AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/assets/:id" element={
        <ProtectedRoute roles={["maintenance_admin","operations_manager","platform_manager","technician","vendor"]}>
          <AppLayout><AssetDetail /></AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/work-orders" element={
        <ProtectedRoute roles={["maintenance_admin","operations_manager","platform_manager","technician"]}>
          <AppLayout><WorkOrders /></AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/ai-review" element={
        <ProtectedRoute roles={["maintenance_admin","operations_manager","platform_manager","technician"]}>
          <AppLayout><AIReview /></AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/courses" element={
        <ProtectedRoute>
          <AppLayout><Courses /></AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/support" element={
        <ProtectedRoute>
          <AppLayout><Support /></AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/notifications" element={
        <ProtectedRoute>
          <AppLayout><Notifications /></AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/audit-log" element={
        <ProtectedRoute roles={["platform_manager","maintenance_admin","operations_manager"]}>
          <AppLayout><AuditLog /></AppLayout>
        </ProtectedRoute>
      } />

      <Route path="/" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
      <Route path="*" element={<Navigate to={user ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}
