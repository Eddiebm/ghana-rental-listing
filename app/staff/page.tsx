"use client";
import { useState } from "react";
import { STAFF, PROPERTIES, type StaffMember } from "@/lib/data";

const roleColors: Record<string, string> = {
  cleaning: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  welcome: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  both: "bg-green-500/10 text-green-400 border-green-500/20",
};

const blank: Omit<StaffMember, "id"> = {
  name: "", phone: "", email: "", role: "both", propertyIds: [], active: true,
};

export default function StaffPage() {
  const [staff, setStaff] = useState(STAFF);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<Omit<StaffMember, "id">>(blank);

  const addMember = () => {
    if (!form.name || !form.phone) return;
    setStaff((prev) => [...prev, { ...form, id: `staff-${Date.now()}` }]);
    setForm(blank);
    setAdding(false);
  };

  const remove = (id: string) => setStaff((prev) => prev.filter((s) => s.id !== id));

  const toggleProp = (propId: string) => {
    setForm((f) => ({
      ...f,
      propertyIds: f.propertyIds.includes(propId)
        ? f.propertyIds.filter((p) => p !== propId)
        : [...f.propertyIds, propId],
    }));
  };

  return (
    <div className="p-4 md:p-6 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">Staff</h1>
          <p className="text-sm text-[#666] mt-0.5">Cleaning & welcome crews — 48hr notice required</p>
        </div>
        <button
          onClick={() => setAdding(true)}
          className="bg-white text-black text-sm font-semibold px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          + Add Staff
        </button>
      </div>

      {/* Alert policy */}
      <div className="bg-[#111] border border-[#1a1a1a] rounded-xl p-4 mb-5 flex items-start gap-3">
        <span className="text-lg">⏰</span>
        <div>
          <p className="text-sm font-medium">Alert Policy</p>
          <p className="text-xs text-[#666] mt-0.5">Staff are notified <strong className="text-[#999]">48 hours before move-in</strong> via SMS + email. They must acknowledge within 2 hours or you are alerted.</p>
        </div>
      </div>

      {/* Add form */}
      {adding && (
        <div className="bg-[#111] border border-[#333] rounded-xl p-5 mb-4">
          <h3 className="font-semibold text-sm mb-4">New Staff Member</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
            <div>
              <label className="text-xs text-[#555] mb-1 block">Full Name *</label>
              <input className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Jane Smith" />
            </div>
            <div>
              <label className="text-xs text-[#555] mb-1 block">Phone *</label>
              <input className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+1 314 555 0100" />
            </div>
            <div>
              <label className="text-xs text-[#555] mb-1 block">Email</label>
              <input className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="jane@example.com" />
            </div>
            <div>
              <label className="text-xs text-[#555] mb-1 block">Role</label>
              <select className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as StaffMember["role"] }))}>
                <option value="both">Cleaning + Welcome</option>
                <option value="cleaning">Cleaning only</option>
                <option value="welcome">Welcome only</option>
              </select>
            </div>
          </div>
          <div className="mb-4">
            <label className="text-xs text-[#555] mb-2 block">Assign to Properties</label>
            <div className="flex flex-wrap gap-2">
              {PROPERTIES.map((p) => (
                <button
                  key={p.id}
                  onClick={() => toggleProp(p.id)}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${form.propertyIds.includes(p.id) ? "bg-white text-black border-white" : "border-[#222] text-[#666] hover:border-[#333]"}`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={addMember} className="bg-white text-black text-sm font-semibold px-4 py-2 rounded-lg">Add Member</button>
            <button onClick={() => { setAdding(false); setForm(blank); }} className="border border-[#222] text-[#666] text-sm px-4 py-2 rounded-lg">Cancel</button>
          </div>
        </div>
      )}

      {/* Staff list */}
      <div className="flex flex-col gap-3">
        {staff.map((s) => (
          <div key={s.id} className="bg-[#111] border border-[#1a1a1a] rounded-xl p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm">{s.name}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${roleColors[s.role]}`}>
                    {s.role === "both" ? "Clean + Welcome" : s.role}
                  </span>
                </div>
                <p className="text-xs text-[#666] mt-1">{s.phone} {s.email ? `· ${s.email}` : ""}</p>
              </div>
              <button onClick={() => remove(s.id)} className="text-xs text-red-400 hover:text-red-300 border border-red-500/20 px-3 py-1 rounded-lg">Remove</button>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {s.propertyIds.map((pid) => {
                const p = PROPERTIES.find((pr) => pr.id === pid);
                return p ? (
                  <span key={pid} className="text-xs bg-[#0a0a0a] border border-[#1a1a1a] px-2 py-0.5 rounded text-[#666]">
                    🏠 {p.name}
                  </span>
                ) : null;
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
