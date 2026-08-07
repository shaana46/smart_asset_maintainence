import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext.jsx";

const ASSET_TYPES = ["web_platform","mobile_platform","content_system","video_infrastructure","assessment_engine","support_tool"];
const STATUSES = ["operational","degraded","at_risk","down","in_maintenance"];
const CRITICALITIES = ["low","medium","high","critical"];
const RISK_COLORS = { low:"bg-green-100 text-green-800", medium:"bg-yellow-100 text-yellow-800", high:"bg-orange-100 text-orange-800", critical:"bg-red-100 text-red-800" };
const STATUS_COLORS = { operational:"bg-green-100 text-green-800", degraded:"bg-yellow-100 text-yellow-800", at_risk:"bg-orange-100 text-orange-800", down:"bg-red-100 text-red-800", in_maintenance:"bg-blue-100 text-blue-800" };

function HealthBar({ score }) {
  const color = score >= 80 ? "bg-green-500" : score >= 60 ? "bg-yellow-400" : score >= 35 ? "bg-orange-500" : "bg-red-500";
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${score}%` }} />
      </div>
      <span className="text-xs text-slate-600">{score}</span>
    </div>
  );
}

export default function AssetRegistry() {
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const canManage = hasRole("maintenance_admin","operations_manager","platform_manager");

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ q:"", assetType:"", status:"", criticality:"", page:1 });

  const fetchAssets = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: 12, ...filters });
    Object.keys(filters).forEach((k) => !filters[k] && params.delete(k));
    api.get(`/assets?${params}`)
      .then((r) => { setItems(r.data.items); setTotal(r.data.total); })
      .catch(() => setError("Failed to load assets."))
      .finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => { fetchAssets(); }, [fetchAssets]);

  function setFilter(key, val) { setFilters((f) => ({ ...f, [key]: val, page: 1 })); }

  const totalPages = Math.ceil(total / 12);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Asset Registry</h1>
          <p className="text-sm text-slate-500">Platform assets — health, status, and risk overview.</p>
        </div>
        {canManage && (
          <Link to="/assets/new" className="btn-primary text-sm">+ Add Asset</Link>
        )}
      </div>

      {/* Filters */}
      <div className="card p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
        <input className="input col-span-1 sm:col-span-2 md:col-span-1" placeholder="Search assets…" value={filters.q} onChange={(e) => setFilter("q", e.target.value)} />
        <select className="input" value={filters.assetType} onChange={(e) => setFilter("assetType", e.target.value)}>
          <option value="">All types</option>
          {ASSET_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g," ")}</option>)}
        </select>
        <select className="input" value={filters.status} onChange={(e) => setFilter("status", e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace(/_/g," ")}</option>)}
        </select>
        <select className="input" value={filters.criticality} onChange={(e) => setFilter("criticality", e.target.value)}>
          <option value="">All criticalities</option>
          {CRITICALITIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button className="btn-secondary text-sm" onClick={() => setFilters({ q:"", assetType:"", status:"", criticality:"", page:1 })}>Clear</button>
      </div>

      {error && <div className="text-red-600 text-sm">{error}</div>}

      {loading ? (
        <div className="text-center py-12 text-slate-500">Loading assets…</div>
      ) : items.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No assets found matching your filters.</div>
      ) : (
        <>
          <p className="text-sm text-slate-500">{total} asset{total !== 1 ? "s" : ""} found</p>
          <div className="card overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {["Name","Type","Location","Criticality","Status","Health Score","Risk","Actions"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-medium text-slate-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((asset) => (
                  <tr key={asset._id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap">
                      <Link to={`/assets/${asset._id}`} className="hover:text-brand-600">{asset.name}</Link>
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{asset.assetType.replace(/_/g," ")}</td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{asset.location}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${RISK_COLORS[asset.criticality]}`}>{asset.criticality}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`badge ${STATUS_COLORS[asset.status] || "bg-slate-100 text-slate-600"}`}>{asset.status.replace(/_/g," ")}</span>
                    </td>
                    <td className="px-4 py-3"><HealthBar score={asset.currentHealthScore} /></td>
                    <td className="px-4 py-3">
                      <span className={`badge ${RISK_COLORS[asset.currentRiskLevel]}`}>{asset.currentRiskLevel}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Link to={`/assets/${asset._id}`} className="text-brand-600 text-xs font-medium hover:underline mr-3">View</Link>
                      {canManage && (
                        <button className="text-xs text-slate-500 hover:text-brand-600 font-medium"
                          onClick={() => api.post(`/ai-runs/assets/${asset._id}/run`).then(fetchAssets)}>
                          Run AI
                        </button>
                      )}
                    </td>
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
