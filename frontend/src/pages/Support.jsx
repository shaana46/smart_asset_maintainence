import React, { useEffect, useState, useCallback } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext.jsx";

const STATUS_COLORS = { open:"bg-red-100 text-red-700", in_progress:"bg-yellow-100 text-yellow-700", resolved:"bg-green-100 text-green-700", closed:"bg-slate-100 text-slate-600" };

export default function Support() {
  const { hasRole } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ subject:"", description:"", category:"technical" });
  const [submitting, setSubmitting] = useState(false);
  const [mine, setMine] = useState(true);

  const fetch = useCallback(() => {
    setLoading(true);
    api.get(`/support-tickets?mine=${mine}`).then((r) => setItems(r.data.items)).finally(() => setLoading(false));
  }, [mine]);

  useEffect(fetch, [fetch]);

  async function create(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/support-tickets", form);
      setShowCreate(false);
      setForm({ subject:"", description:"", category:"technical" });
      fetch();
    } catch (err) {
      alert(err.response?.data?.error?.message || "Failed.");
    } finally { setSubmitting(false); }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-xl font-semibold">Support Tickets</h1>
          <p className="text-sm text-slate-500">Raise and track technical, billing, or content issues.</p>
        </div>
        <div className="flex gap-2">
          {hasRole("platform_manager","content_team","instructor") && (
            <button className={`btn-secondary text-sm ${!mine ? "ring-1 ring-brand-500" : ""}`} onClick={() => setMine((v) => !v)}>{mine ? "Show All" : "Show Mine"}</button>
          )}
          <button className="btn-primary text-sm" onClick={() => setShowCreate(true)}>+ New Ticket</button>
        </div>
      </div>

      {showCreate && (
        <div className="card p-5">
          <h2 className="font-semibold text-slate-800 mb-3">New Support Ticket</h2>
          <form onSubmit={create} className="space-y-3">
            <div>
              <label className="label">Subject</label>
              <input className="input" required value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
            </div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {["technical","billing","content","account","other"].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="flex gap-2">
              <button type="submit" disabled={submitting} className="btn-primary">{submitting ? "Submitting…" : "Submit Ticket"}</button>
              <button type="button" className="btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-slate-500">Loading…</div>
      ) : items.length === 0 ? (
        <div className="py-12 text-center text-slate-400">No tickets found.</div>
      ) : (
        <div className="card divide-y divide-slate-100">
          {items.map((t) => (
            <div key={t._id} className="px-4 py-3 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800">{t.subject}</p>
                <div className="flex flex-wrap gap-2 mt-1 text-xs text-slate-400">
                  <span>#{t._id.slice(-6)}</span>
                  <span>{t.category}</span>
                  <span>Raised by: {t.raisedBy?.name}</span>
                  <span>{new Date(t.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
              <span className={`badge shrink-0 ${STATUS_COLORS[t.status] || "bg-slate-100 text-slate-600"}`}>{t.status.replace(/_/g," ")}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
