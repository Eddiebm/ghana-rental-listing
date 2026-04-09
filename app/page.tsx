"use client";

import { useState } from "react";

const MODELS = ["claude-sonnet-4-6", "claude-opus-4-6", "gpt-4o", "gpt-4o-mini"];
const CHANNELS = ["Telegram", "iMessage", "WhatsApp", "Slack", "Discord"];

type Rule = { id: string; label: string; enabled: boolean };

const DEFAULT_RULES: Rule[] = [
  { id: "ask_spend", label: "Ask before spending any money", enabled: true },
  { id: "ask_deploy", label: "Ask before deploying code", enabled: true },
  { id: "daily_summary", label: "Send daily summary at 9am", enabled: true },
  { id: "ask_new_contacts", label: "Ask before contacting new people", enabled: true },
  { id: "spend_alert", label: "Alert me for any transaction over $5", enabled: true },
  { id: "no_skills", label: "Do not install new skills without approval", enabled: true },
];

export default function ConfigBuilder() {
  const [name, setName] = useState("Frank");
  const [model, setModel] = useState(MODELS[0]);
  const [apiKey, setApiKey] = useState("");
  const [spendLimit, setSpendLimit] = useState("50");
  const [channel, setChannel] = useState(CHANNELS[0]);
  const [rules, setRules] = useState<Rule[]>(DEFAULT_RULES);
  const [personality, setPersonality] = useState(
    "You are Frank, a focused AI operator. You help your owner build and run their business. You are direct, efficient, and always ask before taking actions that involve money or external impact."
  );
  const [generated, setGenerated] = useState(false);
  const [config, setConfig] = useState("");

  function toggleRule(id: string) {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  }

  function handleGenerate() {
    const configObj = {
      agent: {
        name,
        personality,
        model,
        channel,
      },
      safety: {
        spendLimitUSD: parseFloat(spendLimit) || 50,
        rules: rules.filter((r) => r.enabled).map((r) => r.id),
      },
      api: {
        keyHint: apiKey ? `${apiKey.slice(0, 8)}...` : "NOT SET",
      },
      createdAt: new Date().toISOString(),
    };
    setConfig(JSON.stringify(configObj, null, 2));
    setGenerated(true);
  }

  function handleDownload() {
    const blob = new Blob([config], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "frank-config.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="max-w-2xl mx-auto px-6 py-10">
        <h1 className="text-2xl font-bold mb-1">Configure Frank</h1>
        <p className="text-white/50 text-sm mb-8">
          Set up your AI operator. This generates a config file you upload to your server once.
        </p>

        {/* Identity */}
        <Section title="Identity">
          <Field label="Agent Name">
            <input
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-indigo-500 transition-colors"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Frank"
            />
          </Field>
          <Field label="Personality">
            <textarea
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder-white/20 focus:outline-none focus:border-indigo-500 transition-colors resize-none h-24"
              value={personality}
              onChange={(e) => setPersonality(e.target.value)}
            />
          </Field>
        </Section>

        {/* Brain */}
        <Section title="Brain">
          <Field label="AI Model">
            <select
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            >
              {MODELS.map((m) => (
                <option key={m} value={m} className="bg-[#1a1a2e]">
                  {m}
                </option>
              ))}
            </select>
          </Field>
          <Field label="API Key">
            <input
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white font-mono placeholder-white/20 focus:outline-none focus:border-indigo-500 transition-colors"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-ant-... or sk-..."
            />
            <p className="text-xs text-white/30 mt-1.5">
              Stored locally only. Never sent anywhere except your own server.
            </p>
          </Field>
        </Section>

        {/* Safety */}
        <Section title="Safety">
          <Field label="Monthly Spend Limit (USD)">
            <div className="flex items-center gap-2">
              <span className="text-white/40 text-sm">$</span>
              <input
                className="w-28 bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
                type="number"
                min="1"
                value={spendLimit}
                onChange={(e) => setSpendLimit(e.target.value)}
              />
              <span className="text-white/40 text-sm">Frank cannot exceed this</span>
            </div>
          </Field>
          <Field label="Frank's Rules">
            <div className="space-y-3 mt-1">
              {rules.map((rule) => (
                <label
                  key={rule.id}
                  className="flex items-center gap-3 cursor-pointer"
                  onClick={() => toggleRule(rule.id)}
                >
                  <div
                    className={`w-5 h-5 rounded flex items-center justify-center border transition-colors flex-shrink-0 ${
                      rule.enabled
                        ? "bg-indigo-500 border-indigo-500"
                        : "border-white/20 bg-transparent"
                    }`}
                  >
                    {rule.enabled && (
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <span className={`text-sm ${rule.enabled ? "text-white" : "text-white/30"}`}>
                    {rule.label}
                  </span>
                </label>
              ))}
            </div>
          </Field>
        </Section>

        {/* Channel */}
        <Section title="Channel">
          <Field label="How Frank talks to you">
            <select
              className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
            >
              {CHANNELS.map((c) => (
                <option key={c} value={c} className="bg-[#1a1a2e]">
                  {c}
                </option>
              ))}
            </select>
          </Field>
        </Section>

        {/* Generate Button */}
        <div className="mt-8">
          <button
            onClick={handleGenerate}
            className="w-full bg-indigo-600 hover:bg-indigo-500 transition-colors text-white font-semibold py-3 rounded-lg text-sm"
          >
            Generate Frank Config
          </button>
        </div>

        {/* Config Output */}
        {generated && (
          <div className="mt-6 rounded-lg border border-white/10 bg-white/5 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-400" />
                <span className="text-sm font-medium text-white/70">frank-config.json — ready</span>
              </div>
              <button
                onClick={handleDownload}
                className="text-xs bg-indigo-600 hover:bg-indigo-500 transition-colors px-3 py-1.5 rounded font-medium"
              >
                Download
              </button>
            </div>
            <pre className="p-4 text-xs text-green-300 font-mono overflow-x-auto leading-relaxed">
              {config}
            </pre>
            <div className="px-4 py-3 border-t border-white/10">
              <p className="text-xs text-white/40">
                Save this file. When your Hetzner server is ready, you will upload this to Frank.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-8">
      <h2 className="text-xs font-semibold text-indigo-400 uppercase tracking-widest mb-4">
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm text-white/60 mb-1.5">{label}</label>
      {children}
    </div>
  );
}
