"use client";

import { useState } from "react";

type FrankStatus = "running" | "paused" | "stopped";

interface Alert {
  id: number;
  time: string;
  type: "spend" | "approval" | "error" | "info";
  message: string;
  read: boolean;
}

const MOCK_ALERTS: Alert[] = [];

const ALERT_STYLES = {
  spend:    { dot: "bg-orange-400", bg: "border-orange-500/20 bg-orange-500/5",  text: "text-orange-300", icon: "💳" },
  approval: { dot: "bg-yellow-400", bg: "border-yellow-500/20 bg-yellow-500/5", text: "text-yellow-300", icon: "⏳" },
  error:    { dot: "bg-red-400",    bg: "border-red-500/20 bg-red-500/5",        text: "text-red-300",    icon: "🚨" },
  info:     { dot: "bg-white/20",   bg: "border-white/10 bg-white/5",            text: "text-white/50",   icon: "ℹ️" },
};

export default function Controls() {
  const [frankStatus, setFrankStatus] = useState<FrankStatus>("running");
  const [alerts, setAlerts] = useState<Alert[]>(MOCK_ALERTS);
  const [spendThreshold, setSpendThreshold] = useState("5");
  const [dailySummary, setDailySummary] = useState(true);
  const [approvalAlerts, setApprovalAlerts] = useState(true);
  const [errorAlerts, setErrorAlerts] = useState(true);
  const [confirmStop, setConfirmStop] = useState(false);

  const unread = alerts.filter((a) => !a.read).length;

  function markAllRead() {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  }

  function handleStop() {
    if (!confirmStop) {
      setConfirmStop(true);
      return;
    }
    setFrankStatus("stopped");
    setConfirmStop(false);
  }

  return (
    <div>
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">

        {/* Kill Switch */}
        <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/10">
            <h2 className="text-sm font-semibold text-white">Frank Controls</h2>
            <p className="text-xs text-white/40 mt-0.5">Start, pause, or stop Frank completely</p>
          </div>
          <div className="p-5 space-y-4">

            {/* Status indicator */}
            <div className={`rounded-lg p-4 flex items-center gap-4 ${
              frankStatus === "running" ? "bg-green-500/10 border border-green-500/20" :
              frankStatus === "paused"  ? "bg-yellow-500/10 border border-yellow-500/20" :
                                          "bg-red-500/10 border border-red-500/20"
            }`}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xl ${
                frankStatus === "running" ? "bg-green-500/20" :
                frankStatus === "paused"  ? "bg-yellow-500/20" : "bg-red-500/20"
              }`}>
                {frankStatus === "running" ? "✅" : frankStatus === "paused" ? "⏸️" : "🛑"}
              </div>
              <div>
                <p className={`font-semibold ${
                  frankStatus === "running" ? "text-green-400" :
                  frankStatus === "paused"  ? "text-yellow-400" : "text-red-400"
                }`}>
                  Frank is {frankStatus === "running" ? "Running" : frankStatus === "paused" ? "Paused" : "Stopped"}
                </p>
                <p className="text-xs text-white/40 mt-0.5">
                  {frankStatus === "running" ? "Frank is active and processing tasks" :
                   frankStatus === "paused"  ? "Frank is paused — no new tasks, resumes instantly" :
                                               "Frank is fully stopped — server still running"}
                </p>
              </div>
            </div>

            {/* Buttons */}
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => { setFrankStatus("running"); setConfirmStop(false); }}
                disabled={frankStatus === "running"}
                className={`py-3 rounded-lg text-sm font-semibold transition-colors ${
                  frankStatus === "running"
                    ? "bg-green-500/20 text-green-400 border border-green-500/30 cursor-default"
                    : "bg-white/5 text-white/50 hover:bg-green-500/20 hover:text-green-400 border border-white/10"
                }`}
              >
                Resume Frank
              </button>

              <button
                onClick={() => { setFrankStatus("paused"); setConfirmStop(false); }}
                disabled={frankStatus === "paused"}
                className={`py-3 rounded-lg text-sm font-semibold transition-colors ${
                  frankStatus === "paused"
                    ? "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 cursor-default"
                    : "bg-white/5 text-white/50 hover:bg-yellow-500/20 hover:text-yellow-400 border border-white/10"
                }`}
              >
                Pause Frank
              </button>

              <button
                onClick={handleStop}
                disabled={frankStatus === "stopped"}
                className={`py-3 rounded-lg text-sm font-semibold transition-colors ${
                  frankStatus === "stopped"
                    ? "bg-red-500/20 text-red-400 border border-red-500/30 cursor-default"
                    : confirmStop
                    ? "bg-red-600 text-white border border-red-500 animate-pulse"
                    : "bg-white/5 text-white/50 hover:bg-red-500/20 hover:text-red-400 border border-white/10"
                }`}
              >
                {confirmStop ? "Confirm Stop" : "Stop Frank"}
              </button>
            </div>

            {confirmStop && (
              <p className="text-xs text-red-400/80 text-center">
                Click again to confirm. Frank will stop immediately. Click Resume to restart.
              </p>
            )}
          </div>
        </div>

        {/* Alert Settings */}
        <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/10">
            <h2 className="text-sm font-semibold text-white">Alert Settings</h2>
            <p className="text-xs text-white/40 mt-0.5">When Frank should notify you</p>
          </div>
          <div className="p-5 space-y-4">

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white">Spend alerts</p>
                <p className="text-xs text-white/40 mt-0.5">Alert me when a single transaction exceeds</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-white/40 text-sm">$</span>
                <input
                  type="number"
                  min="1"
                  value={spendThreshold}
                  onChange={(e) => setSpendThreshold(e.target.value)}
                  className="w-20 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-indigo-500 text-right"
                />
              </div>
            </div>

            <div className="border-t border-white/5 pt-4 space-y-3">
              <Toggle label="Daily summary at 9am" sub="Frank sends you a recap every morning" value={dailySummary} onChange={setDailySummary} />
              <Toggle label="Approval requests"    sub="Alert when Frank needs your green light" value={approvalAlerts} onChange={setApprovalAlerts} />
              <Toggle label="Error alerts"         sub="Alert if Frank hits a problem"           value={errorAlerts}    onChange={setErrorAlerts} />
            </div>
          </div>
        </div>

        {/* Alert Feed */}
        <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-white/70">Alerts</span>
              {unread > 0 && (
                <span className="text-xs bg-orange-500 text-white px-2 py-0.5 rounded-full font-semibold">{unread}</span>
              )}
            </div>
            {unread > 0 && (
              <button onClick={markAllRead} className="text-xs text-white/30 hover:text-white transition-colors">
                Mark all read
              </button>
            )}
          </div>
          <div className="divide-y divide-white/5">
            {alerts.map((alert) => {
              const style = ALERT_STYLES[alert.type];
              return (
                <div
                  key={alert.id}
                  className={`px-5 py-3.5 flex items-start gap-3 border-l-2 transition-colors ${
                    alert.read ? "border-transparent" : `border-l-2 ${
                      alert.type === "spend" ? "border-orange-500" :
                      alert.type === "approval" ? "border-yellow-500" :
                      alert.type === "error" ? "border-red-500" : "border-white/10"
                    }`
                  }`}
                  onClick={() =>
                    setAlerts((prev) =>
                      prev.map((a) => a.id === alert.id ? { ...a, read: true } : a)
                    )
                  }
                >
                  <span className="text-base mt-0.5 flex-shrink-0">{style.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${alert.read ? "text-white/40" : "text-white"}`}>
                      {alert.message}
                    </p>
                    <p className="text-xs text-white/20 mt-0.5">{alert.time}</p>
                  </div>
                  {!alert.read && (
                    <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${style.dot}`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}

function Toggle({
  label, sub, value, onChange,
}: {
  label: string; sub: string; value: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-white">{label}</p>
        <p className="text-xs text-white/40 mt-0.5">{sub}</p>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`w-11 h-6 rounded-full transition-colors relative flex-shrink-0 ${value ? "bg-indigo-600" : "bg-white/10"}`}
      >
        <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${value ? "left-6" : "left-1"}`} />
      </button>
    </div>
  );
}
