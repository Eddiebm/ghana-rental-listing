"use client";

import { useState } from "react";

type Period = "today" | "week" | "month";

interface Transaction {
  id: number;
  date: string;
  time: string;
  type: "revenue" | "cost";
  category: string;
  description: string;
  amount: number;
  frank: boolean;
}

const ALL_TRANSACTIONS: Transaction[] = [];

const PERIOD_DATES: Record<Period, string[]> = {
  today: ["Today"],
  week: ["Today", "Yesterday", "Mon", "Sun"],
  month: ["Today", "Yesterday", "Mon", "Sun"],
};

export default function PnL() {
  const [period, setPeriod] = useState<Period>("week");

  const filtered = ALL_TRANSACTIONS.filter((t) =>
    PERIOD_DATES[period].includes(t.date)
  );

  const revenue = filtered.filter((t) => t.type === "revenue").reduce((s, t) => s + t.amount, 0);
  const costs = filtered.filter((t) => t.type === "cost").reduce((s, t) => s + t.amount, 0);
  const profit = revenue - costs;
  const frankRevenue = filtered.filter((t) => t.type === "revenue" && t.frank).reduce((s, t) => s + t.amount, 0);
  const frankPercent = revenue > 0 ? Math.round((frankRevenue / revenue) * 100) : 0;

  return (
    <div>
      <div className="px-6 pt-6 pb-2 flex items-center justify-end">
        <div className="flex gap-1 bg-white/5 rounded-lg p-1">
          {(["today", "week", "month"] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`text-xs px-3 py-1.5 rounded-md font-medium transition-colors capitalize ${
                period === p ? "bg-indigo-600 text-white" : "text-white/40 hover:text-white"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-4 space-y-6">

        {/* Demo banner */}
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl px-5 py-3 flex items-center gap-3">
          <span className="text-yellow-400 text-lg">⚠️</span>
          <p className="text-sm text-yellow-300">
            <span className="font-semibold">Demo data only.</span> These numbers are examples — not real revenue or costs. Real figures will appear here once Frank is connected to your payment system.
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-4 gap-4">
          <BigStat label="Revenue" value={`$${revenue.toFixed(2)}`} color="green" sub="Total in" />
          <BigStat label="Costs" value={`$${costs.toFixed(2)}`} color="red" sub="API + server" />
          <BigStat
            label="Profit"
            value={`$${profit.toFixed(2)}`}
            color={profit >= 0 ? "green" : "red"}
            sub={profit >= 0 ? "You're profitable" : "In the red"}
          />
          <BigStat label="Frank Generated" value={`${frankPercent}%`} color="indigo" sub="of all revenue" />
        </div>

        {/* Profit Bar */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-white/70">Revenue vs Costs</span>
            <span className={`text-sm font-semibold ${profit >= 0 ? "text-green-400" : "text-red-400"}`}>
              {profit >= 0 ? "+" : ""}${profit.toFixed(2)} net
            </span>
          </div>
          <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
            <div
              className="bg-green-500 h-full rounded-l-full transition-all"
              style={{ width: `${revenue > 0 ? (revenue / (revenue + costs)) * 100 : 50}%` }}
            />
            <div
              className="bg-red-500 h-full rounded-r-full transition-all"
              style={{ width: `${revenue > 0 ? (costs / (revenue + costs)) * 100 : 50}%` }}
            />
          </div>
          <div className="flex justify-between mt-2">
            <span className="text-xs text-green-400">Revenue ${revenue.toFixed(2)}</span>
            <span className="text-xs text-red-400">Costs ${costs.toFixed(2)}</span>
          </div>
        </div>

        {/* Frank's Contribution */}
        <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-indigo-300">Frank's Contribution</span>
            <span className="text-xs text-indigo-400/60">{period === "today" ? "Today" : period === "week" ? "This week" : "This month"}</span>
          </div>
          <p className="text-3xl font-bold text-indigo-400">${frankRevenue.toFixed(2)}</p>
          <p className="text-sm text-indigo-300/60 mt-1">
            Frank directly generated {frankPercent}% of your revenue — cost him ${costs.toFixed(2)} to do it.
          </p>
          {costs > 0 && (
            <p className="text-xs text-indigo-300/40 mt-1">
              Return on Frank: {Math.round(frankRevenue / costs)}x — every $1 spent on Frank made ${(frankRevenue / costs).toFixed(2)}
            </p>
          )}
        </div>

        {/* Transaction Log */}
        <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
            <span className="text-sm font-semibold text-white/70">Transaction Log</span>
            <span className="text-xs text-white/30">{filtered.length} entries</span>
          </div>
          <div className="divide-y divide-white/5">
            {filtered.map((t) => (
              <div key={t.id} className="px-5 py-3.5 flex items-center gap-4">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-sm ${
                  t.type === "revenue" ? "bg-green-500/20" : "bg-red-500/20"
                }`}>
                  {t.type === "revenue" ? "↑" : "↓"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white/80 truncate">{t.description}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-white/30">{t.date} {t.time}</span>
                    <span className="text-xs text-white/20">·</span>
                    <span className="text-xs text-white/30">{t.category}</span>
                    {t.frank && (
                      <>
                        <span className="text-xs text-white/20">·</span>
                        <span className="text-xs text-indigo-400">Frank</span>
                      </>
                    )}
                  </div>
                </div>
                <span className={`text-sm font-semibold flex-shrink-0 ${
                  t.type === "revenue" ? "text-green-400" : "text-red-400"
                }`}>
                  {t.type === "revenue" ? "+" : "-"}${t.amount.toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          {/* Footer total */}
          <div className="px-5 py-3.5 border-t border-white/10 bg-white/5 flex items-center justify-between">
            <span className="text-sm text-white/40">Net {period === "today" ? "today" : period === "week" ? "this week" : "this month"}</span>
            <span className={`text-sm font-bold ${profit >= 0 ? "text-green-400" : "text-red-400"}`}>
              {profit >= 0 ? "+" : ""}${profit.toFixed(2)}
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}

function BigStat({
  label, value, color, sub,
}: {
  label: string; value: string; color: "green" | "red" | "indigo"; sub: string;
}) {
  const colors = { green: "text-green-400", red: "text-red-400", indigo: "text-indigo-400" };
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-5">
      <p className="text-xs text-white/40 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${colors[color]}`}>{value}</p>
      <p className="text-xs text-white/30 mt-1">{sub}</p>
    </div>
  );
}
