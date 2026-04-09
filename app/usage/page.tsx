"use client";

import { useEffect, useState } from "react";

interface DailyUsage {
  date: string;
  inputTokens: number;
  outputTokens: number;
  requests: number;
  cost: number;
}

interface UsageData {
  today: {
    inputTokens: number;
    outputTokens: number;
    requests: number;
    cost: number;
  };
  month: {
    inputTokens: number;
    outputTokens: number;
    requests: number;
    cost: number;
  };
  daily: DailyUsage[];
}

function fmt(n: number) {
  return n.toLocaleString();
}

function fmtCost(n: number) {
  return `$${n.toFixed(4)}`;
}

export default function UsagePage() {
  const [data, setData] = useState<UsageData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  async function fetchUsage() {
    setLoading(true);
    try {
      const res = await fetch("/api/usage");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to fetch");
      setData(json);
      setLastUpdated(new Date());
      setError("");
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUsage();
  }, []);

  const maxDailyCost = data ? Math.max(...data.daily.map((d) => d.cost), 0.01) : 1;

  return (
    <div>
      <div className="px-6 pt-6 pb-2 flex items-center justify-end gap-3">
        {lastUpdated && (
          <span className="text-xs text-white/30">
            Updated {lastUpdated.toLocaleTimeString()}
          </span>
        )}
        <button
          onClick={fetchUsage}
          disabled={loading}
          className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg transition-colors"
        >
          {loading ? "Loading…" : "Refresh"}
        </button>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-4 space-y-6">

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-5 py-4">
            <p className="text-sm text-red-400">Error: {error}</p>
            <p className="text-xs text-red-400/60 mt-1">Check your ANTHROPIC_API_KEY in .env.local</p>
          </div>
        )}

        {loading && !data && (
          <div className="text-center py-20 text-white/30 text-sm">Fetching live usage from Anthropic…</div>
        )}

        {data && (
          <>
            {/* Today vs Month */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 border border-white/10 rounded-xl p-5">
                <p className="text-xs text-white/40 mb-3 uppercase tracking-widest">Today</p>
                <div className="space-y-3">
                  <Row label="Requests" value={fmt(data.today.requests)} color="indigo" />
                  <Row label="Tokens in" value={fmt(data.today.inputTokens)} color="indigo" />
                  <Row label="Tokens out" value={fmt(data.today.outputTokens)} color="indigo" />
                  <div className="border-t border-white/10 pt-3">
                    <Row label="Cost" value={fmtCost(data.today.cost)} color="orange" big />
                  </div>
                </div>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-xl p-5">
                <p className="text-xs text-white/40 mb-3 uppercase tracking-widest">This Month</p>
                <div className="space-y-3">
                  <Row label="Requests" value={fmt(data.month.requests)} color="indigo" />
                  <Row label="Tokens in" value={fmt(data.month.inputTokens)} color="indigo" />
                  <Row label="Tokens out" value={fmt(data.month.outputTokens)} color="indigo" />
                  <div className="border-t border-white/10 pt-3">
                    <Row label="Cost" value={fmtCost(data.month.cost)} color="green" big />
                  </div>
                </div>
              </div>
            </div>

            {/* Daily cost chart */}
            {data.daily.length > 0 && (
              <div className="bg-white/5 border border-white/10 rounded-xl p-5">
                <p className="text-sm font-semibold text-white/70 mb-5">Daily Cost — This Month</p>
                <div className="flex items-end gap-2 h-32">
                  {data.daily.map((d) => (
                    <div key={d.date} className="flex-1 flex flex-col items-center gap-1 group">
                      <div className="relative w-full flex items-end justify-center">
                        <div
                          className="w-full bg-indigo-500/60 hover:bg-indigo-500 transition-colors rounded-t"
                          style={{ height: `${Math.max((d.cost / maxDailyCost) * 112, 4)}px` }}
                          title={`${d.date}: ${fmtCost(d.cost)}`}
                        />
                      </div>
                      <span className="text-xs text-white/20 rotate-45 origin-left mt-1">
                        {d.date.slice(5)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between mt-6">
                  <span className="text-xs text-white/30">Each bar = one day</span>
                  <span className="text-xs text-white/30">Hover a bar to see cost</span>
                </div>
              </div>
            )}

            {/* Daily breakdown table */}
            <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-white/10">
                <span className="text-sm font-semibold text-white/70">Daily Breakdown</span>
              </div>
              <div className="divide-y divide-white/5">
                {[...data.daily].reverse().map((d) => (
                  <div key={d.date} className="px-5 py-3 flex items-center gap-4">
                    <span className="text-sm text-white/60 w-24 flex-shrink-0">{d.date}</span>
                    <span className="text-xs text-white/30 flex-1">{fmt(d.requests)} requests · {fmt(d.inputTokens + d.outputTokens)} tokens</span>
                    <span className={`text-sm font-semibold flex-shrink-0 ${d.cost > 5 ? "text-orange-400" : "text-green-400"}`}>
                      {fmtCost(d.cost)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Model pricing reference */}
            <div className="bg-white/5 border border-white/10 rounded-xl p-5">
              <p className="text-xs text-white/40 mb-3 uppercase tracking-widest">Pricing Reference</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="text-xs text-white/50">Claude Sonnet 4.6 input: <span className="text-white">$3.00 / 1M tokens</span></div>
                <div className="text-xs text-white/50">Claude Sonnet 4.6 output: <span className="text-white">$15.00 / 1M tokens</span></div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Row({ label, value, color, big }: { label: string; value: string; color: string; big?: boolean }) {
  const colors: Record<string, string> = {
    indigo: "text-indigo-400",
    green: "text-green-400",
    orange: "text-orange-400",
  };
  return (
    <div className="flex items-center justify-between">
      <span className={`${big ? "text-sm" : "text-xs"} text-white/40`}>{label}</span>
      <span className={`${big ? "text-xl font-bold" : "text-sm font-medium"} ${colors[color]}`}>{value}</span>
    </div>
  );
}
