"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";

interface Message {
  id: string; from: string; fromEmail: string;
  subject: string; body: string; date: string;
  direction: "inbound" | "outbound";
}
interface Thread {
  id: string; propertyId: string; property: string;
  prospectName: string; prospectEmail: string;
  subject: string; messages: Message[];
  lastDate: string; messageCount: number;
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86400000);
  const h = Math.floor(diff / 3600000);
  if (d > 30) return `${Math.floor(d / 30)}mo`;
  if (d > 0) return `${d}d`;
  if (h > 0) return `${h}h`;
  return `${Math.floor(diff / 60000)}m`;
}

const PROP_ACCENTS: Record<string, string> = {
  "prop-1": "var(--blue)",
  "prop-2": "var(--accent)",
  "prop-3": "var(--green)",
};

const listVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.04 } } };
const itemVariants = {
  hidden:  { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 200, damping: 24 } },
};

export default function ConversationsPage() {
  const [threads, setThreads]       = useState<Thread[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState<Date | null>(null);
  const [error, setError]           = useState("");
  const [selected, setSelected]     = useState<string | null>(null);
  const [followingUp, setFollowingUp] = useState(false);
  const [followUpResult, setFollowUpResult] = useState<{ message: string; sent: number } | null>(null);

  async function fetchThreads(silent = false) {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await fetch("/api/conversations");
      const data = await res.json();
      if (data.error) setError(data.error);
      else { setThreads(data.threads || []); setLastSynced(new Date()); }
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    fetchThreads();
    const interval = setInterval(() => fetchThreads(true), 2 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  async function runFollowUp() {
    setFollowingUp(true);
    setFollowUpResult(null);
    try {
      const res = await fetch("/api/followup", { method: "POST" });
      const data = await res.json();
      const sent = (data.followedUp || []).filter((r: { sent: boolean }) => r.sent).length;
      setFollowUpResult({ message: data.message || "Done", sent });
    } catch (e) {
      setFollowUpResult({ message: String(e), sent: 0 });
    } finally {
      setFollowingUp(false);
    }
  }

  const active = threads.find(t => t.id === selected);

  return (
    <div className="flex h-screen">
      {/* Thread list */}
      <div className="w-full md:w-72 flex flex-col" style={{ borderRight: "1px solid var(--border)" }}>
        <div className="px-4 py-4 flex items-center justify-between gap-2" style={{ borderBottom: "1px solid var(--border)" }}>
          <div>
            <h1 className="font-semibold font-[family-name:var(--font-display)] text-[15px]">Conversations</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              {refreshing ? (
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
              ) : (
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              )}
              <span className="text-[10px] font-mono text-[var(--text-3)]">
                {refreshing ? "syncing…" : lastSynced ? `synced ${timeAgo(lastSynced.toISOString())} ago` : "loading…"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fetchThreads(true)}
              disabled={refreshing || loading}
              className="text-[11px] px-2 py-1 rounded-lg transition-colors disabled:opacity-30 text-[var(--text-3)] hover:text-[var(--text-2)]"
              style={{ border: "1px solid var(--border)" }}
              title="Refresh now"
            >
              ↻
            </button>
            <button
              onClick={runFollowUp}
              disabled={followingUp}
              title="Frank reviews warm leads and sends follow-ups"
              className="text-[11px] px-2.5 py-1 rounded-lg font-medium transition-colors disabled:opacity-50"
              style={{ background: "var(--accent-dim)", color: "var(--accent-hi)", border: "1px solid rgba(99,102,241,0.25)" }}
            >
              {followingUp ? "Following up…" : "Follow Up"}
            </button>
          </div>
        </div>
        {followUpResult && (
          <div className="mx-3 mt-2 px-3 py-2 rounded-lg text-[11px] font-mono"
            style={{ background: followUpResult.sent > 0 ? "rgba(34,197,94,0.08)" : "var(--bg-hover)", border: `1px solid ${followUpResult.sent > 0 ? "rgba(34,197,94,0.2)" : "var(--border)"}`, color: followUpResult.sent > 0 ? "rgb(134,239,172)" : "var(--text-3)" }}>
            {followUpResult.message}
          </div>
        )}

        {error && (
          <div className="m-3 p-3 rounded-xl text-xs text-red-400 font-mono"
            style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)" }}>
            {error.includes("GMAIL") ? "Gmail credentials not configured." : error}
          </div>
        )}

        {!loading && !error && threads.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 text-[var(--text-3)]">
            <span className="text-3xl font-mono opacity-30">◎</span>
            <p className="text-sm">No conversations yet</p>
          </div>
        )}

        {loading && (
          <div className="flex-1 flex items-center justify-center">
            <span className="text-[11px] text-[var(--text-3)] font-mono animate-pulse">Loading threads…</span>
          </div>
        )}

        <motion.div className="flex-1 overflow-y-auto" variants={listVariants} initial="hidden" animate="visible">
          {threads.map(t => {
            const accent = PROP_ACCENTS[t.propertyId] || "var(--accent)";
            const last = t.messages[t.messages.length - 1];
            const isActive = t.id === selected;
            return (
              <motion.button key={t.id} variants={itemVariants}
                onClick={() => setSelected(t.id)}
                className={`w-full text-left px-4 py-3.5 transition-colors relative ${isActive ? "" : "hover:bg-[var(--bg-hover)]"}`}
                style={{ borderBottom: "1px solid var(--border)", background: isActive ? "var(--bg-hover)" : undefined }}>
                {isActive && <motion.div layoutId="conv-active" className="absolute left-0 inset-y-0 w-0.5" style={{ background: accent }} />}
                <div className="flex items-start justify-between gap-2 mb-1">
                  <span className="font-medium text-[13px] truncate">{t.prospectName}</span>
                  <span className="text-[11px] text-[var(--text-3)] font-mono shrink-0">{timeAgo(t.lastDate)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-[11px] truncate" style={{ color: accent }}>{t.property}</p>
                  <span className="text-[10px] text-[var(--text-3)] font-mono">{t.messageCount} msgs</span>
                </div>
                {last && (
                  <p className="text-[12px] text-[var(--text-3)] truncate">
                    {last.direction === "outbound" ? "Frank: " : ""}{last.body.slice(0, 55)}…
                  </p>
                )}
              </motion.button>
            );
          })}
        </motion.div>
      </div>

      {/* Thread detail */}
      <AnimatePresence mode="wait">
        {active ? (
          <motion.div key={active.id}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="hidden md:flex flex-1 flex-col overflow-hidden">

            {/* Header */}
            <div className="px-6 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
              <h2 className="font-semibold font-[family-name:var(--font-display)] text-base">{active.prospectName}</h2>
              <p className="text-[12px] text-[var(--text-3)] font-mono mt-0.5">{active.prospectEmail}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[11px] px-2 py-0.5 rounded-full text-white font-mono text-[10px]"
                  style={{ background: PROP_ACCENTS[active.propertyId] || "var(--accent)" }}>
                  {active.property}
                </span>
                <span className="text-[11px] text-[var(--text-3)]">{active.subject}</span>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
              {active.messages.map((msg, i) => {
                const out = msg.direction === "outbound";
                return (
                  <motion.div key={msg.id}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03, type: "spring", stiffness: 200, damping: 24 }}
                    className={`flex ${out ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[82%] rounded-2xl px-4 py-3 ${out ? "rounded-tr-sm" : "rounded-tl-sm"}`}
                      style={{
                        background: out ? "var(--accent-dim)" : "var(--bg-card)",
                        border: `1px solid ${out ? "rgba(99,102,241,0.25)" : "var(--border)"}`,
                      }}>
                      <div className="flex items-center gap-2 mb-1.5">
                        {out ? (
                          <span className="w-4 h-4 rounded bg-[var(--accent)] flex items-center justify-center text-[8px] font-bold text-white">F</span>
                        ) : (
                          <span className="w-4 h-4 rounded-full bg-[var(--bg-hover)] border border-[var(--border)] flex items-center justify-center text-[8px] text-[var(--text-2)]">
                            {msg.from?.[0]?.toUpperCase() || "?"}
                          </span>
                        )}
                        <span className={`text-[11px] font-medium ${out ? "text-[var(--accent-hi)]" : "text-[var(--text-2)]"}`}>
                          {out ? "Frank" : msg.from}
                        </span>
                        <span className="text-[10px] text-[var(--text-3)] font-mono ml-auto">
                          {new Date(msg.date).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
                        </span>
                      </div>
                      <p className="text-[13px] text-[var(--text-2)] leading-relaxed whitespace-pre-wrap">{msg.body}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="hidden md:flex flex-1 items-center justify-center flex-col gap-3 text-[var(--text-3)]">
            <span className="text-4xl font-mono opacity-20">◎</span>
            <p className="text-sm">Select a conversation</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
