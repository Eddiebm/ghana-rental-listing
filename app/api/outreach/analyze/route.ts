export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import { chat } from "@/lib/openrouter";
import { simpleParser } from "mailparser";

const ACCOUNTS = [
  { user: "auntiecomfortoasis@gmail.com", password: process.env.GMAIL_AUNTIE || "", property: "Auntie Comfort's Oasis" },
  { user: "ayiteybm@gmail.com",           password: process.env.GMAIL_AYITEY || "", property: "Ohio Ave St. Louis" },
  { user: "sybildobbs@gmail.com",         password: process.env.GMAIL_SYBIL  || "", property: "Jessie and James Oasis" },
];

const FF_SYSTEM_SUBJECTS = ["magic link", "your next listing", "listing is $", "grow your portfolio", "ranked #1", "password reset", "verify your", "invoice", "receipt"];

function isInquiryEmail(subject: string): boolean {
  const s = subject.toLowerCase();
  if (FF_SYSTEM_SUBJECTS.some(x => s.includes(x))) return false;
  return s.includes("housing request") || s.includes("booking inquiry") || s.includes("id#") || s.includes("inquiry") || s.includes("new reply") || s.startsWith("re:");
}

const FF_SYSTEM_SENDERS = [
  "hello@communications.furnishedfinder.com",
  "noreply@furnishedfinder.com",
  "no-reply@furnishedfinder.com",
  "support@furnishedfinder.com",
  "notifications@furnishedfinder.com",
];

async function fetchEmails(account: typeof ACCOUNTS[0]) {
  if (!account.password) return { inquiries: [], ffIntel: [] as Array<{ subject: string; body: string; date: string }> };

  const client = new ImapFlow({
    host: "imap.gmail.com", port: 993, secure: true,
    auth: { user: account.user, pass: account.password },
    logger: false,
  });

  const inquiries: Array<{ property: string; senderName: string; subject: string; body: string; date: string }> = [];
  const ffIntel:   Array<{ subject: string; body: string; date: string }> = [];

  try {
    await client.connect();
    await client.mailboxOpen("INBOX");

    const since = new Date();
    since.setDate(since.getDate() - 60);

    const uids = await client.search({ since, from: "furnishedfinder" });

    for (const uid of (Array.isArray(uids) ? uids : [])) {
      const msg = await client.fetchOne(String(uid), { envelope: true, source: true });
      if (!msg?.envelope || !msg.source) continue;

      const subject = msg.envelope.subject || "";

      // Separate FF system emails — read for intel, never reply
      const fromAddr = (msg.envelope.from?.[0] as Record<string,string> | undefined);
      const fromEmail = (fromAddr?.address || "").toLowerCase();
      const isFFSystem = FF_SYSTEM_SENDERS.some(b => fromEmail === b || fromEmail.includes(b));

      let body = "";
      let senderName = "";
      try {
        const parsed = await simpleParser(msg.source);
        senderName = parsed.from?.value?.[0]?.name || parsed.from?.value?.[0]?.address?.split("@")[0] || "";
        if (parsed.html) {
          body = parsed.html
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
            .replace(/<\/?(tr|p|div|br|h[1-6])[^>]*>/gi, "\n")
            .replace(/<[^>]+>/g, "")
            .replace(/&nbsp;/g, " ")
            .split("\n").map(l => l.trim())
            .filter(l => l.length >= 3 && !/^https?:\/\//.test(l) && (l.match(/[a-zA-Z]/g) || []).length >= 3)
            .join("\n").slice(0, 2000);
        } else {
          body = (parsed.text || "").slice(0, 2000);
        }
      } catch { /* skip */ }

      if (isFFSystem) {
        ffIntel.push({ subject, body: body.slice(0, 500), date: msg.envelope.date?.toISOString() || new Date().toISOString() });
        continue;
      }

      if (!isInquiryEmail(subject)) continue;

      inquiries.push({
        property: account.property,
        senderName,
        subject,
        body,
        date: msg.envelope.date?.toISOString() || new Date().toISOString(),
      });
    }

    await client.logout();
  } catch (err) {
    console.error(`IMAP error for ${account.user}:`, err);
  }

  return { inquiries, ffIntel };
}

export async function GET() {
  try {
    const results = await Promise.all(ACCOUNTS.map(fetchEmails));
    const allEmails = results.flatMap(r => r.inquiries);
    const allFFIntel = results.flatMap(r => r.ffIntel);

    if (allEmails.length === 0 && allFFIntel.length === 0) {
      return NextResponse.json({
        analysis: { summary: "No FurnishedFinder emails found in the last 60 days.", totalInquiries: 0, byProperty: {}, insights: [], commonQuestions: [], prospectTypes: [], recommendations: [] },
        emailCount: 0,
        fetchedAt: new Date().toISOString(),
      });
    }

    const emailDump = allEmails.slice(0, 60).map((e, i) =>
      `${i + 1}. [${e.property}] ${new Date(e.date).toLocaleDateString()} | From: ${e.senderName.replace(/["\n]/g, " ")} | Subject: ${e.subject.replace(/["\n]/g, " ")}`
    ).join("\n");

    const intelDump = allFFIntel.length > 0
      ? `\n\nFURNISHEDFINDER PLATFORM COMMUNICATIONS (last 60 days — use for additional context, do not count as inquiries):\n` +
        allFFIntel.map(e => `- ${e.subject.replace(/["\n]/g, " ")}: ${e.body.replace(/["\n]/g, " ").slice(0, 200)}`).join("\n")
      : "";

    const text = await chat(`You are analyzing FurnishedFinder emails for Bannerman-Menson Properties in St. Louis, MO.

Properties:
- Auntie Comfort's Oasis: 3BR/2BA, $2,000/mo, Florissant, MO
- Ohio Ave St. Louis: 4BR/2BA, $2,895/mo, Dutchtown / Gravois Park, St. Louis
- Jessie and James Oasis: 3BR/1BA, $2,300/mo, Tower Grove East, St. Louis

Inquiry emails from the last 60 days:
${emailDump || "None"}
${intelDump}

Analyze and return ONLY valid JSON:
{
  "totalInquiries": number,
  "byProperty": { "Auntie Comfort's Oasis": number, "Ohio Ave St. Louis": number, "Jessie and James Oasis": number },
  "commonQuestions": ["string", ...],
  "prospectTypes": [{ "type": "string", "count": number, "notes": "string" }, ...],
  "patterns": [{ "title": "string", "detail": "string" }, ...],
  "objections": [{ "objection": "string", "frequency": "high|medium|low", "suggestion": "string" }, ...],
  "recommendations": [{ "title": "string", "detail": "string" }, ...],
  "summary": "2-3 sentence plain English summary"
}`, 2000, "heavy");
    // Strip markdown code fences if model wraps response
    // Extract JSON object regardless of markdown fences
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    const clean = start !== -1 && end !== -1 ? text.slice(start, end + 1) : text;
    let analysis;
    try { analysis = JSON.parse(clean); }
    catch (parseErr: unknown) {
      const errMsg = parseErr instanceof Error ? parseErr.message : String(parseErr);
      console.error("JSON parse error:", errMsg);
      console.error("clean[0..50]:", JSON.stringify(clean.slice(0, 50)));
      analysis = { summary: "Analysis complete but could not parse response.", raw: text.slice(0, 500), parseError: String(parseErr), cleanStart: clean.slice(0, 100) };
    }

    return NextResponse.json({ analysis, emailCount: allEmails.length, fetchedAt: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
