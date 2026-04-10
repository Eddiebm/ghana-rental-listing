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

interface RiskFlags {
  missouriNumber: boolean;
  urgentMoveIn: boolean;
  longStory: boolean;
  airbnbDisplacement: boolean;
  nonProfessional: boolean;
  triggers: string[];
  level: "none" | "watch" | "flag" | "critical";
}

interface RealInquiry {
  id: string; propertyId: string; property: string;
  senderName: string; senderEmail: string;
  subject: string; body: string; date: string;
  status: string; phone?: string; riskFlags?: RiskFlags;
  frankReply?: string; error?: string;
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

interface ScreenForm {
  residentScore: string;
  eviction: boolean;
  criminal: boolean;
  incomeVerified: boolean;
  moveIn: string;
  moveOut: string;
  occupants: string;
}

const DEFAULT_FORM: ScreenForm = {
  residentScore: "", eviction: false, criminal: false,
  incomeVerified: false, moveIn: "", moveOut: "", occupants: "1",
};

export default function InboxPage() {
  const [inquiries, setInquiries] = useState<RealInquiry[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState("");
  const [selected, setSelected]   = useState<string | null>(null);
  const [tab, setTab]             = useState<"message" | "reply">("message");

  // Reply modal
  const [replyOpen, setReplyOpen]       = useState(false);
  const [replyBody, setReplyBody]       = useState("");
  const [replySending, setReplySending] = useState(false);
  const [replySent, setReplySent]       = useState(false);
  const [replyError, setReplyError]     = useState("");

  async function sendReply() {
    if (!active || !replyBody.trim()) return;
    setReplySending(true);
    setReplyError("");
    try {
      const res = await fetch("/api/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: active.propertyId,
          to: active.senderEmail,
          toName: active.senderName,
          subject: active.subject,
          body: replyBody,
        }),
      });
      const data = await res.json();
      if (data.error) setReplyError(data.error);
      else setReplySent(true);
    } catch (e) {
      setReplyError(String(e));
    } finally {
      setReplySending(false);
    }
  }

  function openReply() {
    setReplyBody(active?.frankReply || "");
    setReplySent(false);
    setReplyError("");
    setReplyOpen(true);
  }

  // Screening modal
  const [screenOpen, setScreenOpen]     = useState(false);
  const [form, setForm]                 = useState<ScreenForm>(DEFAULT_FORM);
  const [screening, setScreening]       = useState(false);
  const [verdict, setVerdict]           = useState<{ verdict: string; reasons: string[]; emailSent: boolean } | null>(null);

  function openScreen() { setForm(DEFAULT_FORM); setVerdict(null); setScreenOpen(true); }

  async function submitScreen() {
    if (!active) return;
    setScreening(true);
    try {
      const res = await fetch("/api/screen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: active.propertyId,
          prospectName: active.senderName,
          prospectEmail: active.senderEmail,
          moveIn: form.moveIn,
          moveOut: form.moveOut,
          occupants: form.occupants,
          residentScore: parseInt(form.residentScore) || 0,
          eviction: form.eviction,
          criminal: form.criminal,
          incomeVerified: form.incomeVerified,
        }),
      });
      const data = await res.json();
      setVerdict(data);
    } catch (e) {
      setVerdict({ verdict: "error", reasons: [String(e)], emailSent: false });
    } finally {
      setScreening(false);
    }
  }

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
                  <div className="flex items-center gap-1 shrink-0">
                    {inq.riskFlags?.level === "critical" && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/40 font-mono font-bold">
                        🛑 Critical
                      </span>
                    )}
                    {inq.riskFlags?.level === "flag" && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/25 font-mono">
                        🚨 Risk
                      </span>
                    )}
                    {inq.riskFlags?.level === "watch" && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/25 font-mono">
                        ⚠ Watch
                      </span>
                    )}
                    <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full ${s.bg} ${s.text}`}>
                      <span className={`w-1 h-1 rounded-full ${s.dot}`} />
                      {inq.status}
                    </span>
                  </div>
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
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold font-[family-name:var(--font-display)] text-base">{active.senderName}</h2>
                  <p className="text-[12px] text-[var(--text-3)] font-mono mt-0.5">{active.senderEmail}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {prop && (
                    <a href={prop.link} target="_blank" rel="noopener noreferrer"
                      className="text-[11px] text-[var(--accent)] hover:text-[var(--accent-hi)] font-mono transition-colors">
                      View listing ↗
                    </a>
                  )}
                  <button onClick={openReply}
                    className="text-[11px] px-3 py-1.5 rounded-lg font-semibold transition-colors"
                    style={{ background: "rgba(99,102,241,0.12)", color: "rgb(165,180,252)", border: "1px solid rgba(99,102,241,0.25)" }}>
                    Reply
                  </button>
                  <button onClick={openScreen}
                    className="text-[11px] px-3 py-1.5 rounded-lg font-semibold transition-colors"
                    style={{ background: "rgba(34,197,94,0.12)", color: "rgb(134,239,172)", border: "1px solid rgba(34,197,94,0.25)" }}>
                    Approve →
                  </button>
                </div>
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
              {active.riskFlags && active.riskFlags.level !== "none" && (() => {
                const isCritical = active.riskFlags.level === "critical";
                const isFlag = active.riskFlags.level === "flag";
                const bgColor = isCritical ? "rgba(239,68,68,0.10)" : isFlag ? "rgba(239,68,68,0.07)" : "rgba(245,158,11,0.07)";
                const borderColor = isCritical ? "rgba(239,68,68,0.35)" : isFlag ? "rgba(239,68,68,0.22)" : "rgba(245,158,11,0.22)";
                const textColor = isCritical || isFlag ? "text-red-300" : "text-amber-300";
                const subColor = isCritical || isFlag ? "text-red-400/80" : "text-amber-400/80";
                const icon = isCritical ? "🛑" : isFlag ? "🚨" : "⚠️";
                const headline = isCritical
                  ? "Do not approve — eviction-flight pattern detected"
                  : isFlag ? "High risk — manual review required"
                  : "Watch — review before approving";
                const explanation = isCritical
                  ? "This is a known eviction pattern: a local person currently living at an Airbnb or hotel, unable to get a traditional lease. Airbnb requires no rental history — it's where people land after eviction. Frank replied but do not commit without full background check, rental history, and landlord references."
                  : "Local or urgent applicants frequently have a recent eviction or housing crisis. Run background check + rental history before approving.";
                return (
                  <div className="mt-3 rounded-xl px-3 py-3 text-[12px] space-y-1.5"
                    style={{ background: bgColor, border: `1px solid ${borderColor}` }}>
                    <div className="flex items-center gap-2">
                      <span>{icon}</span>
                      <span className={`font-semibold ${textColor}`}>{headline}</span>
                      {active.phone && (
                        <span className="font-mono text-[11px] text-[var(--text-3)] ml-auto">{active.phone}</span>
                      )}
                    </div>
                    <ul className="space-y-0.5 pl-1">
                      {active.riskFlags.triggers.map((t, i) => (
                        <li key={i} className={`text-[11px] ${subColor}`}>· {t}</li>
                      ))}
                    </ul>
                    <p className="text-[11px] text-[var(--text-3)] pt-0.5 leading-relaxed">{explanation}</p>
                  </div>
                );
              })()}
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

      {/* Reply modal */}
      <AnimatePresence>
        {replyOpen && active && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
              onClick={() => !replySending && setReplyOpen(false)} />

            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }}
              transition={{ type: "spring", stiffness: 280, damping: 28 }}
              className="fixed inset-x-4 bottom-0 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 z-50 w-full md:w-[520px] rounded-2xl rounded-b-none md:rounded-2xl overflow-hidden"
              style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>

              <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid var(--border)" }}>
                <div>
                  <p className="font-semibold text-[15px]">Reply to {active.senderName.split(" ")[0]}</p>
                  <p className="text-[11px] text-[var(--text-3)] font-mono mt-0.5">{active.senderEmail}</p>
                </div>
                <button onClick={() => setReplyOpen(false)} disabled={replySending}
                  className="text-[var(--text-3)] hover:text-[var(--text-1)] text-lg leading-none transition-colors">✕</button>
              </div>

              <div className="px-5 py-5 space-y-4">
                {replySent ? (
                  <div className="rounded-xl p-4 text-center space-y-2" style={{ background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)" }}>
                    <p className="text-2xl">✉️</p>
                    <p className="font-semibold text-indigo-300">Sent</p>
                    <p className="text-xs text-[var(--text-3)]">Your reply was sent from the {active.property} inbox</p>
                    <button onClick={() => setReplyOpen(false)}
                      className="mt-2 w-full py-2 rounded-xl text-sm font-medium transition-colors"
                      style={{ background: "var(--bg-hover)", border: "1px solid var(--border)" }}>Close</button>
                  </div>
                ) : (
                  <>
                    <div className="text-[11px] text-[var(--text-3)] font-mono px-1">
                      Re: {active.subject}
                    </div>
                    <textarea
                      rows={8}
                      value={replyBody}
                      onChange={e => setReplyBody(e.target.value)}
                      placeholder={`Hi ${active.senderName.split(" ")[0]},\n\n`}
                      className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-xl px-4 py-3 text-sm text-[var(--text-1)] resize-none focus:outline-none focus:border-[var(--accent)] leading-relaxed"
                    />
                    {replyError && (
                      <p className="text-xs text-red-400 font-mono">{replyError}</p>
                    )}
                    <button onClick={sendReply} disabled={replySending || !replyBody.trim()}
                      className="w-full py-3 rounded-xl font-semibold text-sm transition-colors disabled:opacity-40"
                      style={{ background: "var(--accent)", color: "white" }}>
                      {replySending ? "Sending…" : "Send from Frank"}
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Screening modal */}
      <AnimatePresence>
        {screenOpen && active && (
          <>
            {/* Backdrop */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
              onClick={() => !screening && setScreenOpen(false)} />

            {/* Panel */}
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }}
              transition={{ type: "spring", stiffness: 280, damping: 28 }}
              className="fixed inset-x-4 bottom-0 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 z-50 w-full md:w-[480px] rounded-2xl rounded-b-none md:rounded-2xl overflow-hidden"
              style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>

              {/* Header */}
              <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: "1px solid var(--border)" }}>
                <div>
                  <p className="font-semibold text-[15px]">Screen {active.senderName.split(" ")[0]}</p>
                  <p className="text-[11px] text-[var(--text-3)] font-mono mt-0.5">Enter RentSpree report results</p>
                </div>
                <button onClick={() => setScreenOpen(false)} disabled={screening}
                  className="text-[var(--text-3)] hover:text-[var(--text-1)] text-lg leading-none transition-colors">✕</button>
              </div>

              {verdict ? (
                /* Result screen */
                <div className="px-5 py-6 space-y-4">
                  {verdict.verdict === "approve" && (
                    <div className="rounded-xl p-4 text-center space-y-1" style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.2)" }}>
                      <p className="text-3xl">✅</p>
                      <p className="font-semibold text-green-300">Approved</p>
                      <p className="text-xs text-[var(--text-3)]">Lease + deposit instructions sent to {active.senderEmail}</p>
                    </div>
                  )}
                  {verdict.verdict === "decline" && (
                    <div className="rounded-xl p-4 text-center space-y-1" style={{ background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" }}>
                      <p className="text-3xl">❌</p>
                      <p className="font-semibold text-red-300">Declined</p>
                      <p className="text-xs text-red-400/70">{verdict.reasons.join(" · ")}</p>
                      <p className="text-xs text-[var(--text-3)] mt-1">Polite decline sent to {active.senderEmail}</p>
                    </div>
                  )}
                  {verdict.verdict === "review" && (
                    <div className="rounded-xl p-4 text-center space-y-1" style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)" }}>
                      <p className="text-3xl">⚠️</p>
                      <p className="font-semibold text-amber-300">Needs your review</p>
                      <p className="text-xs text-amber-400/70">{verdict.reasons.join(" · ")}</p>
                      <p className="text-xs text-[var(--text-3)] mt-1">No email sent. Check Telegram for details.</p>
                    </div>
                  )}
                  <button onClick={() => setScreenOpen(false)}
                    className="w-full py-2.5 rounded-xl text-sm font-medium transition-colors"
                    style={{ background: "var(--bg-hover)", border: "1px solid var(--border)" }}>
                    Close
                  </button>
                </div>
              ) : (
                /* Form */
                <div className="px-5 py-5 space-y-5">
                  {/* Dates + occupants */}
                  <div className="grid grid-cols-3 gap-3">
                    <Field label="Move-in">
                      <input type="date" value={form.moveIn} onChange={e => setForm(f => ({ ...f, moveIn: e.target.value }))}
                        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text-1)] focus:outline-none focus:border-[var(--accent)]" />
                    </Field>
                    <Field label="Move-out">
                      <input type="date" value={form.moveOut} onChange={e => setForm(f => ({ ...f, moveOut: e.target.value }))}
                        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text-1)] focus:outline-none focus:border-[var(--accent)]" />
                    </Field>
                    <Field label="Occupants">
                      <input type="number" min="1" max="6" value={form.occupants} onChange={e => setForm(f => ({ ...f, occupants: e.target.value }))}
                        className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text-1)] focus:outline-none focus:border-[var(--accent)]" />
                    </Field>
                  </div>

                  {/* ResidentScore */}
                  <Field label="TransUnion ResidentScore (350–850)">
                    <input type="number" min="350" max="850" placeholder="e.g. 680"
                      value={form.residentScore} onChange={e => setForm(f => ({ ...f, residentScore: e.target.value }))}
                      className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm text-[var(--text-1)] focus:outline-none focus:border-[var(--accent)]" />
                    {form.residentScore && (
                      <p className={`text-[11px] mt-1 font-mono ${
                        parseInt(form.residentScore) >= 700 ? "text-green-400" :
                        parseInt(form.residentScore) >= 650 ? "text-amber-400" : "text-red-400"
                      }`}>
                        {parseInt(form.residentScore) >= 700 ? "✓ Strong" :
                         parseInt(form.residentScore) >= 650 ? "⚠ Marginal" :
                         parseInt(form.residentScore) >= 580 ? "⚠ Weak" : "✕ Below threshold"}
                      </p>
                    )}
                  </Field>

                  {/* Yes/No toggles */}
                  <div className="space-y-2">
                    {([
                      { key: "eviction",      label: "Eviction on record?",     danger: true },
                      { key: "criminal",      label: "Criminal record?",         danger: true },
                      { key: "incomeVerified", label: "Income verified?",        danger: false },
                    ] as const).map(({ key, label, danger }) => (
                      <div key={key} className="flex items-center justify-between px-3 py-2.5 rounded-xl"
                        style={{ background: "var(--bg-hover)", border: "1px solid var(--border)" }}>
                        <span className="text-sm text-[var(--text-2)]">{label}</span>
                        <div className="flex gap-1">
                          {["Yes", "No"].map(opt => {
                            const isYes = opt === "Yes";
                            const active = key === "incomeVerified"
                              ? (isYes ? form.incomeVerified : !form.incomeVerified)
                              : (isYes ? (form[key] as boolean) : !(form[key] as boolean));
                            const accent = key === "incomeVerified"
                              ? (isYes ? "rgba(34,197,94,0.2)" : "var(--bg-card)")
                              : (isYes ? "rgba(239,68,68,0.2)" : "rgba(34,197,94,0.2)");
                            return (
                              <button key={opt}
                                onClick={() => setForm(f => ({ ...f, [key]: key === "incomeVerified" ? isYes : isYes }))}
                                className="px-3 py-1 rounded-lg text-xs font-medium transition-colors"
                                style={{ background: active ? accent : "transparent", border: `1px solid ${active ? "transparent" : "var(--border)"}`, color: active ? "white" : "var(--text-3)" }}>
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Submit */}
                  <button onClick={submitScreen} disabled={screening || !form.residentScore || !form.moveIn || !form.moveOut}
                    className="w-full py-3 rounded-xl font-semibold text-sm transition-colors disabled:opacity-40"
                    style={{ background: "var(--accent)", color: "white" }}>
                    {screening ? "Frank is deciding…" : "Submit — Frank decides"}
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-[var(--text-3)] font-mono mb-1.5">{label}</p>
      {children}
    </div>
  );
}

function Label({ children }: { children: string }) {
  return <p className="text-[10px] uppercase tracking-[0.12em] text-[var(--text-3)] font-mono mb-2">{children}</p>;
}
