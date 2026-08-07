import React, { useEffect, useState, useCallback } from "react";
import api from "../api/client";

const ACTION_COLORS = {
  login:"bg-blue-100 text-blue-700", data_access:"bg-slate-100 text-slate-600", create:"bg-green-100 text-green-700",
  update:"bg-yellow-100 text-yellow-700", delete:"bg-red-100 text-red-700", export:"bg-purple-100 text-purple-700",
  ai_execution:"bg-indigo-100 text-indigo-700", ai_approval:"bg-green-100 text-green-700", ai_rejection:"bg-red-100 text-red-700",
  ai_override:"bg-orange-100 text-orange-700", config_change:"bg-pink-100 text-pink-700",
};

export default function AuditLog() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ action:"", entityType:"", page:1 });

  const fetch = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: 20, ...filters });
    Object.keys(filters).forEach((k) => !filters[k] && params.delete(k));
    api.get(`/audit-logs?${params}`)
      .then((r) => { setItems(r.data.items); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(fetch, [fetch]);

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Audit Logs</h1>
        <p className="text-sm text-slate-500">Append-only record of all material system events. Read-only for all users.</p>
      </div>

      <div className="card p-4 flex flex-wrap gap-3">
        <select className="input w-auto" value={filters.action} onChange={(e) => setFilters({ ...filters, action: e.target.value, page: 1 })}>
          <option value="">All actions</option>
          {["login","data_access","create","update","delete","export","ai_execution","ai_approval","ai_rejection","ai_override","config_change"].map((a) => (
            <option key={a} value={a}>{a.replace(/_/g," ")}</option>
          ))}
        </select>
        <input className="input w-48" placeholder="Entity type…" value={filters.entityType} onChange={(e) => setFilters({ ...filters, entityType: e.target.value, page: 1 })} />
        <button className="btn-secondary text-sm" onClick={() => setFilters({ action:"", entityType:"", page:1 })}>Clear</button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-slate-500">Loading…</div>
      ) : (
        <>
          <p className="text-sm text-slate-500">{total} records</p>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {["Timestamp","Actor","Action","Entity","Details"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">No audit records found.</td></tr>
                )}
                {items.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">{log.actor?.name ?? "system"}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`badge text-xs ${ACTION_COLORS[log.action] || "bg-slate-100 text-slate-600"}`}>{log.action?.replace(/_/g," ")}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{log.entityType}</td>
                    <td className="px-4 py-3 text-xs text-slate-400 max-w-xs truncate">{log.entityId?.toString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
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
    </div>
  );
}
