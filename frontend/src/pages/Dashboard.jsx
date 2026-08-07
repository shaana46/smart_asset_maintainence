import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext.jsx";

const RISK_COLORS = { low: "bg-green-100 text-green-800", medium: "bg-yellow-100 text-yellow-800", high: "bg-orange-100 text-orange-800", critical: "bg-red-100 text-red-800" };
const STATUS_COLORS = { operational: "bg-green-100 text-green-800", degraded: "bg-yellow-100 text-yellow-800", at_risk: "bg-orange-100 text-orange-800", down: "bg-red-100 text-red-800", in_maintenance: "bg-blue-100 text-blue-800" };

function StatCard({ label, value, sub, color = "text-slate-900" }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${color}`}>{value ?? "—"}</p>
      {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
    </div>
  );
}

export default function Dashboard() {
  const { user, hasRole } = useAuth();
  const [data, setData] = useState(null);
  const [assets, setAssets] = useState([]);
  const [workOrders, setWorkOrders] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.get("/dashboard"),
      hasRole("maintenance_admin", "operations_manager", "platform_manager", "technician") ? api.get("/assets?limit=6&sortBy=currentHealthScore&sortDir=asc") : Promise.resolve(null),
      hasRole("maintenance_admin", "operations_manager", "platform_manager", "technician") ? api.get("/work-orders?limit=5") : Promise.resolve(null),
      api.get("/notifications"),
    ])
      .then(([dash, assetRes, woRes, notifRes]) => {
        setData(dash.data);
        if (assetRes) setAssets(assetRes.data.items);
        if (woRes) setWorkOrders(woRes.data.items);
        setNotifications(notifRes.data.items.filter((n) => !n.read).slice(0, 5));
      })
      .catch(() => setError("Failed to load dashboard data."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-center text-slate-500">Loading dashboard...</div>;
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;

  const ao = data?.assetOps;
  const lms = data?.lmsOps;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500 mt-0.5">Welcome back, {user.name}. Here's your operational overview.</p>
      </div>

      {notifications.length > 0 && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-amber-800">You have {notifications.length} unread notification{notifications.length > 1 ? "s" : ""}</p>
            <p className="text-xs text-amber-700 mt-0.5">{notifications[0].message}</p>
          </div>
          <Link to="/notifications" className="btn-secondary text-xs shrink-0">View all</Link>
        </div>
      )}

      {ao && (
        <section>
          <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-3">Asset Operations</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="Open Work Orders" value={ao.openWorkOrders} color={ao.openWorkOrders > 5 ? "text-red-600" : "text-slate-900"} />
            <StatCard label="AI Reviews Pending" value={ao.pendingAIReviews} color={ao.pendingAIReviews > 0 ? "text-amber-600" : "text-slate-900"} />
            <StatCard label="WOs Closed (30d)" value={ao.workOrdersClosedLast30Days} />
            <StatCard label="Asset Status Breakdown" value={ao.byStatus?.find((s) => s._id === "operational")?.count ?? 0} sub="operational assets" color="text-green-700" />
          </div>

          {ao.byStatus?.length > 0 && (
            <div className="mt-4 card p-4">
              <p className="text-sm font-medium text-slate-700 mb-3">Assets by Status</p>
              <div className="flex flex-wrap gap-2">
                {ao.byStatus.map((s) => (
                  <span key={s._id} className={`badge ${STATUS_COLORS[s._id] || "bg-slate-100 text-slate-700"}`}>
                    {s._id} ({s.count})
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {lms && (
        <section>
          <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-3">Learning Platform</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="Published Courses" value={lms.publishedCourses} />
            <StatCard label="Active Enrolments" value={lms.activeEnrolments} />
            <StatCard label="Completions" value={lms.completedEnrolments} color="text-green-700" />
            <StatCard label="Open Support Tickets" value={lms.openTickets} color={lms.openTickets > 10 ? "text-amber-600" : "text-slate-900"} />
          </div>
        </section>
      )}

      {data?.learner && (
        <section>
          <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide mb-3">Your Learning</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <StatCard label="My Active Enrolments" value={data.learner.myActiveEnrolments} />
          </div>
          <div className="mt-3">
            <Link to="/courses" className="btn-primary text-sm">Browse Courses</Link>
          </div>
        </section>
      )}

      {assets.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide">At-Risk Assets</h2>
            <Link to="/assets" className="text-xs text-brand-600 font-medium">View all →</Link>
          </div>
          <div className="card divide-y divide-slate-100">
            {assets.map((asset) => (
              <div key={asset._id} className="flex items-center justify-between px-4 py-3 gap-4">
                <div>
                  <Link to={`/assets/${asset._id}`} className="text-sm font-medium text-slate-800 hover:text-brand-600">{asset.name}</Link>
                  <p className="text-xs text-slate-400">{asset.assetType.replace(/_/g, " ")} • {asset.location}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`badge ${RISK_COLORS[asset.currentRiskLevel] || "bg-slate-100 text-slate-700"}`}>{asset.currentRiskLevel}</span>
                  <span className="text-sm font-semibold text-slate-700">{asset.currentHealthScore}/100</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {workOrders.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-slate-600 uppercase tracking-wide">Recent Work Orders</h2>
            <Link to="/work-orders" className="text-xs text-brand-600 font-medium">View all →</Link>
          </div>
          <div className="card divide-y divide-slate-100">
            {workOrders.map((wo) => (
              <div key={wo._id} className="flex items-center justify-between px-4 py-3 gap-4">
                <div>
                  <p className="text-sm font-medium text-slate-800">{wo.title}</p>
                  <p className="text-xs text-slate-400">{wo.asset?.name}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <span className={`badge ${wo.priority === "urgent" ? "bg-red-100 text-red-700" : wo.priority === "high" ? "bg-orange-100 text-orange-700" : "bg-slate-100 text-slate-600"}`}>{wo.priority}</span>
                  <span className="badge bg-slate-100 text-slate-600">{wo.status.replace(/_/g, " ")}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
