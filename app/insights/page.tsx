"use client";
import { useState, useEffect } from "react";

interface ProspectType { type: string; count: number; notes: string }
interface Pattern { title: string; detail: string }
interface Objection { objection: string; frequency: string; suggestion: string }
interface Recommendation { title: string; detail: string }

interface Analysis {
  totalInquiries: number;
  byProperty: Record<string, number>;
  commonQuestions: string[];
  prospectTypes: ProspectType[];
  patterns: Pattern[];
  objections: Objection[];
  recommendations: Recommendation[];
  summary: string;
}

interface Email {
  property: string;
  senderName: string;
  subject: string;
  date: string;
}

const FREQ_COLORS: Record<string, string> = {
  high: "bg-red-500/10 text-red-400 border-red-500/20",
  medium: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  low: "bg-white/5 text-white/40 border-white/10",
};

export default function InsightsPage() {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [emails, setEmails] = useState<Email[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ran, setRan] = useState(false);

  async function runAnalysis() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/outreach/analyze");
      const data = await res.json();
      if (data.error) { setError(data.error); return; }
      setAnalysis(data.analysis);
      setEmails(data.emails || []);
      setRan(true);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  if (!ran) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <div className="text-4xl">🔍</div>
        <h1 className="text-xl font-semibold">Inquiry Insights</h1>
        <p className="text-sm text-[#666] text-center max-w-sm">
          Frank will comb through all FurnishedFinder emails from the last 60 days and tell you what he learned.
        </p>
        <button
          onClick={runAnalysis}
          disabled={loading}
          className="mt-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
        >
          {loading ? "Analysing…" : "Run Analysis"}
        </button>
        {error && <p className="text-xs text-red-400 max-w-sm text-center">{error}</p>}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-3">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-[#666]">Frank is reading through your emails…</p>
      </div>
    );
  }

  if (!analysis) return null;

  return (
    <div className="max-w-4xl mx-auto px-5 py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Inquiry Insights</h1>
          <p className="text-xs text-[#555] mt-0.5">Last 60 days · {emails.length} emails analysed</p>
        </div>
        <button
          onClick={runAnalysis}
          disabled={loading}
          className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg transition-colors"
        >
          {loading ? "Running…" : "Re-run"}
        </button>
      </div>

      {/* Summary */}
      <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-5">
        <p className="text-sm text-indigo-200 leading-relaxed">{analysis.summary}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Total Inquiries" value={analysis.totalInquiries} />
        {Object.entries(analysis.byProperty || {}).map(([prop, count]) => (
          <Stat key={prop} label={prop.replace("Florissant Comfort Home", "Florissant").replace("Ohio Ave St. Louis", "Ohio Ave").replace("Tower Grove East", "Tower Grove")} value={count as number} />
        ))}
      </div>

      {/* Prospect Types */}
      {analysis.prospectTypes?.length > 0 && (
        <Section title="Who's Inquiring">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.prospectTypes.map((pt, i) => (
              <div key={i} className="bg-[#111] border border-[#1a1a1a] rounded-xl p-4">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-medium">{pt.type}</p>
                  <span className="text-xs text-[#555]">{pt.count} inquiries</span>
                </div>
                <p className="text-xs text-[#666]">{pt.notes}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Common Questions */}
      {analysis.commonQuestions?.length > 0 && (
        <Section title="Most Common Questions">
          <div className="flex flex-col gap-2">
            {analysis.commonQuestions.map((q, i) => (
              <div key={i} className="flex items-start gap-3 bg-[#111] border border-[#1a1a1a] rounded-xl px-4 py-3">
                <span className="text-xs text-[#444] font-mono mt-0.5">{String(i + 1).padStart(2, "0")}</span>
                <p className="text-sm text-[#ccc]">{q}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Patterns */}
      {analysis.patterns?.length > 0 && (
        <Section title="Patterns Frank Noticed">
          <div className="flex flex-col gap-3">
            {analysis.patterns.map((p, i) => (
              <div key={i} className="bg-[#111] border border-[#1a1a1a] rounded-xl p-4">
                <p className="text-sm font-medium mb-1">{p.title}</p>
                <p className="text-xs text-[#666]">{p.detail}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Objections */}
      {analysis.objections?.length > 0 && (
        <Section title="Objections & Drop-offs">
          <div className="flex flex-col gap-3">
            {analysis.objections.map((o, i) => (
              <div key={i} className="bg-[#111] border border-[#1a1a1a] rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-sm font-medium flex-1">{o.objection}</p>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full border ${FREQ_COLORS[o.frequency] || FREQ_COLORS.low}`}>
                    {o.frequency}
                  </span>
                </div>
                <p className="text-xs text-indigo-400">💡 {o.suggestion}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* Recommendations */}
      {analysis.recommendations?.length > 0 && (
        <Section title="Frank's Recommendations">
          <div className="flex flex-col gap-3">
            {analysis.recommendations.map((r, i) => (
              <div key={i} className="bg-green-500/5 border border-green-500/20 rounded-xl p-4">
                <p className="text-sm font-medium text-green-400 mb-1">{r.title}</p>
                <p className="text-xs text-[#888]">{r.detail}</p>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-[#111] border border-[#1a1a1a] rounded-xl p-4 text-center">
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-[#555] mt-0.5">{label}</p>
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
