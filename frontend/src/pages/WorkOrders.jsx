import React, { useEffect, useState, useCallback } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext.jsx";

const STATUSES = ["open","assigned","in_progress","diagnosed","repaired","closed","cancelled"];
const PRIORITIES = ["low","medium","high","urgent"];
const PRIORITY_COLORS = { low:"bg-slate-100 text-slate-600", medium:"bg-blue-100 text-blue-700", high:"bg-orange-100 text-orange-700", urgent:"bg-red-100 text-red-700" };
const STATUS_COLORS = { open:"bg-slate-100 text-slate-700", assigned:"bg-blue-100 text-blue-700", in_progress:"bg-indigo-100 text-indigo-700", diagnosed:"bg-yellow-100 text-yellow-700", repaired:"bg-teal-100 text-teal-700", closed:"bg-green-100 text-green-700", cancelled:"bg-red-100 text-red-700" };

function CreateWOModal({ onClose, onCreated }) {
  const [assets, setAssets] = useState([]);
  const [form, setForm] = useState({ asset:"", title:"", description:"", priority:"medium", expectedDowntimeHours:0 });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { api.get("/assets?limit=50").then((r) => setAssets(r.data.items)); }, []);

  async function submit(e) {
    e.preventDefault();
    if (!form.asset || !form.title) { setError("Asset and title are required."); return; }
    setSubmitting(true);
    try {
      await api.post("/work-orders", form);
      onCreated();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Failed to create work order.");
    } finally { setSubmitting(false); }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h2 className="font-semibold text-slate-800">New Work Order</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
        </div>
        <form onSubmit={submit} className="p-5 space-y-3">
          {error && <div className="text-sm text-red-600">{error}</div>}
          <div>
            <label className="label">Asset</label>
            <select className="input" value={form.asset} onChange={(e) => setForm({ ...form, asset: e.target.value })}>
              <option value="">Select asset…</option>
              {assets.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Title</label>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Priority</label>
              <select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Expected Downtime (hrs)</label>
              <input className="input" type="number" min={0} step={0.5} value={form.expectedDowntimeHours} onChange={(e) => setForm({ ...form, expectedDowntimeHours: +e.target.value })} />
            </div>
          </div>
          <div className="flex gap-2 pt-2">
            <button type="submit" disabled={submitting} className="btn-primary flex-1">{submitting ? "Creating…" : "Create"}</button>
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function WorkOrders() {
  const { hasRole, user } = useAuth();
  const canManage = hasRole("maintenance_admin","operations_manager","platform_manager");
  const isTech = hasRole("technician");

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [filters, setFilters] = useState({ status:"", priority:"", page:1 });
  const [actionLoading, setActionLoading] = useState("");

  const fetch = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: 15, ...filters });
    Object.keys(filters).forEach((k) => !filters[k] && params.delete(k));
    api.get(`/work-orders?${params}`)
      .then((r) => { setItems(r.data.items); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => { fetch(); }, [fetch]);

  async function doAction(path, method = "post", body = {}) {
    setActionLoading(path);
    try {
      await api({ method, url: path, data: body });
      fetch();
    } catch (e) {
      alert(e.response?.data?.error?.message || "Action failed.");
    } finally { setActionLoading(""); }
  }

  const totalPages = Math.ceil(total / 15);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-xl font-semibold">Work Orders</h1>
          <p className="text-sm text-slate-500">Manage the repair lifecycle from open to closure.</p>
        </div>
        {canManage && <button className="btn-primary text-sm" onClick={() => setShowCreate(true)}>+ New Work Order</button>}
      </div>

      <div className="card p-4 flex flex-wrap gap-3">
        <select className="input w-auto" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g," ")}</option>)}
        </select>
        <select className="input w-auto" value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value, page: 1 })}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {loading ? <div className="py-12 text-center text-slate-500">Loading…</div> : (
        <>
          <div className="card divide-y divide-slate-100">
            {items.length === 0 && <div className="py-12 text-center text-slate-400">No work orders found.</div>}
            {items.map((wo) => (
              <div key={wo._id} className="p-4 flex flex-wrap items-start gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className={`badge ${PRIORITY_COLORS[wo.priority]}`}>{wo.priority}</span>
                    <span className={`badge ${STATUS_COLORS[wo.status] || "bg-slate-100 text-slate-600"}`}>{wo.status.replace(/_/g," ")}</span>
                    {wo.asset && <span className="text-xs text-slate-400">{wo.asset.name}</span>}
                  </div>
                  <p className="text-sm font-medium text-slate-800">{wo.title}</p>
                  {wo.description && <p className="text-xs text-slate-500 mt-0.5 truncate">{wo.description}</p>}
                  <div className="flex flex-wrap gap-3 mt-2 text-xs text-slate-400">
                    {wo.assignedTechnician && <span>Assigned: {wo.assignedTechnician.name}</span>}
                    {wo.expectedDowntimeHours > 0 && <span>Expected downtime: {wo.expectedDowntimeHours}h</span>}
                    <span>Created: {new Date(wo.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0 text-xs">
                  {canManage && wo.status === "open" && (
                    <button className="btn-primary text-xs" onClick={() => doAction(`/work-orders/${wo._id}/assign`, "post", { technicianId: user._id, requiredSkill: "backend_engineer" })}>{actionLoading === `/work-orders/${wo._id}/assign` ? "…" : "Assign to me"}</button>
                  )}
                  {isTech && wo.status === "assigned" && String(wo.assignedTechnician?._id) === String(user._id) && (
                    <button className="btn-primary text-xs" onClick={() => doAction(`/work-orders/${wo._id}/acknowledge`)}>{actionLoading === `/work-orders/${wo._id}/acknowledge` ? "…" : "Acknowledge"}</button>
                  )}
                  {canManage && wo.status !== "closed" && wo.status !== "cancelled" && (
                    <button className="btn-secondary text-xs" onClick={() => { const notes = prompt("Closure notes:"); if (notes !== null) doAction(`/work-orders/${wo._id}/close`, "post", { notes }); }}>{actionLoading === `/work-orders/${wo._id}/close` ? "…" : "Close"}</button>
                  )}
                </div>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <button className="btn-secondary text-sm" disabled={filters.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>← Prev</button>
              <span className="px-4 py-2 text-sm text-slate-600">Page {filters.page} of {totalPages}</span>
              <button className="btn-secondary text-sm" disabled={filters.page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Next →</button>
            </div>
          )}
        </>
      )}
      {showCreate && <CreateWOModal onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); fetch(); }} />}
    </div>
  );
}
