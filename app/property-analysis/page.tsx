"use client";
import { useState } from "react";

const PROPERTIES = [
  { id: "prop-1", name: "Auntie Comfort's Oasis", short: "Auntie Comfort" },
  { id: "prop-2", name: "Ohio Ave St. Louis", short: "Ohio Ave" },
  { id: "prop-3", name: "Jessie and James Oasis", short: "Humphrey" },
];

interface LeadType { type: string; priority: string; notes: string }
interface Improvement { title: string; detail: string }
interface MissedOpp { who: string; what: string; action: string }
interface Objection { objection: string; fix: string }
interface OutreachTarget { company: string; reason: string; contact: string | null }

interface Analysis {
  summary: string;
  topLeadTypes: LeadType[];
  listingImprovements: Improvement[];
  missedOpportunities: MissedOpp[];
  objections: Objection[];
  pricingStrategy: string;
  outreachTargets: OutreachTarget[];
  immediateActions: string[];
}

interface Result {
  analysis: Analysis;
  property: { name: string; beds: number; baths: number; rent: number; address: string; link: string };
  recentEmailCount: number;
  fetchedAt: string;
}

const PRIORITY_COLORS: Record<string, string> = {
  high: "text-green-400 bg-green-500/10 border-green-500/20",
  medium: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20",
  low: "text-[#666] bg-white/5 border-white/10",
};

export default function PropertyAnalysisPage() {
  const [selectedId, setSelectedId] = useState("prop-3");
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runAnalysis() {
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch(`/api/property-analysis?propertyId=${selectedId}`);
      const data = await res.json();
      if (data.error) { setError(data.error); return; }
      setResult(data);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  const selected = PROPERTIES.find(p => p.id === selectedId)!;

  return (
    <div className="max-w-4xl mx-auto px-5 py-8 space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Property Deep Dive</h1>
        <p className="text-xs text-[#555] mt-1">Frank analyzes a single property — historical leads, missed opportunities, listing fixes, and who to target next.</p>
      </div>

      {/* Property selector */}
      <div className="flex gap-2 flex-wrap">
        {PROPERTIES.map(p => (
          <button key={p.id}
            onClick={() => { setSelectedId(p.id); setResult(null); setError(""); }}
            className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
              selectedId === p.id
                ? "bg-indigo-600 border-indigo-500 text-white"
                : "bg-[#111] border-[#1a1a1a] text-[#888] hover:text-white hover:border-[#333]"
            }`}>
            {p.short}
          </button>
        ))}
      </div>

      {/* Run button */}
      {!result && !loading && (
        <div className="flex flex-col items-center justify-center min-h-[30vh] gap-4">
          <div className="text-5xl">🏠</div>
          <p className="text-sm text-[#555] text-center max-w-sm">
            Frank will pull recent emails + apply historical knowledge to give you a full strategy report for <strong className="text-white">{selected.name}</strong>.
          </p>
          <button
            onClick={runAnalysis}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
          >
            Analyse {selected.short}
          </button>
          {error && <p className="text-xs text-red-400 text-center max-w-sm">{error}</p>}
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center min-h-[30vh] gap-3">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-[#555]">Frank is reviewing {selected.short}…</p>
        </div>
      )}

      {result && !loading && (
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">{result.property.name}</h2>
              <p className="text-xs text-[#555] font-mono">{result.property.address} · {result.property.beds}BR/{result.property.baths}BA · ${result.property.rent.toLocaleString()}/mo</p>
              <p className="text-xs text-[#444] mt-1">{result.recentEmailCount} recent emails pulled · {new Date(result.fetchedAt).toLocaleString()}</p>
            </div>
            <button onClick={runAnalysis} disabled={loading}
              className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg transition-colors shrink-0">
              Re-run
            </button>
          </div>

          {/* Summary */}
          <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-5">
            <p className="text-sm text-indigo-200 leading-relaxed">{result.analysis.summary}</p>
          </div>

          {/* Immediate Actions */}
          {result.analysis.immediateActions?.length > 0 && (
            <Section title="Do These Now">
              <div className="flex flex-col gap-2">
                {result.analysis.immediateActions.map((action, i) => (
                  <div key={i} className="flex items-start gap-3 bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3">
                    <span className="text-amber-400 font-bold text-sm shrink-0">{i + 1}</span>
                    <p className="text-sm text-[#ccc]">{action}</p>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Missed Opportunities */}
          {result.analysis.missedOpportunities?.length > 0 && (
            <Section title="Missed Opportunities">
              <div className="flex flex-col gap-3">
                {result.analysis.missedOpportunities.map((m, i) => (
                  <div key={i} className="bg-red-500/5 border border-red-500/20 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-red-400 text-xs font-bold uppercase tracking-widest">Who</span>
                      <p className="text-sm font-medium text-red-200">{m.who}</p>
                    </div>
                    <p className="text-xs text-[#888] mb-2">{m.what}</p>
                    <p className="text-xs text-green-400">→ {m.action}</p>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Top Lead Types */}
          {result.analysis.topLeadTypes?.length > 0 && (
            <Section title="Best Lead Types to Target">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {result.analysis.topLeadTypes.map((lt, i) => (
                  <div key={i} className="bg-[#111] border border-[#1a1a1a] rounded-xl p-4">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium">{lt.type}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full border ${PRIORITY_COLORS[lt.priority] || PRIORITY_COLORS.low}`}>
                        {lt.priority}
                      </span>
                    </div>
                    <p className="text-xs text-[#666]">{lt.notes}</p>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Listing Improvements */}
          {result.analysis.listingImprovements?.length > 0 && (
            <Section title="Fix Your Listing">
              <div className="flex flex-col gap-3">
                {result.analysis.listingImprovements.map((item, i) => (
                  <div key={i} className="bg-[#111] border border-[#1a1a1a] rounded-xl p-4">
                    <p className="text-sm font-medium mb-1">{item.title}</p>
                    <p className="text-xs text-[#666]">{item.detail}</p>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Objections */}
          {result.analysis.objections?.length > 0 && (
            <Section title="Common Objections & How to Handle Them">
              <div className="flex flex-col gap-3">
                {result.analysis.objections.map((o, i) => (
                  <div key={i} className="bg-[#111] border border-[#1a1a1a] rounded-xl p-4">
                    <p className="text-sm font-medium text-[#ccc] mb-1">"{o.objection}"</p>
                    <p className="text-xs text-indigo-400">→ {o.fix}</p>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {/* Pricing */}
          {result.analysis.pricingStrategy && (
            <Section title="Pricing Strategy">
              <div className="bg-[#111] border border-[#1a1a1a] rounded-xl p-4">
                <p className="text-sm text-[#ccc] leading-relaxed">{result.analysis.pricingStrategy}</p>
              </div>
            </Section>
          )}

          {/* Outreach Targets */}
          {result.analysis.outreachTargets?.length > 0 && (
            <Section title="Who Frank Would Cold Email Next">
              <div className="flex flex-col gap-3">
                {result.analysis.outreachTargets.map((t, i) => (
                  <div key={i} className="bg-[#111] border border-[#1a1a1a] rounded-xl p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <p className="text-sm font-medium">{t.company}</p>
                        <p className="text-xs text-[#666] mt-0.5">{t.reason}</p>
                      </div>
                      {t.contact && (
                        <span className="text-[11px] font-mono text-indigo-400 shrink-0">{t.contact}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-widest text-[#444] mb-3">{title}</p>
      {children}
    </div>
  );
}
