// @ts-nocheck
export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { chat } from "@/lib/openrouter";

const BOT_TOKEN = "8732845714:AAFHX9pi9TJfvkeA8_XIEC0rZRQOTChFgnY";
const ALLOWED_CHAT_ID = 6417265616;

const ACCOUNTS = [
  { user: "auntiecomfortoasis@gmail.com", password: process.env.GMAIL_AUNTIE || "", property: "Auntie Comfort's Oasis — Florissant", rent: 2000 },
  { user: "ayiteybm@gmail.com",           password: process.env.GMAIL_AYITEY || "", property: "Ohio Ave St. Louis — Dutchtown",      rent: 2895 },
  { user: "sybildobbs@gmail.com",         password: process.env.GMAIL_SYBIL  || "", property: "Jessie and James Oasis — Tower Grove East", rent: 2300 },
];

// Keywords that mean: go check Gmail
const INBOX_KEYWORDS = [
  "inbox", "inquiry", "inquir", "email", "message", "contact",
  "who", "check", "lead", "prospect", "applied", "application",
  "remember", "keziah", "breanna", "amanda", "gary", "keisha",
  "replied", "respond", "heard", "sent", "new", "recent",
];

function needsGmail(text: string): boolean {
  const t = text.toLowerCase();
  return INBOX_KEYWORDS.some(k => t.includes(k));
}

async function fetchRecentInquiries(): Promise<string> {
  const lines: string[] = [];

  for (const acct of ACCOUNTS) {
    if (!acct.password) continue;
    const client = new ImapFlow({
      host: "imap.gmail.com", port: 993, secure: true,
      auth: { user: acct.user, pass: acct.password },
      logger: false,
    });
    try {
      await client.connect();
      await client.mailboxOpen("INBOX");
      const since = new Date(); since.setDate(since.getDate() - 21);
      const uids = await client.search({ since, from: "furnishedfinder" });

      for (const uid of (Array.isArray(uids) ? uids.slice(-10) : [])) {
        const msg = await client.fetchOne(String(uid), { envelope: true, source: true });
        if (!msg?.envelope || !msg.source) continue;
        const subject = msg.envelope.subject || "";
        if (!subject.toLowerCase().includes("inquiry") && !subject.toLowerCase().includes("housing request") && !subject.toLowerCase().includes("new reply") && !subject.toLowerCase().startsWith("re:")) continue;

        const parsed = await simpleParser(msg.source).catch(() => null);
        if (!parsed) continue;

        const fromAddr = parsed.from?.value?.[0];
        const name = fromAddr?.name || fromAddr?.address?.split("@")[0] || "Unknown";
        const email = fromAddr?.address || "";
        const body = (parsed.text || "").slice(0, 300);
        const date = msg.envelope.date ? new Date(msg.envelope.date).toLocaleDateString() : "unknown date";

        lines.push(`[${acct.property}] ${date} | ${name} <${email}>\nSubject: ${subject}\n${body}\n`);
      }
      await client.logout();
    } catch { /* skip */ }
  }

  return lines.length > 0 ? lines.join("\n---\n") : "No recent inquiries found.";
}

async function sendTelegram(chatId: number, text: string) {
  await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = body?.message;
    if (!message) return NextResponse.json({ ok: true });

    const chatId = message.chat?.id;
    const text = message.text || "";

    // Only respond to Eddie
    if (chatId !== ALLOWED_CHAT_ID) return NextResponse.json({ ok: true });

    // Pull Gmail context if needed
    let inboxContext = "";
    if (needsGmail(text)) {
      inboxContext = await fetchRecentInquiries();
    }

    const prompt = `You are Frank, AI leasing agent for Bannerman-Menson Properties in St. Louis, MO.
You are responding to Eddie (the owner) via Telegram.

PROPERTIES:
- Auntie Comfort's Oasis: 3BR/2BA, $2,000/mo, Florissant, MO — auntiecomfortoasis@gmail.com
- Ohio Ave St. Louis: 4BR/2BA, $2,895/mo, Dutchtown / Gravois Park — ayiteybm@gmail.com
- Jessie and James Oasis: 3BR/1BA, $2,300/mo, Tower Grove East — sybildobbs@gmail.com
All properties: fully furnished, utilities + internet included, 30-day minimum stay.

${inboxContext ? `RECENT INBOX (last 21 days):\n${inboxContext}` : ""}

Eddie's message: "${text}"

Reply conversationally. Be direct and brief — this is Telegram, not email. If Eddie asks about a specific person, find them in the inbox data above and summarize what you know. If you don't have enough context, say so honestly. Never make up inquiry details.`;

    const reply = await chat(prompt, 500, "mid");

    await sendTelegram(chatId, reply);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Telegram webhook error:", err);
    return NextResponse.json({ ok: true }); // always 200 to Telegram
  }
}
