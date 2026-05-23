export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import nodemailer from "nodemailer";
import { simpleParser } from "mailparser";
import { chat } from "@/lib/openrouter";
import { rateLimit } from "@/lib/rate-limit";

const ACCOUNTS = [
  {
    user: "auntiecomfortoasis@gmail.com",
    password: process.env.GMAIL_AUNTIE || "",
    property: { name: "Auntie Comfort's Oasis", beds: 3, baths: 2, rent: 2000, address: "Florissant, MO", link: "https://www.furnishedfinder.com/property/467891_1" },
  },
  {
    user: "ayiteybm@gmail.com",
    password: process.env.GMAIL_AYITEY || "",
    property: { name: "Ohio Ave St. Louis", beds: 4, baths: 2, rent: 2895, address: "3831 Ohio Ave, St. Louis, MO 63118", link: "https://www.furnishedfinder.com/property/401550_1" },
  },
  {
    user: "sybildobbs@gmail.com",
    password: process.env.GMAIL_SYBIL || "",
    property: { name: "Jessie and James Oasis", beds: 3, baths: 1, rent: 2300, address: "3436 Humphrey St, St. Louis, MO 63116", link: "https://www.furnishedfinder.com/property/304446_1" },
  },
];

const FF_SYSTEM_SUBJECTS = ["magic link", "your next listing", "listing is $", "grow your portfolio", "ranked #1", "password reset", "verify your", "invoice", "receipt"];

function isInquiryEmail(subject: string): boolean {
  const s = subject.toLowerCase();
  if (FF_SYSTEM_SUBJECTS.some(x => s.includes(x))) return false;
  return s.includes("housing request") || s.includes("booking inquiry") || s.includes("id#") || s.includes("inquiry") || s.includes("new reply") || s.startsWith("re:");
}

function threadKey(subject: string): string {
  return subject.toLowerCase().replace(/^(re:|fwd?:)\s*/gi, "").trim();
}

function daysSince(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86400000);
}

async function getWarmThreads(account: typeof ACCOUNTS[0]) {
  if (!account.password) return [];

  const client = new ImapFlow({
    host: "imap.gmail.com", port: 993, secure: true,
    auth: { user: account.user, pass: account.password },
    logger: false,
  });

  const threads: Record<string, { subject: string; messages: Array<{ from: string; fromEmail: string; body: string; date: string; direction: "in" | "out" }> }> = {};

  try {
    await client.connect();

    // Fetch inbox (inbound)
    await client.mailboxOpen("INBOX");
    const since = new Date(); since.setDate(since.getDate() - 30);
    const inboxUids = await client.search({ since, from: "furnishedfinder" });

    for (const uid of (Array.isArray(inboxUids) ? inboxUids : [])) {
      const msg = await client.fetchOne(String(uid), { envelope: true, source: true });
      if (!msg?.envelope || !msg.source) continue;
      const subject = msg.envelope.subject || "";
      if (!isInquiryEmail(subject)) continue;

      const parsed = await simpleParser(msg.source).catch(() => null);
      if (!parsed) continue;

      const fromAddr = parsed.from?.value?.[0];
      const fromName = fromAddr?.name || fromAddr?.address?.split("@")[0] || "Unknown";
      const fromEmail = fromAddr?.address || "";
      const body = (parsed.text || "").slice(0, 800);
      const key = threadKey(subject);

      if (!threads[key]) threads[key] = { subject: subject.replace(/^(re:|fwd?:)\s*/gi, "").trim(), messages: [] };
      threads[key].messages.push({ from: fromName, fromEmail, body, date: msg.envelope.date?.toISOString() || "", direction: "in" });
    }

    // Fetch sent (outbound)
    const sentFolders = ["[Gmail]/Sent Mail", "Sent", "SENT"];
    for (const folder of sentFolders) {
      try { await client.mailboxOpen(folder); break; } catch { continue; }
    }
    const sentUids = await client.search({ since });
    for (const uid of (Array.isArray(sentUids) ? sentUids : [])) {
      const msg = await client.fetchOne(String(uid), { envelope: true, source: true });
      if (!msg?.envelope || !msg.source) continue;
      const subject = msg.envelope.subject || "";
      if (!subject.toLowerCase().startsWith("re:")) continue;

      const key = threadKey(subject);
      if (!threads[key]) continue; // only attach to known inquiry threads

      const parsed = await simpleParser(msg.source).catch(() => null);
      const body = parsed ? (parsed.text || "").slice(0, 400) : "";
      threads[key].messages.push({ from: "Frank", fromEmail: account.user, body, date: msg.envelope.date?.toISOString() || "", direction: "out" });
    }

    await client.logout();
  } catch (err) {
    console.error(`Error for ${account.user}:`, err);
  }

  // Identify warm threads: had inbound contact, last message was inbound, 3-14 days ago
  const warm: Array<{ account: typeof ACCOUNTS[0]; subject: string; prospectName: string; prospectEmail: string; lastInbound: string; daysSilent: number; threadSummary: string }> = [];

  for (const [, thread] of Object.entries(threads)) {
    const sorted = thread.messages.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const lastMsg = sorted[sorted.length - 1];
    const inbound = sorted.filter(m => m.direction === "in");
    if (!inbound.length) continue;

    const days = daysSince(lastMsg.date);
    // Warm = last message was from them (inbound), 3-21 days ago, no recent reply from us
    if (lastMsg.direction === "in" && days >= 3 && days <= 21) {
      const prospect = inbound[0];
      const summary = sorted.map(m => `${m.direction === "in" ? prospect.from : "Frank"}: ${m.body.slice(0, 120)}`).join("\n");
      warm.push({
        account,
        subject: thread.subject,
        prospectName: prospect.from,
        prospectEmail: prospect.fromEmail,
        lastInbound: lastMsg.date,
        daysSilent: days,
        threadSummary: summary,
      });
    }
  }

  return warm;
}

async function sendTelegramAlert(message: string) {
  await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: "6417265616", text: message, parse_mode: "HTML" }),
  }).catch(() => {});
}

export async function POST(req: NextRequest) {
  const secret = process.env.ADMIN_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = req.headers.get("x-forwarded-for") ?? "unknown";
  if (!rateLimit(ip, 10, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const allWarm = (await Promise.all(ACCOUNTS.map(getWarmThreads))).flat();

    if (allWarm.length === 0) {
      return NextResponse.json({ message: "No warm leads to follow up on right now.", followedUp: [] });
    }

    const results: Array<{ prospect: string; property: string; decision: string; email?: string; sent: boolean; error?: string }> = [];

    for (const lead of allWarm) {
      // Ask Frank to decide AND draft in one call
      const frankDecision = await chat(`You are Frank, AI leasing agent for Bannerman-Menson Properties in St. Louis, MO.

PROPERTY: ${lead.account.property.name} | ${lead.account.property.beds}BR/${lead.account.property.baths}BA | $${lead.account.property.rent.toLocaleString()}/mo | ${lead.account.property.address}
All properties: fully furnished, utilities + internet included (cap $150), 30-day minimum.

CONVERSATION THREAD (${lead.daysSilent} days since last message from them):
${lead.threadSummary}

PROSPECT: ${lead.prospectName} | Last contact: ${new Date(lead.lastInbound).toLocaleDateString()}

Based on this thread, decide:
1. Should Frank follow up? (yes/no) — follow up if they seemed genuinely interested but went quiet. Skip if they clearly said no, asked to be removed, or the thread shows no real intent.
2. If yes, write a short follow-up email (under 120 words). Be warm and personal. If they seemed price-sensitive or hesitant, offer a small deal: first week free, or $100 off first month. Don't be pushy. Sign off as: Frank | Bannerman-Menson Properties

Return JSON only:
{
  "shouldFollowUp": true/false,
  "reason": "one sentence why",
  "emailBody": "full email text, or null if not following up"
}`, 800, "mid");

      // Extract JSON
      const start = frankDecision.indexOf("{");
      const end = frankDecision.lastIndexOf("}");
      let decision: { shouldFollowUp: boolean; reason: string; emailBody: string | null } = { shouldFollowUp: false, reason: "parse error", emailBody: null };

      try { decision = JSON.parse(frankDecision.slice(start, end + 1)); } catch { /* skip */ }

      const result: { prospect: string; property: string; decision: string; sent: boolean; email?: string } = { prospect: lead.prospectName, property: lead.account.property.name, decision: decision.reason, sent: false };

      if (decision.shouldFollowUp && decision.emailBody && lead.prospectEmail) {
        // Do NOT auto-send — alert Eddie with the draft for approval
        result.email = decision.emailBody;
        await sendTelegramAlert(
          `🤝 <b>Frank wants to follow up</b> with ${lead.prospectName} re: <b>${lead.account.property.name}</b>.\n\n${lead.daysSilent} days since last contact.\n\n<b>Draft:</b>\n${decision.emailBody.slice(0, 500)}\n\n→ Go to frank-teal.vercel.app/conversations to send.`
        );
      }

      results.push(result);
    }

    const sent = results.filter(r => r.sent).length;
    return NextResponse.json({ message: `Frank reviewed ${allWarm.length} warm leads, followed up with ${sent}.`, followedUp: results });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
