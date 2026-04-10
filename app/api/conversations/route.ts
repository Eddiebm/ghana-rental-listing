// @ts-nocheck
import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";

const ACCOUNTS = [
  { user: "auntiecomfortoasis@gmail.com", password: process.env.GMAIL_AUNTIE || "", property: "Florissant Comfort Home", propertyId: "prop-1" },
  { user: "ayiteybm@gmail.com",          password: process.env.GMAIL_AYITEY || "", property: "Ohio Ave St. Louis",      propertyId: "prop-2" },
  { user: "sybildobbs@gmail.com",        password: process.env.GMAIL_SYBIL  || "", property: "Jessie and James Oasis",        propertyId: "prop-3" },
];

export interface Message {
  id: string;
  from: string;
  fromEmail: string;
  to: string;
  subject: string;
  body: string;
  date: string;
  direction: "inbound" | "outbound";
  messageId: string;
}

export interface Thread {
  id: string;
  propertyId: string;
  property: string;
  account: string;
  prospectName: string;
  prospectEmail: string;
  subject: string;
  messages: Message[];
  lastDate: string;
  messageCount: number;
}

// Only show actual tenant inquiry emails, not FF system/marketing emails
const FF_SYSTEM_SUBJECTS = [
  "magic link",
  "your next listing",
  "listing is $",
  "grow your portfolio",
  "ranked #1",
  "password reset",
  "verify your",
  "welcome to furnished",
  "invoice",
  "receipt",
  "spring black friday",
  "most viewed listings of the day",
];

function isInquiryEmail(subject: string, fromName: string): boolean {
  const subjectLow = subject.toLowerCase();
  const fromLow = fromName.toLowerCase();

  // Exclude known system/marketing subjects
  if (FF_SYSTEM_SUBJECTS.some((s) => subjectLow.includes(s))) return false;

  // Include known inquiry patterns
  if (subjectLow.includes("housing request")) return true;
  if (subjectLow.includes("booking inquiry")) return true;
  if (subjectLow.includes("id#")) return true;
  if (subjectLow.includes("inquiry")) return true;
  if (subjectLow.includes("rental inquiry")) return true;
  if (fromLow.includes("tenant")) return true;

  // Include reply threads (Re:)
  if (subjectLow.startsWith("re:")) return true;

  return false;
}

function threadKey(subject: string): string {
  return subject.toLowerCase().replace(/^(re:|fwd?:)\s*/gi, "").trim();
}

function htmlToReadableText(html: string): string {
  return html
    // Remove style/script blocks
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    // Block-level elements → newlines
    .replace(/<\/?(tr|p|div|br|h[1-6])[^>]*>/gi, "\n")
    // Strip all remaining tags
    .replace(/<[^>]+>/g, "")
    // Decode entities
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    // Collapse horizontal whitespace
    .replace(/[ \t]+/g, " ")
    // Split to lines, keep only lines with real words (≥2 letters, not just URLs/symbols)
    .split("\n")
    .map(l => l.trim())
    .filter(l => {
      if (!l || l.length < 3) return false;
      if (/^https?:\/\//i.test(l)) return false;          // pure URL lines
      if (/^[-=*|>_\s]+$/.test(l)) return false;          // separator lines
      if ((l.match(/[a-zA-Z]/g) || []).length < 3) return false; // fewer than 3 letters
      return true;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function cleanBody(parsed: { text?: string | null; html?: string | null }): string {
  if (parsed.html) {
    const fromHtml = htmlToReadableText(parsed.html).slice(0, 3000);
    if (fromHtml.length > 80) return fromHtml;
  }
  // Fallback: strip URLs and image markers from plain text
  const text = (parsed.text || "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\[.*?\]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text.slice(0, 3000);
}

async function parseEmail(source: Buffer | string): Promise<{ text: string; fromName: string; fromEmail: string }> {
  try {
    const parsed = await simpleParser(source);
    const text = cleanBody(parsed);
    const fromAddr = parsed.from?.value?.[0];
    return {
      text,
      fromName: fromAddr?.name || fromAddr?.address?.split("@")[0] || "Unknown",
      fromEmail: fromAddr?.address || "",
    };
  } catch {
    return { text: "", fromName: "Unknown", fromEmail: "" };
  }
}

async function fetchThreads(account: typeof ACCOUNTS[0]): Promise<Thread[]> {
  if (!account.password) return [];

  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user: account.user, pass: account.password },
    logger: false,
  });

  const allMessages: Message[] = [];

  try {
    await client.connect();

    // --- INBOX: inbound from FurnishedFinder ---
    await client.mailboxOpen("INBOX");
    const since = new Date();
    since.setDate(since.getDate() - 90);

    const inboxUids = await client.search({ since, from: "furnishedfinder" });

    for (const uid of (Array.isArray(inboxUids) ? inboxUids : []).slice(-100)) {
      const msg = await client.fetchOne(String(uid), { envelope: true, source: true });
      if (!msg?.envelope || !msg.source) continue;

      const envelope = msg.envelope;
      const subject = envelope.subject || "";
      const { text, fromName, fromEmail } = await parseEmail(msg.source);

      if (fromEmail === account.user) continue;
      if (!isInquiryEmail(subject, fromName)) continue;

      allMessages.push({
        id: `inbox-${uid}`,
        from: fromName,
        fromEmail,
        to: account.user,
        subject,
        body: text,
        date: envelope.date?.toISOString() || new Date().toISOString(),
        direction: "inbound",
        messageId: envelope.messageId || "",
      });
    }

    // --- SENT: Frank's outbound replies ---
    const sentFolders = ["[Gmail]/Sent Mail", "Sent", "SENT", "Sent Items"];
    let sentOpened = false;
    for (const folder of sentFolders) {
      try { await client.mailboxOpen(folder); sentOpened = true; break; }
      catch { continue; }
    }

    if (sentOpened) {
      const sentUids = await client.search({ since });
      for (const uid of (Array.isArray(sentUids) ? sentUids : []).slice(-100)) {
        const msg = await client.fetchOne(String(uid), { envelope: true, source: true });
        if (!msg?.envelope || !msg.source) continue;

        const envelope = msg.envelope;
        const subject = envelope.subject || "";
        const inReplyTo = (envelope as Record<string, unknown>).inReplyTo as string | undefined;

        // Only sent messages that are replies
        if (!inReplyTo && !subject.toLowerCase().startsWith("re:")) continue;

        const { text } = await parseEmail(msg.source);
        const to = envelope.to?.[0] as Record<string, string> | undefined;
        const toEmail = to?.mailbox && to?.host ? `${to.mailbox}@${to.host}` : "";
        const toName = to?.name || toEmail;

        allMessages.push({
          id: `sent-${uid}`,
          from: "Frank | Bannerman-Menson Properties",
          fromEmail: account.user,
          to: toEmail,
          subject,
          body: text,
          date: envelope.date?.toISOString() || new Date().toISOString(),
          direction: "outbound",
          messageId: envelope.messageId || "",
        });
      }
    }

    await client.logout();
  } catch (err) {
    console.error(`Error for ${account.user}:`, err);
  }

  // Group into threads by subject
  const threadMap = new Map<string, Thread>();

  for (const msg of allMessages.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())) {
    const key = threadKey(msg.subject);
    if (!key) continue;

    if (!threadMap.has(key)) {
      const isInbound = msg.direction === "inbound";
      threadMap.set(key, {
        id: `${account.propertyId}-${key.slice(0, 20).replace(/\s+/g, "-")}`,
        propertyId: account.propertyId,
        property: account.property,
        account: account.user,
        prospectName: isInbound ? msg.from : "Unknown",
        prospectEmail: isInbound ? msg.fromEmail : msg.to,
        subject: msg.subject.replace(/^(re:|fwd?:)\s*/gi, "").trim(),
        messages: [],
        lastDate: msg.date,
        messageCount: 0,
      });
    }

    const thread = threadMap.get(key)!;
    thread.messages.push(msg);
    thread.messageCount = thread.messages.length;
    if (new Date(msg.date) > new Date(thread.lastDate)) thread.lastDate = msg.date;

    if (msg.direction === "inbound" && msg.fromEmail && msg.fromEmail !== account.user) {
      thread.prospectName = msg.from;
      thread.prospectEmail = msg.fromEmail;
    }
  }

  return Array.from(threadMap.values()).filter((t) => t.messages.length > 0);
}

export async function GET() {
  try {
    const allThreads = (await Promise.all(ACCOUNTS.map(fetchThreads)))
      .flat()
      .sort((a, b) => new Date(b.lastDate).getTime() - new Date(a.lastDate).getTime());

    return NextResponse.json({ threads: allThreads });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
