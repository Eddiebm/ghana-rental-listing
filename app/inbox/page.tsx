"use client";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { PROPERTIES } from "@/lib/data";

const STATUS_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  new:      { bg: "bg-amber-500/10",   text: "text-amber-400",   dot: "bg-amber-400" },
  replied:  { bg: "bg-blue-500/10",    text: "text-blue-400",    dot: "bg-blue-400" },
  intake:   { bg: "bg-violet-500/10",  text: "text-violet-400",  dot: "bg-violet-400" },
  approved: { bg: "bg-emerald-500/10", text: "text-emerald-400", dot: "bg-emerald-400" },
  declined: { bg: "bg-red-500/10",     text: "text-red-400",     dot: "bg-red-400" },
  error:    { bg: "bg-red-500/10",     text: "text-red-400",     dot: "bg-red-400" },
};

interface RealInquiry {
  id: string; propertyId: string; property: string;
  senderName: string; senderEmail: string;
  subject: string; body: string; date: string;
  status: string; frankReply?: string; error?: string;
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 48) return `${Math.floor(h / 24)}d`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

const listVariants = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } };
const itemVariants = {
  hidden:   { opacity: 0, x: -8 },
  visible:  { opacity: 1, x: 0, transition: { type: "spring" as const, stiffness: 200, damping: 24 } },
};

export default function InboxPage() {
  const [inquiries, setInquiries] = useState<RealInquiry[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");
  const [selected, setSelected]   = useState<string | null>(null);
  const [tab, setTab]             = useState<"message" | "reply">("message");

  useEffect(() => {
    fetch("/api/inquiries")
      .then(r => r.json())
      .then(data => { if (data.error) setError(data.error); else setInquiries(data.inquiries || []); })
      .catch(e => setError(String(e)))
      .finally(() => setLoading(false));
  }, []);

  const active    = inquiries.find(i => i.id === selected);
  const prop      = active ? PROPERTIES.find(p => p.id === active.propertyId) : null;
  const newCount  = inquiries.filter(i => i.status === "new").length;

  return (
    <div className="flex h-screen">
      {/* List */}
      <div className="w-full md:w-72 flex flex-col" style={{ borderRight: "1px solid var(--border)" }}>
        <div className="px-4 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2">
            <h1 className="font-semibold font-[family-name:var(--font-display)] text-[15px]">Inbox</h1>
            {newCount > 0 && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}
                className="text-[10px] bg-[var(--accent)] text-white px-1.5 py-0.5 rounded-full font-mono">
                {newCount}
              </motion.span>
            )}
          </div>
          {loading && <span className="text-[11px] text-[var(--text-3)] font-mono animate-pulse">scanning…</span>}
        </div>

        {error && (
          <div className="m-3 p-3 rounded-xl text-xs text-red-400 font-mono"
            style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.2)" }}>
            {error.includes("GMAIL") ? "Gmail credentials not configured." : error}
          </div>
        )}

        {!loading && !error && inquiries.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 text-[var(--text-3)]">
            <span className="text-3xl font-mono">⊠</span>
            <p className="text-sm">No new inquiries</p>
          </div>
        )}

        <motion.div className="flex-1 overflow-y-auto" variants={listVariants} initial="hidden" animate="visible">
          {inquiries.map(inq => {
            const s = STATUS_STYLES[inq.status] || STATUS_STYLES.new;
            const isActive = inq.id === selected;
            return (
              <motion.button key={inq.id} variants={itemVariants}
                onClick={() => { setSelected(inq.id); setTab("message"); }}
                className={`w-full text-left px-4 py-3.5 transition-colors relative ${isActive ? "" : "hover:bg-[var(--bg-hover)]"}`}
                style={{ borderBottom: "1px solid var(--border)", background: isActive ? "var(--bg-hover)" : undefined }}>
                {isActive && <motion.div layoutId="inbox-active" className="absolute left-0 inset-y-0 w-0.5 bg-[var(--accent)]" />}
                <div className="flex items-start justify-between gap-2 mb-1">
                  <span className="font-medium text-[13px] truncate">{inq.senderName || "Unknown"}</span>
                  <span className="text-[11px] text-[var(--text-3)] font-mono shrink-0">{timeAgo(inq.date)}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] text-[var(--text-2)] truncate">{inq.property}</p>
                  <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full ${s.bg} ${s.text}`}>
                    <span className={`w-1 h-1 rounded-full ${s.dot}`} />
                    {inq.status}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </motion.div>
      </div>

      {/* Detail */}
      <AnimatePresence mode="wait">
        {active ? (
          <motion.div key={active.id}
            initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="hidden md:flex flex-1 flex-col overflow-hidden">

            <div className="px-6 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-semibold font-[family-name:var(--font-display)] text-base">{active.senderName}</h2>
                  <p className="text-[12px] text-[var(--text-3)] font-mono mt-0.5">{active.senderEmail}</p>
                </div>
                {prop && (
                  <a href={prop.link} target="_blank" rel="noopener noreferrer"
                    className="text-[11px] text-[var(--accent)] hover:text-[var(--accent-hi)] font-mono transition-colors">
                    View listing ↗
                  </a>
                )}
              </div>
              {prop && (
                <div className="mt-2 flex items-center gap-2 text-[12px] text-[var(--text-2)]">
                  <span>{prop.name}</span>
                  <span className="text-[var(--text-3)]">·</span>
                  <span>{prop.beds}BR/{prop.baths}BA</span>
                  <span className="text-[var(--text-3)]">·</span>
                  <span className="font-mono">${prop.rent.toLocaleString()}/mo</span>
                </div>
              )}
              <div className="flex gap-1 mt-4">
                {(["message", "reply"] as const).map(t => (
                  <button key={t} onClick={() => setTab(t)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors capitalize ${
                      tab === t ? "bg-[var(--accent)] text-white" : "text-[var(--text-3)] hover:text-[var(--text-2)]"
                    }`}>
                    {t === "reply" ? "Frank's Reply" : "Inquiry"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              <AnimatePresence mode="wait">
                {tab === "message" ? (
                  <motion.div key="msg" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                    <Label>Subject</Label>
                    <p className="text-sm mb-5">{active.subject}</p>
                    <Label>Message</Label>
                    <div className="rounded-xl p-4 text-sm text-[var(--text-2)] leading-relaxed whitespace-pre-wrap"
                      style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                      {active.body || "(No preview available)"}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="reply" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                    {active.frankReply ? (
                      <>
                        <div className="flex items-center gap-2 mb-3">
                          <span className="w-5 h-5 rounded bg-[var(--accent)] flex items-center justify-center text-[9px] font-bold text-white">F</span>
                          <Label>Sent by Frank</Label>
                        </div>
                        <div className="rounded-xl p-4 text-sm text-[var(--text-2)] leading-relaxed whitespace-pre-wrap"
                          style={{ background: "var(--accent-dim)", border: "1px solid rgba(99,102,241,0.2)" }}>
                          {active.frankReply}
                        </div>
                      </>
                    ) : active.error ? (
                      <div className="rounded-xl p-4 text-sm text-red-400 font-mono"
                        style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.15)" }}>
                        {active.error}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-40 text-[var(--text-3)] gap-2">
                        <span className="font-mono text-2xl">◎</span>
                        <p className="text-sm">No reply yet</p>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        ) : (
          <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="hidden md:flex flex-1 items-center justify-center flex-col gap-3 text-[var(--text-3)]">
            <span className="text-4xl font-mono opacity-20">⊠</span>
            <p className="text-sm">Select an inquiry</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Label({ children }: { children: string }) {
  return <p className="text-[10px] uppercase tracking-[0.12em] text-[var(--text-3)] font-mono mb-2">{children}</p>;
}
