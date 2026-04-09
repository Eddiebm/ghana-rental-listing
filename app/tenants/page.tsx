"use client";
import { useState } from "react";
import { PROPERTIES, type Tenant } from "@/lib/data";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  active: "bg-green-500/10 text-green-400 border-green-500/20",
  departed: "bg-[#1a1a1a] text-[#555] border-[#222]",
};

export default function TenantsPage() {
  const [tenants] = useState<Tenant[]>([]);

  const checklistItem = (done: boolean, label: string) => (
    <div className={`flex items-center gap-2 text-xs ${done ? "text-green-400" : "text-[#555]"}`}>
      <span>{done ? "✅" : "⬜"}</span> {label}
    </div>
  );

  return (
    <div className="p-4 md:p-6 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold">Tenants</h1>
          <p className="text-sm text-[#666] mt-0.5">Active leases & move-in tracker</p>
        </div>
        <button className="bg-white text-black text-sm font-semibold px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors">
          + Add Tenant
        </button>
      </div>

      <div className="flex flex-col gap-4">
        {tenants.map((t) => {
          const prop = PROPERTIES.find((p) => p.id === t.propertyId);
          const allClear = t.leagueSigned && t.creditCleared && t.securityPaid;

          return (
            <div key={t.id} className="bg-[#111] border border-[#1a1a1a] rounded-xl p-5">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-semibold">{t.name}</h2>
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColors[t.status]}`}>
                      {t.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#666] mt-0.5">{t.email} · {t.phone}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">${t.rent.toLocaleString()}/mo</p>
                  <p className="text-xs text-[#555] mt-0.5">{prop?.name}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 md:gap-3 mb-4">
                <div className="bg-[#0a0a0a] rounded-lg p-3">
                  <p className="text-xs text-[#555]">Move In</p>
                  <p className="text-sm font-medium mt-0.5">{new Date(t.moveIn).toLocaleDateString()}</p>
                </div>
                <div className="bg-[#0a0a0a] rounded-lg p-3">
                  <p className="text-xs text-[#555]">Move Out</p>
                  <p className="text-sm font-medium mt-0.5">{new Date(t.moveOut).toLocaleDateString()}</p>
                </div>
                <div className="bg-[#0a0a0a] rounded-lg p-3">
                  <p className="text-xs text-[#555]">Duration</p>
                  <p className="text-sm font-medium mt-0.5">3 months</p>
                </div>
              </div>

              <div className="border-t border-[#1a1a1a] pt-4">
                <p className="text-xs text-[#555] mb-2 uppercase tracking-wider">Move-in Checklist</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
                  {checklistItem(t.leagueSigned, "Lease signed")}
                  {checklistItem(t.creditCleared, "Credit check cleared")}
                  {checklistItem(t.securityPaid, "Security deposit paid")}
                  {checklistItem(t.staffAlerted, "Staff alerted (48hr notice)")}
                </div>
                {allClear && !t.staffAlerted && (
                  <button className="bg-white text-black text-xs font-semibold px-4 py-2 rounded-lg hover:bg-gray-100 transition-colors">
                    🔔 Alert Staff Now
                  </button>
                )}
                {t.staffAlerted && (
                  <div className="text-xs text-green-400">✅ Clean crew + welcome crew notified via SMS & email</div>
                )}
              </div>
            </div>
          );
        })}

        {tenants.length === 0 && (
          <div className="text-center py-16 text-[#444]">No tenants yet</div>
        )}
      </div>
    </div>
  );
}
