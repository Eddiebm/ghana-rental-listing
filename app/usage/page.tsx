"use client";
import { useEffect, useState } from "react";

interface FeatureCost {
  feature: string;
  inputK: number;
  outputK: number;
  frequency: string;
  costPerCall: number;
}

interface UsageData {
  provider: string;
  model: string;
  totalSpent: number;
  creditLimit: number | null;
  remaining: number | null;
  estimatedDailyCost: number;
  featureBreakdown: FeatureCost[];
  pricing: { inputPerM: number; outputPerM: number };
  keyLabel: string | null;
}

function fmtCost(n: number, decimals = 4) {
  return `$${n.toFixed(decimals)}`;
}

export default function UsagePage() {
  const [data, setData]     = useState<UsageData | null>(null);
  const [error, setError]   = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/usage")
      .then(r => r.json())
      .then(j => { if (j.error) setError(j.error); else setData(j); })
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-5 py-8 space-y-6">
      <div>
        <h1 className="text-xl font-semibold">API Usage</h1>
        <p className="text-xs text-[#555] mt-1">OpenRouter · anthropic/claude-sonnet-4.5</p>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-[#555]">
          <div className="w-4 h-4 border border-[#333] border-t-transparent rounded-full animate-spin" />
          Loading…
        </div>
      )}

      {error && (
        <div className="rounded-xl px-4 py-3 text-sm text-red-400 font-mono"
          style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)" }}>
          {error}
        </div>
      )}

      {data && (
        <>
          {/* Top stats */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <StatCard label="Total spent" value={fmtCost(data.totalSpent, 2)} sub="lifetime" />
            <StatCard
              label="Est. daily cost"
              value={fmtCost(data.estimatedDailyCost, 4)}
              sub="auto-replies only"
            />
            <StatCard
              label="Est. monthly"
              value={fmtCost(data.estimatedDailyCost * 30, 2)}
              sub="at current rate"
            />
            {data.creditLimit != null && (
              <StatCard
                label="Credit remaining"
                value={fmtCost(data.remaining ?? 0, 2)}
                sub={`of ${fmtCost(data.creditLimit, 2)} limit`}
              />
            )}
            <StatCard label="Input rate"  value={`$${data.pricing.inputPerM}/M`}  sub="input tokens" />
            <StatCard label="Output rate" value={`$${data.pricing.outputPerM}/M`} sub="output tokens" />
          </div>

          {/* What it means */}
          <div className="rounded-xl px-4 py-4 space-y-1"
            style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
            <p className="text-xs uppercase tracking-widest text-[#444] mb-3">What This Means</p>
            <p className="text-sm text-[#888] leading-relaxed">
              Frank auto-replies to new FurnishedFinder emails across all 3 inboxes.
              At <strong className="text-white">~6 new inquiries/day</strong> that costs roughly{" "}
              <strong className="text-white">{fmtCost(data.estimatedDailyCost, 3)}/day</strong> — about{" "}
              <strong className="text-white">{fmtCost(data.estimatedDailyCost * 30, 2)}/month</strong>.
              One booking covers months of API spend.
            </p>
            <p className="text-sm text-[#555] mt-2 leading-relaxed">
              On-demand features (Insights, Deep Dive, Market Scan) only cost when you click Run.
              They don&apos;t run in the background.
            </p>
          </div>

          {/* Per-feature breakdown */}
          <div>
            <p className="text-xs uppercase tracking-widest text-[#444] mb-3">Cost Per Feature</p>
            <div className="rounded-xl overflow-hidden" style={{ border: "1px solid var(--border)" }}>
              {data.featureBreakdown.map((f, i) => (
                <div key={i}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                  style={{
                    borderBottom: i < data.featureBreakdown.length - 1 ? "1px solid var(--border)" : undefined,
                    background: i % 2 === 0 ? "var(--bg-card)" : "transparent",
                  }}>
                  <div>
                    <p className="text-[13px] font-medium">{f.feature}</p>
                    <p className="text-[11px] text-[#555] font-mono">{f.frequency}</p>
                  </div>
                  <span className="font-mono text-[13px] text-green-400">
                    {fmtCost(f.costPerCall, 4)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing note */}
          <p className="text-[11px] text-[#444] font-mono text-center">
            Powered by OpenRouter · {data.model}
            {data.keyLabel ? ` · key: ${data.keyLabel}` : ""}
          </p>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl p-4 text-center" style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
      <p className="text-xl font-bold font-mono">{value}</p>
      <p className="text-xs text-[#888] mt-0.5">{label}</p>
      <p className="text-[10px] text-[#444] font-mono mt-0.5">{sub}</p>
    </div>
  );
}
