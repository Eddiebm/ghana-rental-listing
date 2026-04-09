"use client";
import { useState } from "react";
import { PROPERTIES, type Property } from "@/lib/data";

export default function PropertiesPage() {
  const [properties, setProperties] = useState(PROPERTIES);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Property>>({});

  const startEdit = (p: Property) => {
    setEditing(p.id);
    setForm(p);
  };

  const saveEdit = () => {
    setProperties((prev) =>
      prev.map((p) => (p.id === editing ? { ...p, ...form } : p))
    );
    setEditing(null);
  };

  return (
    <div className="p-4 md:p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">Properties</h1>
          <p className="text-sm text-[#666] mt-0.5">{properties.length} active listings</p>
        </div>
        <button className="bg-white text-black text-sm font-semibold px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors">
          + Add Property
        </button>
      </div>

      <div className="flex flex-col gap-4">
        {properties.map((p) => (
          <div key={p.id} className="bg-[#111] border border-[#1a1a1a] rounded-xl p-5">
            {editing === p.id ? (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-[#555] mb-1 block">Property Name</label>
                    <input
                      className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#333]"
                      value={form.name ?? ""}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#555] mb-1 block">Monthly Rent ($)</label>
                    <input
                      type="number"
                      className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#333]"
                      value={form.rent ?? ""}
                      onChange={(e) => setForm((f) => ({ ...f, rent: Number(e.target.value) }))}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#555] mb-1 block">Address</label>
                    <input
                      className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#333]"
                      value={form.address ?? ""}
                      onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#555] mb-1 block">Inquiry Email</label>
                    <input
                      className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#333]"
                      value={form.email ?? ""}
                      onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#555] mb-1 block">Beds</label>
                    <input
                      type="number"
                      className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#333]"
                      value={form.beds ?? ""}
                      onChange={(e) => setForm((f) => ({ ...f, beds: Number(e.target.value) }))}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[#555] mb-1 block">Baths</label>
                    <input
                      type="number"
                      className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#333]"
                      value={form.baths ?? ""}
                      onChange={(e) => setForm((f) => ({ ...f, baths: Number(e.target.value) }))}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-[#555] mb-1 block">Listing URL</label>
                  <input
                    className="w-full bg-[#0a0a0a] border border-[#222] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#333]"
                    value={form.link ?? ""}
                    onChange={(e) => setForm((f) => ({ ...f, link: e.target.value }))}
                  />
                </div>
                <div className="flex gap-2 mt-1">
                  <button onClick={saveEdit} className="bg-white text-black text-sm font-semibold px-4 py-2 rounded-lg">Save</button>
                  <button onClick={() => setEditing(null)} className="border border-[#222] text-[#666] text-sm px-4 py-2 rounded-lg">Cancel</button>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="font-semibold text-white">{p.name}</h2>
                    <p className="text-sm text-[#888] mt-0.5">{p.address}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${p.active ? "bg-green-500/10 text-green-400 border-green-500/20" : "bg-red-500/10 text-red-400 border-red-500/20"}`}>
                      {p.active ? "Active" : "Inactive"}
                    </span>
                    <button onClick={() => startEdit(p)} className="text-xs border border-[#222] text-[#666] px-3 py-1 rounded-lg hover:bg-[#1a1a1a] transition-colors">
                      Edit
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4">
                  <div className="bg-[#0a0a0a] rounded-lg p-3">
                    <p className="text-xs text-[#888]">Rent</p>
                    <p className="font-semibold text-white text-sm mt-0.5">${p.rent.toLocaleString()}/mo</p>
                  </div>
                  <div className="bg-[#0a0a0a] rounded-lg p-3">
                    <p className="text-xs text-[#888]">Beds/Baths</p>
                    <p className="font-semibold text-white text-sm mt-0.5">{p.beds}BR / {p.baths}BA</p>
                  </div>
                  <div className="bg-[#0a0a0a] rounded-lg p-3">
                    <p className="text-xs text-[#888]">Inquiry Email</p>
                    <p className="font-semibold text-white text-xs mt-0.5 truncate">{p.email}</p>
                  </div>
                  <div className="bg-[#0a0a0a] rounded-lg p-3">
                    <p className="text-xs text-[#555]">Listing</p>
                    <a href={p.link} target="_blank" rel="noopener noreferrer" className="font-semibold text-xs mt-0.5 text-blue-400 hover:underline block">View ↗</a>
                  </div>
                </div>
                <p className="text-xs text-[#555] mt-3">✓ {p.utilities}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
