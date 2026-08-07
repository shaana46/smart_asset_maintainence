import React, { useEffect, useState, useCallback } from "react";
import api from "../api/client";
import { useAuth } from "../context/AuthContext.jsx";

const RISK_COLORS = { low:"bg-green-100 text-green-800", medium:"bg-yellow-100 text-yellow-800", high:"bg-orange-100 text-orange-800", critical:"bg-red-100 text-red-800" };
const STATUS_COLORS = { pending_review:"bg-amber-100 text-amber-700", approved:"bg-green-100 text-green-700", rejected:"bg-red-100 text-red-700", overridden:"bg-purple-100 text-purple-700", auto_logged:"bg-slate-100 text-slate-600" };
const CONFIDENCE_COLOR = (c) => c >= 0.8 ? "text-green-700" : c >= 0.6 ? "text-yellow-600" : "text-red-600";

function AIRunCard({ run, onRefresh, canReview }) {
  const [decision, setDecision] = useState("");
  const [overrideReason, setOverrideReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (!decision) return;
    if (decision === "overridden" && !overrideReason.trim()) { setError("Override reason is required."); return; }
    setSubmitting(true); setError("");
    try {
      await api.post(`/ai-runs/${run._id}/review`, { decision, overrideReason });
      onRefresh();
    } catch (e) {
      setError(e.response?.data?.error?.message || "Review failed.");
    } finally { setSubmitting(false); }
  }

  const o = run.output;
  return (
    <div className="card p-5 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-800">{run.asset?.name ?? "Unknown Asset"}</p>
          <p className="text-xs text-slate-400">{run.asset?.assetType?.replace(/_/g," ")} · {run.runType.replace(/_/g," ")} · {run.modelVersion}</p>
        </div>
        <div className="flex gap-2">
          <span className={`badge ${STATUS_COLORS[run.status] || "bg-slate-100 text-slate-600"}`}>{run.status.replace(/_/g," ")}</span>
          {o?.riskLevel && <span className={`badge ${RISK_COLORS[o.riskLevel]}`}>{o.riskLevel}</span>}
        </div>
      </div>

      {/* Outputs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm bg-slate-50 rounded-md p-3">
        {o?.healthScore != null && <div><p className="text-xs text-slate-500">Health Score</p><p className="font-semibold">{o.healthScore}/100</p></div>}
        {o?.confidence != null && <div><p className="text-xs text-slate-500">Confidence</p><p className={`font-semibold ${CONFIDENCE_COLOR(o.confidence)}`}>{Math.round(o.confidence * 100)}%</p></div>}
        {o?.remainingUsefulLifeDays != null && <div><p className="text-xs text-slate-500">Est. RUL</p><p className="font-semibold">{o.remainingUsefulLifeDays} days</p></div>}
        {o?.anomalyDetected != null && <div><p className="text-xs text-slate-500">Anomaly</p><p className={`font-semibold ${o.anomalyDetected ? "text-red-600" : "text-green-700"}`}>{o.anomalyDetected ? "Detected" : "None"}</p></div>}
      </div>

      {/* Explanation - no hidden chain of thought, observable inputs only */}
      <div>
        <p className="text-xs font-medium text-slate-600 mb-1">Explanation (based on observable inputs)</p>
        <p className="text-sm text-slate-700 bg-blue-50 border border-blue-100 rounded px-3 py-2">{o?.explanation}</p>
      </div>

      {/* Recommended action */}
      {o?.recommendedAction?.summary && (
        <div>
          <p className="text-xs font-medium text-slate-600 mb-1">Recommended Action</p>
          <p className="text-sm text-slate-700">{o.recommendedAction.summary}</p>
          <div className="flex flex-wrap gap-3 mt-1 text-xs text-slate-500">
            {o.recommendedAction.requiredSkill && <span>Skill: {o.recommendedAction.requiredSkill.replace(/_/g," ")}</span>}
            {o.recommendedAction.expectedDowntimeHours > 0 && <span>Downtime: {o.recommendedAction.expectedDowntimeHours}h</span>}
            {o.recommendedAction.priority && <span>Priority: {o.recommendedAction.priority}</span>}
          </div>
        </div>
      )}

      {/* Source data snapshot */}
      <details className="text-xs">
        <summary className="text-slate-500 cursor-pointer hover:text-slate-700">Source data snapshot</summary>
        <pre className="mt-2 bg-slate-50 rounded p-2 overflow-x-auto text-slate-600">{JSON.stringify(run.inputSnapshot, null, 2)}</pre>
      </details>

      <p className="text-xs text-slate-400">Generated {new Date(run.createdAt).toLocaleString()}</p>

      {/* Review workflow - authorised users only, pending items only */}
      {canReview && run.status === "pending_review" && (
        <div className="border-t border-slate-100 pt-4 space-y-3">
          <p className="text-sm font-medium text-slate-700">Authorised Review Decision</p>
          <p className="text-xs text-slate-500">AI recommendations never take effect automatically. Your decision is required before any action is triggered.</p>
          {error && <div className="text-xs text-red-600">{error}</div>}
          <div className="flex gap-2">
            {["approved","rejected","overridden"].map((d) => (
              <button key={d} onClick={() => setDecision(d)} className={`text-xs px-3 py-1.5 rounded-md border font-medium transition-colors ${decision === d ? d === "approved" ? "bg-green-600 text-white border-green-600" : d === "rejected" ? "bg-red-600 text-white border-red-600" : "bg-purple-600 text-white border-purple-600" : "border-slate-300 text-slate-600 hover:bg-slate-50"}`}>
                {d.charAt(0).toUpperCase() + d.slice(1)}
              </button>
            ))}
          </div>
          {decision === "overridden" && (
            <div>
              <label className="label">Override Reason (required)</label>
              <textarea className="input" rows={2} placeholder="Explain why you're overriding this recommendation…" value={overrideReason} onChange={(e) => setOverrideReason(e.target.value)} />
            </div>
          )}
          {decision && (
            <button className="btn-primary text-sm" disabled={submitting} onClick={submit}>{submitting ? "Submitting…" : `Confirm ${decision}`}</button>
          )}
        </div>
      )}

      {/* Show previous review decision */}
      {run.status !== "pending_review" && run.status !== "auto_logged" && (
        <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
          Decision: <span className="font-medium text-slate-700">{run.reviewDecision}</span>
          {run.overrideReason && <span> — Reason: {run.overrideReason}</span>}
          {run.reviewedAt && <span> at {new Date(run.reviewedAt).toLocaleString()}</span>}
        </div>
      )}
    </div>
  );
}

export default function AIReview() {
  const { hasRole } = useAuth();
  const canReview = hasRole("platform_manager","maintenance_admin","operations_manager");

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status:"pending_review", runType:"" });
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const fetch = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({ limit: 10, page, ...filters });
    Object.keys(filters).forEach((k) => !filters[k] && params.delete(k));
    api.get(`/ai-runs?${params}`)
      .then((r) => { setItems(r.data.items); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  }, [filters, page]);

  useEffect(() => { fetch(); }, [fetch]);

  const totalPages = Math.ceil(total / 10);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
      <div>
        <h1 className="text-xl font-semibold">AI Predictions & Review</h1>
        <p className="text-sm text-slate-500">AI acts as decision-support only. All high-impact recommendations require authorised review before any action is taken.</p>
      </div>

      <div className="card p-4 flex flex-wrap gap-3">
        <select className="input w-auto" value={filters.status} onChange={(e) => { setFilters({ ...filters, status: e.target.value }); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="pending_review">Pending Review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="overridden">Overridden</option>
          <option value="auto_logged">Auto Logged</option>
        </select>
        <select className="input w-auto" value={filters.runType} onChange={(e) => { setFilters({ ...filters, runType: e.target.value }); setPage(1); }}>
          <option value="">All types</option>
          <option value="health_score">Health Score</option>
          <option value="repair_note_summary">Repair Note Summary</option>
        </select>
      </div>

      {!canReview && (
        <div className="rounded-md bg-amber-50 border border-amber-200 px-4 py-2 text-sm text-amber-700">
          You can view AI outputs, but your role is not authorised to approve, reject, or override recommendations.
        </div>
      )}

      {loading ? <div className="py-12 text-center text-slate-500">Loading AI runs…</div> : (
        <>
          <p className="text-sm text-slate-500">{total} result{total !== 1 ? "s" : ""}</p>
          {items.length === 0 ? <div className="py-12 text-center text-slate-400">No AI runs found.</div> : (
            <div className="space-y-4">
              {items.map((run) => <AIRunCard key={run._id} run={run} onRefresh={fetch} canReview={canReview} />)}
            </div>
          )}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <button className="btn-secondary text-sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
              <span className="px-4 py-2 text-sm text-slate-600">Page {page} of {totalPages}</span>
              <button className="btn-secondary text-sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
