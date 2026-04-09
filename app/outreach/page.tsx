"use client";
import { useState } from "react";
import { SEED_PROSPECTS, type Prospect, type ProspectStatus } from "@/lib/data";

const TYPE_LABELS: Record<string, string> = {
  hospital: "Hospital",
  healthcare: "Healthcare",
  staffing: "Staffing Agency",
  corporate: "Corporate",
  insurance: "Insurance",
  government: "Government",
  other: "Other",
};

const TYPE_COLORS: Record<string, string> = {
  hospital: "bg-red-500/10 text-red-400 border-red-500/20",
  healthcare: "bg-pink-500/10 text-pink-400 border-pink-500/20",
  staffing: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  corporate: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  insurance: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  government: "bg-green-500/10 text-green-400 border-green-500/20",
  other: "bg-white/5 text-white/40 border-white/10",
};

const STATUS_COLORS: Record<ProspectStatus, string> = {
  researched: "bg-white/5 text-white/40 border-white/10",
  contacted: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  replied: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  interested: "bg-green-500/10 text-green-400 border-green-500/20",
  not_interested: "bg-red-500/10 text-red-400 border-red-500/20",
};

const STATUS_LABELS: Record<ProspectStatus, string> = {
  researched: "Researched",
  contacted: "Contacted",
  replied: "Replied",
  interested: "Interested",
  not_interested: "Not interested",
};

export default function OutreachPage() {
  const [prospects, setProspects] = useState<Prospect[]>(SEED_PROSPECTS);
  const [selected, setSelected] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loadingDraft, setLoadingDraft] = useState<string | null>(null);
  const [loadingResearch, setLoadingResearch] = useState(false);
  const [filter, setFilter] = useState<string>("all");

  const active = prospects.find((p) => p.id === selected);

  const filtered = filter === "all" ? prospects : prospects.filter((p) => p.type === filter);

  const stats = {
    total: prospects.length,
    contacted: prospects.filter((p) => p.status === "contacted").length,
    replied: prospects.filter((p) => p.status === "replied").length,
    interested: prospects.filter((p) => p.status === "interested").length,
  };

  async function generateDraft(prospect: Prospect) {
    setLoadingDraft(prospect.id);
    try {
      const res = await fetch("/api/outreach/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: prospect.company,
          type: prospect.type,
          contactName: prospect.contactName,
          notes: prospect.notes,
        }),
      });
      const data = await res.json();
      if (data.draft) {
        setDrafts((prev) => ({ ...prev, [prospect.id]: data.draft }));
      }
    } finally {
      setLoadingDraft(null);
    }
  }

  async function researchMore() {
    setLoadingResearch(true);
    try {
      const res = await fetch("/api/outreach/research", { method: "POST" });
      const data = await res.json();
      if (data.prospects) {
        const newProspects: Prospect[] = data.prospects.map((p: Partial<Prospect>, i: number) => ({
          id: `p-new-${Date.now()}-${i}`,
          company: p.company || "Unknown",
          type: p.type || "other",
          contactEmail: p.contactEmail || undefined,
          address: p.address || undefined,
          notes: p.notes || undefined,
          status: "researched" as ProspectStatus,
          addedAt: new Date().toISOString(),
        }));
        setProspects((prev) => [...prev, ...newProspects]);
      }
    } finally {
      setLoadingResearch(false);
    }
  }

  function updateStatus(id: string, status: ProspectStatus) {
    setProspects((prev) => prev.map((p) => p.id === id ? { ...p, status } : p));
  }

  return (
    <div className="md:flex md:h-screen">
      {/* List panel */}
      <div className="md:w-80 md:border-r md:border-[#1a1a1a] flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-[#1a1a1a]">
          <div className="flex items-center justify-between mb-3">
            <h1 className="font-semibold text-sm">Outreach</h1>
            <button
              onClick={researchMore}
              disabled={loadingResearch}
              className="text-xs bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-3 py-1.5 rounded-lg font-semibold transition-colors"
            >
              {loadingResearch ? "Researching…" : "🔍 Find More"}
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-1 mb-3">
            {[
              { label: "Total", value: stats.total },
              { label: "Contacted", value: stats.contacted },
              { label: "Replied", value: stats.replied },
              { label: "Interested", value: stats.interested },
            ].map((s) => (
              <div key={s.label} className="bg-[#111] rounded-lg p-2 text-center">
                <p className="text-base font-bold text-white">{s.value}</p>
                <p className="text-[10px] text-[#555]">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Filter */}
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
          >
            <option value="all">All types</option>
            {Object.entries(TYPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        {/* Prospect list */}
        <div className="flex-1 overflow-y-auto">
          {filtered.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelected(p.id)}
              className={`w-full text-left p-4 border-b border-[#1a1a1a] hover:bg-[#111] transition-colors ${selected === p.id ? "bg-[#111]" : ""}`}
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <span className="font-medium text-sm leading-tight">{p.company}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full border shrink-0 ${STATUS_COLORS[p.status]}`}>
                  {STATUS_LABELS[p.status]}
                </span>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full border ${TYPE_COLORS[p.type]}`}>
                {TYPE_LABELS[p.type]}
              </span>
              {p.notes && (
                <p className="text-xs text-[#555] mt-1.5 line-clamp-1">{p.notes}</p>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Detail panel */}
      {active ? (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="p-5 border-b border-[#1a1a1a]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold text-lg">{active.company}</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${TYPE_COLORS[active.type]}`}>
                    {TYPE_LABELS[active.type]}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${STATUS_COLORS[active.status]}`}>
                    {STATUS_LABELS[active.status]}
                  </span>
                </div>
              </div>
              <select
                value={active.status}
                onChange={(e) => updateStatus(active.id, e.target.value as ProspectStatus)}
                className="bg-[#111] border border-[#222] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none"
              >
                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>

            <div className="mt-4 flex flex-col gap-2 text-sm">
              {active.address && (
                <p className="text-[#666]">📍 {active.address}</p>
              )}
              {active.contactName && (
                <p className="text-[#666]">👤 {active.contactName}</p>
              )}
              {active.contactEmail && (
                <p className="text-[#666]">✉️ {active.contactEmail}</p>
              )}
              {active.contactPhone && (
                <p className="text-[#666]">📞 {active.contactPhone}</p>
              )}
              {active.notes && (
                <p className="text-[#888] text-xs mt-1 bg-[#111] rounded-lg p-3 border border-[#1a1a1a]">
                  {active.notes}
                </p>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-[#555] uppercase tracking-wider">Frank&apos;s Outreach Email</p>
              <button
                onClick={() => generateDraft(active)}
                disabled={loadingDraft === active.id}
                className="text-xs bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-3 py-1.5 rounded-lg font-semibold transition-colors"
              >
                {loadingDraft === active.id ? "Drafting…" : drafts[active.id] ? "Regenerate" : "✍️ Draft Email"}
              </button>
            </div>

            {drafts[active.id] ? (
              <>
                <textarea
                  className="w-full bg-[#111] border border-[#222] rounded-xl p-4 text-sm text-[#ccc] leading-relaxed resize-none focus:outline-none focus:border-[#333] min-h-64"
                  value={drafts[active.id]}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [active.id]: e.target.value }))}
                />
                <div className="mt-3 flex gap-2">
                  {active.contactEmail ? (
                    <button
                      onClick={() => updateStatus(active.id, "contacted")}
                      className="flex-1 bg-white text-black font-semibold py-3 rounded-xl text-sm hover:bg-gray-100 transition-colors"
                    >
                      ✅ Mark as Sent
                    </button>
                  ) : (
                    <div className="flex-1 bg-[#111] border border-[#222] rounded-xl py-3 px-4 text-xs text-[#555] text-center">
                      Add contact email to enable sending
                    </div>
                  )}
                </div>
                <p className="text-xs text-[#444] mt-3 text-center">
                  Auto-send via Gmail will be enabled once email credentials are connected in Settings
                </p>
              </>
            ) : (
              <div className="bg-[#111] border border-[#1a1a1a] rounded-xl p-8 text-center text-[#444]">
                <p className="text-2xl mb-2">✍️</p>
                <p className="text-sm">Click &quot;Draft Email&quot; and Frank will write a personalised outreach for {active.company}</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center text-[#444] text-sm">
          Select a prospect to view details and draft outreach
        </div>
      )}
    </div>
  );
}
