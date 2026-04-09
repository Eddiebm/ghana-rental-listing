"use client";

import { useState } from "react";

type DecisionType = "message" | "spend" | "content" | "alert" | "deploy" | "info";
type DecisionStatus = "done" | "waiting" | "blocked" | "needs_you";

interface Decision {
  id: number;
  time: string;
  type: DecisionType;
  description: string;
  status: DecisionStatus;
  amount?: number;
}

const MOCK_DECISIONS: Decision[] = [];

const TYPE_ICONS: Record<DecisionType, string> = {
  message: "💬",
  spend: "💳",
  content: "📝",
  alert: "🚨",
  deploy: "🚀",
  info: "📋",
};

const STATUS_STYLES: Record<DecisionStatus, string> = {
  done: "text-green-400 bg-green-400/10",
  waiting: "text-yellow-400 bg-yellow-400/10",
  blocked: "text-red-400 bg-red-400/10",
  needs_you: "text-orange-400 bg-orange-400/10",
};

const STATUS_LABELS: Record<DecisionStatus, string> = {
  done: "Done",
  waiting: "Waiting",
  blocked: "Blocked",
  needs_you: "Needs you",
};

export default function Dashboard() {
  const [frankStatus, setFrankStatus] = useState<"running" | "paused" | "stopped">("running");
  const [decisions, setDecisions] = useState<Decision[]>(MOCK_DECISIONS);

  const spent = 2.40;
  const limit = 50;
  const spentPercent = (spent / limit) * 100;
  const needsYou = decisions.filter((d) => d.status === "needs_you");

  function handleApprove(id: number) {
    setDecisions((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: "done" } : d))
    );
  }

  function handleDeny(id: number) {
    setDecisions((prev) =>
      prev.map((d) => (d.id === id ? { ...d, status: "blocked" } : d))
    );
  }

  return (
    <div>
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">

        {/* Demo banner */}
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl px-5 py-3 flex items-center gap-3">
          <span className="text-yellow-400 text-lg">⚠️</span>
          <p className="text-sm text-yellow-300">
            <span className="font-semibold">Demo data only.</span> Decisions, spend, and status shown here are examples. Live data will appear once Frank is fully connected.
          </p>
        </div>

        {/* Status Bar */}
        <div className="grid grid-cols-3 gap-4">
          <StatCard
            label="Frank's Status"
            value={frankStatus === "running" ? "Running" : frankStatus === "paused" ? "Paused" : "Stopped"}
            sub="Since 08:00 today"
            color={frankStatus === "running" ? "green" : frankStatus === "paused" ? "yellow" : "red"}
          />
          <StatCard
            label="Spent Today"
            value={`$${spent.toFixed(2)}`}
            sub={`of $${limit.toFixed(2)} limit`}
            color="indigo"
          />
          <StatCard
            label="Needs Your Approval"
            value={`${needsYou.length} item${needsYou.length !== 1 ? "s" : ""}`}
            sub="Tap below to review"
            color={needsYou.length > 0 ? "orange" : "green"}
          />
        </div>

        {/* Spend Bar */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-white/70">Monthly Spend</span>
            <span className="text-sm text-white/40">${spent.toFixed(2)} / ${limit.toFixed(2)}</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-500 rounded-full transition-all"
              style={{ width: `${spentPercent}%` }}
            />
          </div>
          <p className="text-xs text-white/30 mt-2">{(100 - spentPercent).toFixed(0)}% remaining this month</p>
        </div>

        {/* Approvals Queue */}
        {needsYou.length > 0 && (
          <div className="bg-orange-500/5 border border-orange-500/20 rounded-xl overflow-hidden">
            <div className="px-5 py-3 border-b border-orange-500/20 flex items-center gap-2">
              <span className="text-orange-400 text-sm font-semibold">Waiting for you</span>
              <span className="text-xs bg-orange-400/20 text-orange-400 px-2 py-0.5 rounded-full">{needsYou.length}</span>
            </div>
            <div className="divide-y divide-white/5">
              {needsYou.map((d) => (
                <div key={d.id} className="px-5 py-4 flex items-center gap-4">
                  <span className="text-xl">{TYPE_ICONS[d.type]}</span>
                  <div className="flex-1">
                    <p className="text-sm text-white">{d.description}</p>
                    <p className="text-xs text-white/30 mt-0.5">{d.time} today</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleApprove(d.id)}
                      className="text-xs bg-green-500/20 hover:bg-green-500/30 text-green-400 px-3 py-1.5 rounded-lg transition-colors font-medium"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleDeny(d.id)}
                      className="text-xs bg-red-500/20 hover:bg-red-500/30 text-red-400 px-3 py-1.5 rounded-lg transition-colors font-medium"
                    >
                      Deny
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Decision Feed */}
        <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
            <span className="text-sm font-semibold text-white/70">Decision Feed — Today</span>
            <span className="text-xs text-white/30">{decisions.length} actions</span>
          </div>
          <div className="divide-y divide-white/5">
            {decisions.map((d) => (
              <div key={d.id} className="px-5 py-3.5 flex items-center gap-4">
                <span className="text-lg w-7 text-center flex-shrink-0">{TYPE_ICONS[d.type]}</span>
                <span className="text-xs text-white/30 w-10 flex-shrink-0 font-mono">{d.time}</span>
                <p className="text-sm text-white/80 flex-1">{d.description}</p>
                <span className={`text-xs px-2 py-1 rounded-full font-medium flex-shrink-0 ${STATUS_STYLES[d.status]}`}>
                  {STATUS_LABELS[d.status]}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Kill Switch */}
        <div className="bg-white/5 border border-white/10 rounded-xl p-5">
          <p className="text-sm text-white/60 mb-4">Frank Controls</p>
          <div className="flex gap-3">
            <button
              onClick={() => setFrankStatus("running")}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                frankStatus === "running"
                  ? "bg-green-500/20 text-green-400 border border-green-500/30"
                  : "bg-white/5 text-white/40 hover:text-white hover:bg-white/10"
              }`}
            >
              Resume
            </button>
            <button
              onClick={() => setFrankStatus("paused")}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                frankStatus === "paused"
                  ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30"
                  : "bg-white/5 text-white/40 hover:text-white hover:bg-white/10"
              }`}
            >
              Pause Frank
            </button>
            <button
              onClick={() => setFrankStatus("stopped")}
              className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                frankStatus === "stopped"
                  ? "bg-red-500/20 text-red-400 border border-red-500/30"
                  : "bg-white/5 text-white/40 hover:text-white hover:bg-white/10"
              }`}
            >
              Stop Frank
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub: string;
  color: "green" | "yellow" | "red" | "indigo" | "orange";
}) {
  const colors = {
    green: "text-green-400",
    yellow: "text-yellow-400",
    red: "text-red-400",
    indigo: "text-indigo-400",
    orange: "text-orange-400",
  };
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-5">
      <p className="text-xs text-white/40 mb-1">{label}</p>
      <p className={`text-2xl font-bold ${colors[color]}`}>{value}</p>
      <p className="text-xs text-white/30 mt-1">{sub}</p>
    </div>
  );
}
