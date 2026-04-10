"use client";
import { useState } from "react";

export default function SettingsPage() {
  const [sms, setSms] = useState("+14055106989");
  const [notice, setNotice] = useState("48");
  const [frankTone, setFrankTone] = useState("professional-warm");
  const [saved, setSaved] = useState(false);

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="p-4 md:p-6 max-w-2xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Settings</h1>
        <p className="text-sm text-[#666] mt-0.5">Configure Frank, alerts, and email connections</p>
      </div>

      <div className="flex flex-col gap-5">
        {/* Owner Alerts */}
        <div className="bg-[#111] border border-[#1a1a1a] rounded-xl p-5">
          <h2 className="font-semibold text-sm mb-4">Owner Alerts</h2>
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-xs text-[#555] mb-1 block">Your SMS Number</label>
              <input
                className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#333]"
                value={sms}
                onChange={(e) => setSms(e.target.value)}
                placeholder="+1 405 510 6989"
              />
              <p className="text-xs text-[#555] mt-1">Frank texts you when new inquiries arrive or staff don't acknowledge</p>
            </div>
            <div>
              <label className="text-xs text-[#555] mb-1 block">Staff Notice Period (hours)</label>
              <select
                className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                value={notice}
                onChange={(e) => setNotice(e.target.value)}
              >
                <option value="24">24 hours</option>
                <option value="48">48 hours (recommended)</option>
                <option value="72">72 hours</option>
              </select>
            </div>
          </div>
        </div>

        {/* Frank Config */}
        <div className="bg-[#111] border border-[#1a1a1a] rounded-xl p-5">
          <h2 className="font-semibold text-sm mb-4">Frank — AI Leasing Agent</h2>
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-xs text-[#555] mb-1 block">Response Tone</label>
              <select
                className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                value={frankTone}
                onChange={(e) => setFrankTone(e.target.value)}
              >
                <option value="professional-warm">Professional & Warm</option>
                <option value="formal">Formal</option>
                <option value="friendly">Friendly & Casual</option>
              </select>
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm">Auto-reply to new inquiries</p>
                <p className="text-xs text-[#555] mt-0.5">Frank sends initial response immediately</p>
              </div>
              <div className="w-10 h-6 bg-green-500 rounded-full relative cursor-pointer">
                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
              </div>
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm">SMS alert on new inquiry</p>
                <p className="text-xs text-[#555] mt-0.5">Text you within 5 minutes of arrival</p>
              </div>
              <div className="w-10 h-6 bg-green-500 rounded-full relative cursor-pointer">
                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
              </div>
            </div>
            <div className="flex items-center justify-between py-2">
              <div>
                <p className="text-sm">Require acknowledgment from staff</p>
                <p className="text-xs text-[#555] mt-0.5">Alert you if no reply within 2 hours</p>
              </div>
              <div className="w-10 h-6 bg-green-500 rounded-full relative cursor-pointer">
                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
              </div>
            </div>
          </div>
        </div>

        {/* Email Connections */}
        <div className="bg-[#111] border border-[#1a1a1a] rounded-xl p-5">
          <h2 className="font-semibold text-sm mb-1">Email Connections</h2>
          <p className="text-xs text-[#555] mb-4">Connect Gmail accounts to receive inquiries directly</p>
          <div className="flex flex-col gap-2">
            {[
              { email: "auntiecomfortoasis@gmail.com", property: "Auntie Comfort's Oasis — Florissant", connected: false },
              { email: "ayiteybm@gmail.com", property: "Ohio Ave — Dutchtown / Gravois Park", connected: false },
              { email: "sybildobbs@gmail.com", property: "Jessie and James Oasis — Tower Grove East", connected: false },
            ].map((acc) => (
              <div key={acc.email} className="flex items-center justify-between p-3 bg-[#0a0a0a] rounded-lg border border-[#1a1a1a]">
                <div>
                  <p className="text-sm">{acc.email}</p>
                  <p className="text-xs text-[#555]">{acc.property}</p>
                </div>
                <button className="text-xs bg-white text-black font-semibold px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-colors">
                  Connect
                </button>
              </div>
            ))}
          </div>
          <div className="mt-3 p-3 bg-blue-500/5 border border-blue-500/20 rounded-lg">
            <p className="text-xs text-blue-400">💡 Forward emails to <strong>eddie@bannermanmenson.com</strong> for instant Frank monitoring</p>
          </div>
        </div>

        <button
          onClick={save}
          className="bg-white text-black font-semibold py-3 rounded-xl hover:bg-gray-100 transition-colors"
        >
          {saved ? "✅ Saved!" : "Save Settings"}
        </button>
      </div>
    </div>
  );
}
