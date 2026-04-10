"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";

const frankNav = [
  { href: "/",           label: "Config",    icon: "⚙" , exact: true },
  { href: "/dashboard",  label: "Dashboard", icon: "◈"  },
  { href: "/pnl",        label: "P&L",       icon: "↗"  },
  { href: "/controls",   label: "Controls",  icon: "⊡"  },
  { href: "/usage",      label: "API Usage", icon: "∿"  },
];

const leasingNav = [
  { href: "/inbox",          label: "Inbox",          icon: "⊠" },
  { href: "/conversations",  label: "Conversations",  icon: "◎" },
  { href: "/insights",          label: "Insights",       icon: "◬" },
  { href: "/property-analysis", label: "Deep Dive",      icon: "⊛" },
  { href: "/market-scan",       label: "Market Scan",    icon: "◈" },
  { href: "/outreach",          label: "Outreach",       icon: "⊹" },
  { href: "/properties",     label: "Properties",     icon: "⬡" },
  { href: "/staff",          label: "Staff",          icon: "⊕" },
  { href: "/tenants",        label: "Tenants",        icon: "◇" },
  { href: "/settings",       label: "Settings",       icon: "⊘" },
];

function NavItem({ href, label, icon, exact }: { href: string; label: string; icon: string; exact?: boolean }) {
  const path = usePathname();
  const active = exact ? path === href : path.startsWith(href);

  return (
    <Link href={href} className="relative block">
      <motion.div
        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors relative ${
          active
            ? "text-[var(--text-1)]"
            : "text-[var(--text-3)] hover:text-[var(--text-2)]"
        }`}
        whileHover={{ x: active ? 0 : 2 }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
      >
        {active && (
          <motion.div
            layoutId="sidebar-active"
            className="absolute inset-0 bg-[var(--bg-hover)] border border-[var(--border-hi)] rounded-lg"
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          />
        )}
        <span className="relative z-10 font-mono text-xs w-4 text-center opacity-60">{icon}</span>
        <span className="relative z-10">{label}</span>
        {active && (
          <motion.div
            layoutId="sidebar-dot"
            className="ml-auto w-1 h-1 rounded-full bg-[var(--accent)] relative z-10"
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          />
        )}
      </motion.div>
    </Link>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="text-[10px] uppercase tracking-[0.15em] text-[var(--text-3)] font-[family-name:var(--font-mono)] px-3 pt-5 pb-1.5">
      {children}
    </p>
  );
}

export default function Sidebar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden md:flex fixed left-0 top-0 h-screen w-56 flex-col z-50"
        style={{ background: "var(--bg-card)", borderRight: "1px solid var(--border)" }}>

        {/* Wordmark */}
        <div className="px-4 py-5" style={{ borderBottom: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[var(--accent)] flex items-center justify-center">
              <span className="text-xs font-bold text-white font-[family-name:var(--font-display)]">F</span>
            </div>
            <div>
              <p className="text-sm font-semibold font-[family-name:var(--font-display)] tracking-tight leading-none">Frank</p>
              <p className="text-[10px] text-[var(--text-3)] mt-0.5 font-[family-name:var(--font-mono)]">AI Operator</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2 py-3 overflow-y-auto">
          <SectionLabel>Frank</SectionLabel>
          {frankNav.map((item) => <NavItem key={item.href} {...item} />)}
          <SectionLabel>FurnishedFinder Sentry</SectionLabel>
          {leasingNav.map((item) => <NavItem key={item.href} {...item} />)}
        </nav>

        {/* Status */}
        <div className="px-4 py-4" style={{ borderTop: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--green)] opacity-50" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--green)]" />
            </span>
            <span className="text-[11px] text-[var(--text-3)] font-[family-name:var(--font-mono)]">Watching 3 properties</span>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 py-3"
        style={{ background: "var(--bg-card)", borderBottom: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-[var(--accent)] flex items-center justify-center">
            <span className="text-[10px] font-bold text-white font-[family-name:var(--font-display)]">F</span>
          </div>
          <span className="text-sm font-semibold font-[family-name:var(--font-display)]">Frank</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="flex h-1.5 w-1.5 rounded-full bg-[var(--green)]" />
          <button onClick={() => setOpen(!open)}
            className="p-1.5 rounded-lg text-[var(--text-2)]"
            style={{ border: "1px solid var(--border)" }}>
            {open ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="md:hidden fixed top-12 left-0 right-0 z-40 px-3 py-3"
            style={{ background: "var(--bg-card)", borderBottom: "1px solid var(--border)" }}
          >
            {[...frankNav, ...leasingNav].map((item) => (
              <Link key={item.href} href={item.href} onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-[var(--text-2)]">
                <span className="font-mono text-xs opacity-60">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile bottom tabs — top 5 most used */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 grid grid-cols-5"
        style={{ background: "var(--bg-card)", borderTop: "1px solid var(--border)" }}>
        {[...frankNav.slice(0, 2), ...leasingNav.slice(0, 3)].map((item) => (
          <Link key={item.href} href={item.href}
            className="flex flex-col items-center py-2.5 gap-1 text-[var(--text-3)]">
            <span className="font-mono text-sm">{item.icon}</span>
            <span className="text-[9px] tracking-wide">{item.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
