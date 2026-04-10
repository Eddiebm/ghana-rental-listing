"use client";
import { useState } from "react";

interface PropertyScan {
  id: string;
  name: string;
  currentRent: number;
  marketLow: number;
  marketHigh: number;
  positioning: "below_market" | "at_market" | "above_market";
  recommendedRent: number;
  competitors: string[];
  insight: string;
}

interface Scan {
  market: string;
  properties: PropertyScan[];
}

const POSITIONING = {
  below_market: {
    label: "Below Market",
    color: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
    bar: "bg-amber-400",
    tip: "You're leaving money on the table — consider raising rent.",
  },
  at_market: {
    label: "At Market",
    color: "text-green-400",
    bg: "bg-green-500/10",
    border: "border-green-500/20",
    bar: "bg-green-400",
    tip: "Well positioned. Hold or test a small increase.",
  },
  above_market: {
    label: "Above Market",
    color: "text-red-400",
    bg: "bg-red-500/10",
    border: "border-red-500/20",
    bar: "bg-red-400",
    tip: "Priced above comps — may be hurting occupancy.",
  },
};

function PriceBar({ current, low, high, recommended }: { current: number; low: number; high: number; recommended: number }) {
  const min = Math.min(low, current, recommended) - 100;
  const max = Math.max(high, current, recommended) + 100;
  const range = max - min;
  const pct = (v: number) => `${Math.round(((v - min) / range) * 100)}%`;

  return (
    <div className="relative mt-4 mb-2">
      {/* Range bar */}
      <div className="h-1.5 rounded-full bg-[#1a1a1a] relative">
        <div
          className="absolute h-full rounded-full bg-[#2a2a2a]"
          style={{ left: pct(low), width: `${Math.round(((high - low) / range) * 100)}%` }}
        />
      </div>

      {/* Markers */}
      <div className="relative h-6 mt-1">
        {/* Market low */}
        <Marker pos={pct(low)} label={`$${low.toLocaleString()}`} color="text-[#444]" above />
        {/* Market high */}
        <Marker pos={pct(high)} label={`$${high.toLocaleString()}`} color="text-[#444]" above />
        {/* Recommended */}
        <Marker pos={pct(recommended)} label={`$${recommended.toLocaleString()} rec`} color="text-indigo-400" />
        {/* Current */}
        <Marker pos={pct(current)} label={`$${current.toLocaleString()} now`} color="text-white" />
      </div>
    </div>
  );
}

function Marker({ pos, label, color, above }: { pos: string; label: string; color: string; above?: boolean }) {
  return (
    <div className="absolute flex flex-col items-center" style={{ left: pos, transform: "translateX(-50%)" }}>
      <div className={`text-[9px] font-mono whitespace-nowrap ${color}`}>{label}</div>
    </div>
  );
}

export default function MarketScanPage() {
  const [scan, setScan] = useState<Scan | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchedAt, setFetchedAt] = useState("");
  const [error, setError] = useState("");

  async function runScan() {
    setLoading(true);
    setError("");
    setScan(null);
    try {
      const res = await fetch("/api/market-scan");
      const data = await res.json();
      if (data.error) { setError(data.error); return; }
      setScan(data.scan);
      setFetchedAt(data.fetchedAt);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-5 py-8 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">Market Rent Scanner</h1>
          <p className="text-xs text-[#555] mt-1">
            Frank compares your listings against comparable furnished rentals in each neighborhood and tells you if you&apos;re priced right.
          </p>
        </div>
        <button
          onClick={runScan}
          disabled={loading}
          className="shrink-0 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-xl text-sm transition-colors"
        >
          {loading ? "Scanning…" : scan ? "Re-scan" : "Run Scan"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl px-4 py-3 text-sm text-red-400 font-mono"
          style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)" }}>
          {error}
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center min-h-[30vh] gap-3">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-[#555]">Frank is scanning comparable listings…</p>
        </div>
      )}

      {!scan && !loading && !error && (
        <div className="flex flex-col items-center justify-center min-h-[35vh] gap-3 text-[#555]">
          <span className="text-5xl">📊</span>
          <p className="text-sm text-center max-w-xs">
            Run a scan to see how your rents compare to the market — and whether you should raise, hold, or lower.
          </p>
        </div>
      )}

      {scan && !loading && (
        <div className="space-y-5">
          {/* Market overview */}
          <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-4">
            <p className="text-[10px] uppercase tracking-widest text-indigo-400/60 mb-1">Market Overview</p>
            <p className="text-sm text-indigo-200 leading-relaxed">{scan.market}</p>
            {fetchedAt && (
              <p className="text-[10px] text-[#444] font-mono mt-2">
                Scanned {new Date(fetchedAt).toLocaleString()}
              </p>
            )}
          </div>

          {/* Property cards */}
          {scan.properties?.map(p => {
            const pos = POSITIONING[p.positioning] || POSITIONING.at_market;
            const delta = p.recommendedRent - p.currentRent;
            const deltaStr = delta > 0 ? `+$${delta}/mo` : delta < 0 ? `-$${Math.abs(delta)}/mo` : "no change";

            return (
              <div key={p.id} className="bg-[#111] border border-[#1a1a1a] rounded-2xl p-5 space-y-4">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-base">{p.name}</h2>
                    <p className="text-xs text-[#555] font-mono mt-0.5">
                      Current: ${p.currentRent.toLocaleString()}/mo · Market: ${p.marketLow.toLocaleString()}–${p.marketHigh.toLocaleString()}/mo
                    </p>
                  </div>
                  <span className={`text-[11px] px-2.5 py-1 rounded-full border font-medium shrink-0 ${pos.bg} ${pos.color} ${pos.border}`}>
                    {pos.label}
                  </span>
                </div>

                {/* Price bar */}
                <PriceBar
                  current={p.currentRent}
                  low={p.marketLow}
                  high={p.marketHigh}
                  recommended={p.recommendedRent}
                />

                {/* Recommended action */}
                <div className="flex items-center justify-between pt-1 gap-4">
                  <p className="text-xs text-[#666]">{pos.tip}</p>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-[#444] font-mono">Recommended</p>
                    <p className="text-base font-bold text-white font-mono">
                      ${p.recommendedRent.toLocaleString()}<span className="text-xs font-normal text-[#555]">/mo</span>
                    </p>
                    <p className={`text-[11px] font-mono ${delta > 0 ? "text-green-400" : delta < 0 ? "text-red-400" : "text-[#555]"}`}>
                      {deltaStr}
                    </p>
                  </div>
                </div>

                {/* Insight */}
                <div className="rounded-xl bg-[#0d0d0d] border border-[#1a1a1a] px-3 py-2.5">
                  <p className="text-[10px] uppercase tracking-widest text-[#444] mb-1">Frank&apos;s Take</p>
                  <p className="text-xs text-[#888] leading-relaxed">{p.insight}</p>
                </div>

                {/* Competitors */}
                {p.competitors?.length > 0 && (
                  <div>
                    <p className="text-[10px] uppercase tracking-widest text-[#444] mb-1.5">Competing Listings / Platforms</p>
                    <div className="flex flex-wrap gap-1.5">
                      {p.competitors.map((c, i) => (
                        <span key={i} className="text-[11px] px-2 py-0.5 rounded-full bg-[#0d0d0d] border border-[#1a1a1a] text-[#666] font-mono">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
