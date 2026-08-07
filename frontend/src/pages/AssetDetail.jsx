import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import api from "../api/client";
import { useAuth } from "../context/AuthContext.jsx";

const RISK_COLORS = { low:"bg-green-100 text-green-800", medium:"bg-yellow-100 text-yellow-800", high:"bg-orange-100 text-orange-800", critical:"bg-red-100 text-red-800" };
const STATUS_COLORS = { operational:"bg-green-100 text-green-800", degraded:"bg-yellow-100 text-yellow-800", at_risk:"bg-orange-100 text-orange-800", down:"bg-red-100 text-red-800", in_maintenance:"bg-blue-100 text-blue-800" };

function Section({ title, children }) {
  return (
    <section className="card">
      <div className="px-4 py-3 border-b border-slate-100"><h2 className="text-sm font-semibold text-slate-700">{title}</h2></div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-start justify-between py-1.5 text-sm border-b border-slate-50 last:border-0">
      <span className="text-slate-500 shrink-0 w-40">{label}</span>
      <span className="text-slate-800 text-right">{value ?? "—"}</span>
    </div>
  );
}

export default function AssetDetail() {
  const { id } = useParams();
  const { hasRole } = useAuth();
  const canManage = hasRole("maintenance_admin","operations_manager","platform_manager");
  const canTech = hasRole("technician");

  const [data, setData] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/assets/${id}`)
      .then((r) => setData(r.data))
      .catch(() => setError("Asset not found or you don't have access."))
      .finally(() => setLoading(false));
  }, [id]);

  async function runAI() {
    setAiLoading(true); setAiError(""); setAiResult(null);
    try {
      const r = await api.post(`/ai-runs/assets/${id}/run`);
      setAiResult(r.data.aiRun);
    } catch (e) {
      setAiError(e.response?.data?.error?.message || "AI assessment failed.");
    } finally {
      setAiLoading(false);
    }
  }

  if (loading) return <div className="p-8 text-center text-slate-500">Loading asset…</div>;
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>;

  const { asset, recentTelemetry, recentInspections, openWorkOrders } = data;

  // Group telemetry by metric for mini charts
  const metricGroups = {};
  for (const t of recentTelemetry) {
    if (!metricGroups[t.metric]) metricGroups[t.metric] = [];
    metricGroups[t.metric].push({ time: new Date(t.recordedAt).toLocaleTimeString(), value: t.value });
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
      {/* Breadcrumb */}
      <nav className="text-xs text-slate-400">
        <Link to="/assets" className="hover:text-brand-600">Assets</Link> › <span className="text-slate-700">{asset.name}</span>
      </nav>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{asset.name}</h1>
          <div className="flex flex-wrap gap-2 mt-2">
            <span className={`badge ${STATUS_COLORS[asset.status] || "bg-slate-100 text-slate-600"}`}>{asset.status.replace(/_/g," ")}</span>
            <span className={`badge ${RISK_COLORS[asset.criticality]}`}>{asset.criticality} criticality</span>
            <span className={`badge ${RISK_COLORS[asset.currentRiskLevel]}`}>Risk: {asset.currentRiskLevel}</span>
            <span className="badge bg-slate-100 text-slate-700">Health: {asset.currentHealthScore}/100</span>
          </div>
        </div>
        {(canManage || canTech) && (
          <button onClick={runAI} disabled={aiLoading} className="btn-primary text-sm">
            {aiLoading ? "Running AI…" : "Run AI Assessment"}
          </button>
        )}
      </div>

      {/* AI Result */}
      {aiResult && (
        <div className="rounded-lg border border-brand-200 bg-brand-50 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-brand-800">AI Assessment Result</p>
            <span className="text-xs text-slate-500">{aiResult.modelVersion} · {new Date(aiResult.createdAt).toLocaleString()}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div><p className="text-xs text-slate-500">Health Score</p><p className="font-semibold">{aiResult.output.healthScore}/100</p></div>
            <div><p className="text-xs text-slate-500">Risk Level</p><p className={`font-semibold ${aiResult.output.riskLevel === "critical" ? "text-red-600" : aiResult.output.riskLevel === "high" ? "text-orange-600" : "text-green-700"}`}>{aiResult.output.riskLevel}</p></div>
            <div><p className="text-xs text-slate-500">Confidence</p><p className="font-semibold">{Math.round(aiResult.output.confidence * 100)}%</p></div>
            <div><p className="text-xs text-slate-500">Est. RUL</p><p className="font-semibold">{aiResult.output.remainingUsefulLifeDays}d</p></div>
          </div>
          <p className="text-sm text-slate-700">{aiResult.output.explanation}</p>
          {aiResult.status === "pending_review" && (
            <p className="text-xs font-medium text-amber-700 bg-amber-100 rounded px-2 py-1 inline-block">⚠ Pending authorised reviewer decision</p>
          )}
          <Link to="/ai-review" className="text-xs text-brand-600 font-medium hover:underline">Go to AI Review →</Link>
        </div>
      )}
      {aiError && <div className="text-sm text-red-600">{aiError}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Section title="Asset Information">
          <InfoRow label="Type" value={asset.assetType.replace(/_/g," ")} />
          <InfoRow label="Location" value={asset.location} />
          <InfoRow label="Owner" value={asset.owner?.name} />
          <InfoRow label="Runtime (hours)" value={asset.runtimeHours?.toLocaleString()} />
          <InfoRow label="Spare Parts" value={asset.sparePartStatus?.replace(/_/g," ")} />
          <InfoRow label="Warranty Expiry" value={asset.warrantyExpiry ? new Date(asset.warrantyExpiry).toLocaleDateString() : null} />
          <InfoRow label="Purchase Date" value={asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : null} />
          <InfoRow label="Added" value={new Date(asset.createdAt).toLocaleDateString()} />
        </Section>

        <Section title="Sensor / Telemetry Trends">
          {Object.keys(metricGroups).length === 0 ? (
            <p className="text-sm text-slate-400">No telemetry data yet.</p>
          ) : (
            <div className="space-y-4">
              {Object.entries(metricGroups).slice(0, 4).map(([metric, points]) => (
                <div key={metric}>
                  <p className="text-xs font-medium text-slate-600 mb-1">{metric.replace(/_/g," ")}</p>
                  <ResponsiveContainer width="100%" height={60}>
                    <LineChart data={points.slice(-20)}>
                      <XAxis dataKey="time" hide />
                      <YAxis hide domain={["auto","auto"]} />
                      <Tooltip contentStyle={{ fontSize: 11 }} />
                      <Line type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={1.5} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ))}
            </div>
          )}
        </Section>
      </div>

      {/* Inspection History */}
      <Section title={`Inspection History (${recentInspections.length})`}>
        {recentInspections.length === 0 ? (
          <p className="text-sm text-slate-400">No inspections recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {recentInspections.map((insp) => (
              <div key={insp._id} className={`rounded-md border px-3 py-2 ${insp.result === "fail" ? "border-red-200 bg-red-50" : insp.result === "needs_followup" ? "border-amber-200 bg-amber-50" : "border-green-200 bg-green-50"}`}>
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700">Inspector: {insp.inspector?.name}</span>
                  <span className="text-slate-500">{new Date(insp.createdAt).toLocaleDateString()}</span>
                </div>
                {insp.findings && <p className="text-sm text-slate-600 mt-1">{insp.findings}</p>}
                <span className={`badge mt-1 ${insp.result === "fail" ? "bg-red-100 text-red-700" : insp.result === "needs_followup" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}`}>{insp.result.replace(/_/g," ")}</span>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Open Work Orders */}
      <Section title={`Open Work Orders (${openWorkOrders.length})`}>
        {openWorkOrders.length === 0 ? (
          <p className="text-sm text-slate-400">No open work orders.</p>
        ) : (
          <div className="space-y-2">
            {openWorkOrders.map((wo) => (
              <div key={wo._id} className="flex items-center justify-between text-sm border border-slate-100 rounded-md px-3 py-2">
                <span className="text-slate-800 font-medium">{wo.title}</span>
                <div className="flex gap-2">
                  <span className={`badge ${wo.priority === "urgent" ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"}`}>{wo.priority}</span>
                  <span className="badge bg-slate-100 text-slate-600">{wo.status.replace(/_/g," ")}</span>
                </div>
              </div>
            ))}
          </div>
        )}
        {canManage && (
          <Link to="/work-orders" className="mt-3 inline-block text-xs text-brand-600 font-medium hover:underline">Manage work orders →</Link>
        )}
      </Section>
    </div>
  );
}
