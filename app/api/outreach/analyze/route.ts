// @ts-nocheck
import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const ACCOUNTS = [
  {
    user: "aunticomfortoasis@gmail.com",
    password: process.env.GMAIL_AUNTIE || "",
    property: "Florissant Comfort Home",
  },
  {
    user: "ayiteybm@gmail.com",
    password: process.env.GMAIL_AYITEY || "",
    property: "Ohio Ave St. Louis",
  },
  {
    user: "sybildobbs@gmail.com",
    password: process.env.GMAIL_SYBIL || "",
    property: "Tower Grove East",
  },
];

interface RawEmail {
  property: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  body: string;
  date: string;
}

async function fetchLastMonthEmails(account: typeof ACCOUNTS[0]): Promise<RawEmail[]> {
  if (!account.password) return [];

  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user: account.user, pass: account.password },
    logger: false,
  });

  const results: RawEmail[] = [];

  try {
    await client.connect();
    await client.mailboxOpen("INBOX");

    const since = new Date();
    since.setDate(since.getDate() - 60); // last 60 days

    const searchResult = await client.search({
      since,
      or: [
        { from: "furnishedfinder.com" },
        { from: "leads.furnishedfinder.com" },
      ],
    });

    const uids = Array.isArray(searchResult) ? searchResult : [];

    for (const uid of uids) {
      const msg = await client.fetchOne(String(uid), {
        envelope: true,
        source: true,
      });

      if (!msg?.envelope) continue;

      const envelope = msg.envelope;
      const from = envelope.from?.[0] as Record<string, string> | undefined;
      const senderName = from?.name || from?.mailbox || "";
      const senderEmail = from?.mailbox && from?.host ? `${from.mailbox}@${from.host}` : "";

      const rawBody = msg.source?.toString() || "";
      const bodyStart = rawBody.indexOf("\r\n\r\n");
      const body = bodyStart > -1
        ? rawBody.slice(bodyStart + 4, bodyStart + 1500)
            .replace(/=\r\n/g, "")
            .replace(/=([A-F0-9]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
        : "";

      results.push({
        property: account.property,
        senderName,
        senderEmail,
        subject: envelope.subject || "",
        body,
        date: envelope.date?.toISOString() || new Date().toISOString(),
      });
    }

    await client.logout();
  } catch (err) {
    console.error(`IMAP error for ${account.user}:`, err);
  }

  return results;
}

async function analyzeWithClaude(emails: RawEmail[]) {
  if (emails.length === 0) {
    return {
      summary: "No FurnishedFinder emails found in the last 60 days.",
      totalInquiries: 0,
      byProperty: {},
      insights: [],
      commonQuestions: [],
      prospectTypes: [],
      recommendations: [],
    };
  }

  const emailDump = emails.map((e, i) =>
    `--- Email ${i + 1} ---\nProperty: ${e.property}\nFrom: ${e.senderName} <${e.senderEmail}>\nSubject: ${e.subject}\nDate: ${new Date(e.date).toLocaleDateString()}\nMessage:\n${e.body}\n`
  ).join("\n");

  const response = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2000,
    messages: [{
      role: "user",
      content: `You are analyzing FurnishedFinder inquiry emails for Bannerman-Menson Properties in St. Louis, MO. These are furnished rental properties:
- Florissant Comfort Home: 3BR/2BA, $2,000/mo
- Ohio Ave St. Louis: 4BR/2BA, $2,895/mo
- Tower Grove East: 3BR/1BA, $2,300/mo

Here are all the inquiry emails from the last 60 days:

${emailDump}

Analyze these emails and return a JSON object with this exact structure:
{
  "totalInquiries": number,
  "byProperty": {
    "Florissant Comfort Home": number,
    "Ohio Ave St. Louis": number,
    "Tower Grove East": number
  },
  "commonQuestions": ["question 1", "question 2", ...],
  "prospectTypes": [
    { "type": "Travel Nurses", "count": number, "notes": "..." },
    ...
  ],
  "patterns": [
    { "title": "Pattern title", "detail": "What you observed" },
    ...
  ],
  "objections": [
    { "objection": "What stopped them", "frequency": "high/medium/low", "suggestion": "How to handle it" },
    ...
  ],
  "recommendations": [
    { "title": "Action title", "detail": "What Frank should do differently" },
    ...
  ],
  "summary": "2-3 sentence plain English summary of what the data shows"
}

Be specific and actionable. If you notice certain inquiry types convert or disengage, call it out. Return ONLY valid JSON.`,
    }],
  });

  const text = response.content[0].type === "text" ? response.content[0].text : "{}";

  try {
    return JSON.parse(text);
  } catch {
    return { summary: "Could not parse analysis.", raw: text };
  }
}

export async function GET() {
  try {
    const allEmails = (await Promise.all(ACCOUNTS.map(fetchLastMonthEmails))).flat();
    const analysis = await analyzeWithClaude(allEmails);

    return NextResponse.json({
      emails: allEmails,
      analysis,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
