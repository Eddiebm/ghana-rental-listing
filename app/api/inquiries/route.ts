// @ts-nocheck
import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import nodemailer from "nodemailer";
import Anthropic from "@anthropic-ai/sdk";
import { simpleParser } from "mailparser";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const ACCOUNTS = [
  {
    user: "aunticomfortoasis@gmail.com",
    password: process.env.GMAIL_AUNTIE || "",
    property: {
      name: "Florissant Comfort Home",
      id: "prop-1",
      beds: 3, baths: 2, rent: 2000,
      address: "Florissant, MO",
      utilities: "Utilities + internet included (cap $150)",
      link: "https://www.furnishedfinder.com/property/304446_1",
      occupiedUntil: process.env.PROP1_OCCUPIED_UNTIL || null,
    },
  },
  {
    user: "ayiteybm@gmail.com",
    password: process.env.GMAIL_AYITEY || "",
    property: {
      name: "Ohio Ave St. Louis",
      id: "prop-2",
      beds: 4, baths: 2, rent: 2895,
      address: "Ohio Ave, St. Louis, MO 63118",
      utilities: "Utilities + internet included (cap $150)",
      link: "https://www.furnishedfinder.com/property/401550_1",
      occupiedUntil: process.env.PROP2_OCCUPIED_UNTIL || null,
    },
  },
  {
    user: "sybildobbs@gmail.com",
    password: process.env.GMAIL_SYBIL || "",
    property: {
      name: "Tower Grove East",
      id: "prop-3",
      beds: 3, baths: 1, rent: 2300,
      address: "Tower Grove East, St. Louis, MO",
      utilities: "Utilities + internet included (cap $150)",
      link: "https://www.furnishedfinder.com/property/304446_1",
      occupiedUntil: process.env.PROP3_OCCUPIED_UNTIL || null,
    },
  },
];

const ALL_PROPERTIES = ACCOUNTS.map((a) => a.property);

function propertyStatus(p: typeof ALL_PROPERTIES[0]) {
  if (!p.occupiedUntil || new Date(p.occupiedUntil) <= new Date()) return "Available now";
  return `Next opening: ${new Date(p.occupiedUntil).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`;
}

async function generateReply(
  senderName: string,
  messageBody: string,
  subjectProp: typeof ALL_PROPERTIES[0],
  isReply: boolean,
): Promise<string> {
  const inquiredAvailable = !subjectProp.occupiedUntil || new Date(subjectProp.occupiedUntil) <= new Date();
  const otherProperties = ALL_PROPERTIES.filter((p) => p.id !== subjectProp.id);

  const prompt = `You are Frank, a professional AI leasing agent for Bannerman-Menson Properties in St. Louis, MO.

All properties include: fully furnished, all utilities + internet (cap $150), 30-day minimum stay.

PROPERTY INQUIRED ABOUT:
- Name: ${subjectProp.name}
- Size: ${subjectProp.beds}BR/${subjectProp.baths}BA
- Rent: $${subjectProp.rent.toLocaleString()}/month
- Address: ${subjectProp.address}
- Status: ${inquiredAvailable ? "Available now" : `Currently occupied — next opening ${new Date(subjectProp.occupiedUntil).toLocaleDateString("en-US", { month: "long", day: "numeric" })}`}
- Listing: ${subjectProp.link}

OUR OTHER PROPERTIES:
${otherProperties.map((p) => `- ${p.name} | ${p.beds}BR/${p.baths}BA | $${p.rent.toLocaleString()}/mo | ${p.address} | ${propertyStatus(p)}`).join("\n")}

PROSPECT'S MESSAGE:
${messageBody}

Write a warm, professional reply to ${senderName || "them"}.

Rules:
- Address them by first name if known
- ${inquiredAvailable ? "Confirm availability and give full details" : "Acknowledge the property is occupied, share the next opening date, encourage them to reserve it early OR consider one of our other properties"}
- Answer any specific questions they asked
- If they have not yet shared move-in date, duration, number of occupants, or purpose of stay — ask those questions naturally within the flow of the email
- Mention other properties only if relevant to their situation (budget, size, location) — keep it subtle, not salesy
- Keep it under 180 words
- Sign off as: Frank | Bannerman-Menson Properties
- Write in natural paragraphs, no bullet points or emojis
- ${isReply ? "This is a follow-up in an ongoing conversation — be warm and responsive, pick up where they left off" : "This is your first response to their inquiry"}

Write ONLY the email body, no subject line.`;

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 600,
    messages: [{ role: "user", content: prompt }],
  });

  return response.content[0].type === "text" ? response.content[0].text : "";
}

async function sendReply(
  account: typeof ACCOUNTS[0],
  to: string,
  toName: string,
  subject: string,
  body: string,
  inReplyTo?: string,
  references?: string,
) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: account.user, pass: account.password },
  });

  const replySubject = subject.startsWith("Re:") ? subject : `Re: ${subject}`;

  await transporter.sendMail({
    from: `"Bannerman-Menson Properties" <${account.user}>`,
    to: toName ? `"${toName}" <${to}>` : to,
    subject: replySubject,
    text: body,
    ...(inReplyTo && { inReplyTo }),
    ...(references && { references }),
  });
}

async function sendTelegramAlert(message: string) {
  const token = "8732845714:AAFHX9pi9TJfvkeA8_XIEC0rZRQOTChFgnY";
  const chatId = "6417265616";
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text: message, parse_mode: "HTML" }),
  }).catch(() => {/* non-critical */});
}

interface ProcessedInquiry {
  id: string;
  propertyId: string;
  property: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  body: string;
  date: string;
  status: "replied" | "new" | "error";
  frankReply?: string;
  error?: string;
}

async function processAccount(account: typeof ACCOUNTS[0]): Promise<ProcessedInquiry[]> {
  if (!account.password) return [];

  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user: account.user, pass: account.password },
    logger: false,
  });

  const results: ProcessedInquiry[] = [];

  try {
    await client.connect();
    await client.mailboxOpen("INBOX");

    // Only fetch UNSEEN emails from FurnishedFinder
    const searchResult = await client.search({
      seen: false,
      from: "furnishedfinder",
    });

    const uids = Array.isArray(searchResult) ? searchResult.slice(-10) : [];

    for (const uid of uids) {
      const msg = await client.fetchOne(String(uid), {
        envelope: true,
        bodyStructure: true,
        source: true,
      });

      if (!msg?.envelope) continue;

      const envelope = msg.envelope;
      const subject = envelope.subject || "(No subject)";
      const messageId = envelope.messageId || "";
      const rawReferences = (envelope as Record<string, unknown>).references as string | undefined;

      // Use mailparser for reliable body + sender extraction
      let body = "";
      let senderName = "";
      let senderEmail = "";
      if (msg.source) {
        try {
          const parsed = await simpleParser(msg.source);
          // Prefer HTML → stripped text; FF plain-text versions are image link dumps
          if (parsed.html) {
            const stripped = parsed.html
              .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
              .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
              .replace(/<\/?(tr|p|div|br|h[1-6])[^>]*>/gi, "\n")
              .replace(/<[^>]+>/g, "")
              .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
              .split("\n").map((l: string) => l.trim())
              .filter((l: string) => l.length >= 3 && !/^https?:\/\//.test(l) && !/^[-=*|>_\s]+$/.test(l) && (l.match(/[a-zA-Z]/g) || []).length >= 3)
              .join("\n").replace(/\n{3,}/g, "\n\n").trim();
            if (stripped.length > 80) { body = stripped.slice(0, 3000); }
          }
          if (!body) body = (parsed.text || "").replace(/https?:\/\/\S+/g, "").replace(/\[.*?\]/g, "").trim().slice(0, 3000);
          const fromAddr = parsed.from?.value?.[0];
          senderName = fromAddr?.name || fromAddr?.address?.split("@")[0] || "";
          senderEmail = fromAddr?.address || "";
        } catch {
          // fallback to envelope
          const from = envelope.from?.[0] as Record<string, string> | undefined;
          senderName = from?.name || from?.mailbox || "";
          senderEmail = from?.mailbox && from?.host ? `${from.mailbox}@${from.host}` : "";
        }
      }

      const isReply = subject.toLowerCase().startsWith("re:");

      const inquiry: ProcessedInquiry = {
        id: `${account.property.id}-${uid}`,
        propertyId: account.property.id,
        property: account.property.name,
        senderName,
        senderEmail,
        subject,
        body,
        date: envelope.date?.toISOString() || new Date().toISOString(),
        status: "new",
      };

      try {
        const reply = await generateReply(senderName, body, account.property, isReply);

        await sendReply(account, senderEmail, senderName, subject, reply, messageId, rawReferences || messageId);

        await client.messageFlagsAdd(String(uid), ["\\Seen"]);

        inquiry.status = "replied";
        inquiry.frankReply = reply;

        const firstName = senderName.split(" ")[0] || senderName;
        const alertMsg = isReply
          ? `📩 <b>${firstName}</b> replied re: <b>${account.property.name}</b>.\n\nFrank responded. Check your inbox.`
          : `🏠 New inquiry for <b>${account.property.name}</b> from <b>${firstName}</b>.\n\nFrank replied automatically.`;

        await sendTelegramAlert(alertMsg);
      } catch (err) {
        inquiry.status = "error";
        inquiry.error = String(err);
      }

      results.push(inquiry);
    }

    await client.logout();
  } catch (err) {
    console.error(`IMAP error for ${account.user}:`, err);
  }

  return results;
}

export async function GET() {
  try {
    const allResults = await Promise.all(ACCOUNTS.map(processAccount));
    const inquiries = allResults
      .flat()
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return NextResponse.json({ inquiries });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
