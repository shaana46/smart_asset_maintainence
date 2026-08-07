import React, { useEffect, useState } from "react";
import api from "../api/client";

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  function fetch() {
    setLoading(true);
    api.get("/notifications").then((r) => setItems(r.data.items)).finally(() => setLoading(false));
  }

  useEffect(fetch, []);

  async function markRead(id) {
    await api.patch(`/notifications/${id}/read`);
    fetch();
  }

  async function markAllRead() {
    const unread = items.filter((n) => !n.read);
    await Promise.all(unread.map((n) => api.patch(`/notifications/${n._id}/read`)));
    fetch();
  }

  const unreadCount = items.filter((n) => !n.read).length;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Notifications</h1>
          <p className="text-sm text-slate-500">{unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}</p>
        </div>
        {unreadCount > 0 && <button className="btn-secondary text-sm" onClick={markAllRead}>Mark all read</button>}
      </div>

      {loading ? (
        <div className="py-12 text-center text-slate-500">Loading…</div>
      ) : items.length === 0 ? (
        <div className="py-12 text-center text-slate-400">No notifications yet.</div>
      ) : (
        <div className="card divide-y divide-slate-100">
          {items.map((n) => (
            <div key={n._id} className={`flex items-start gap-3 px-4 py-3 ${!n.read ? "bg-brand-50" : ""}`}>
              <div className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${!n.read ? "bg-brand-500" : "bg-transparent"}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-800">{n.message}</p>
                <p className="text-xs text-slate-400 mt-0.5">{new Date(n.createdAt).toLocaleString()} · {n.type.replace(/_/g," ")}</p>
              </div>
              {!n.read && (
                <button className="text-xs text-brand-600 font-medium shrink-0 hover:underline" onClick={() => markRead(n._id)}>Mark read</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
