// @ts-nocheck
import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import nodemailer from "nodemailer";
import { simpleParser } from "mailparser";
import { chat } from "@/lib/openrouter";

const ACCOUNTS = [
  {
    user: "auntiecomfortoasis@gmail.com",
    password: process.env.GMAIL_AUNTIE || "",
    property: {
      name: "Auntie Comfort's Oasis",
      id: "prop-1",
      beds: 3, baths: 2, rent: 2000,
      address: "Florissant, MO",
      utilities: "Utilities + internet included (cap $150)",
      link: "https://www.furnishedfinder.com/property/467891_1",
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
      address: "3831 Ohio Ave, St. Louis, MO 63118",
      utilities: "Utilities + internet included (cap $150)",
      link: "https://www.furnishedfinder.com/property/401550_1",
      occupiedUntil: process.env.PROP2_OCCUPIED_UNTIL || null,
    },
  },
  {
    user: "sybildobbs@gmail.com",
    password: process.env.GMAIL_SYBIL || "",
    property: {
      name: "Jessie and James Oasis",
      id: "prop-3",
      beds: 3, baths: 1, rent: 2300,
      address: "3436 Humphrey St, St. Louis, MO 63116",
      utilities: "Utilities + internet included (cap $200)",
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

  return await chat(prompt, 600, "light");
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

// ─── Risk Detection ────────────────────────────────────────────────────────

// Missouri area codes — local numbers can indicate eviction-fleeing tenants
const MO_AREA_CODES = new Set(["314", "417", "573", "636", "660", "816", "975"]);

// Urgency phrases — prospect trying to move in immediately
const URGENCY_PHRASES = [
  "starting monday", "move in this week", "move in immediately", "asap", "as soon as possible",
  "right away", "available immediately", "need it now", "need housing now", "this weekend",
  "by friday", "by monday", "can i move in", "need a place now", "need somewhere now",
  "move in today", "move in tomorrow", "urgent", "emergency", "displaced", "just need a place",
  "immediately available", "looking for something now", "need it asap",
];

// Personal-story markers — overly elaborate explanations common with risky applicants
const STORY_MARKERS = [
  "i promise", "i swear", "i guarantee", "trust me", "i will treat", "like my own",
  "utmost respect", "i am a good", "i am very responsible", "very clean", "very quiet",
  "no trouble", "won't cause", "will not cause", "evicted", "fell through", "place fell through",
  "transitional", "in transition", "between places", "staying at a hotel", "staying at airbnb",
  "staying in airbnb", "couch surfing", "living with", "currently homeless", "lost my apartment",
  "lost my home", "had to leave", "had to move", "family emergency", "going through a lot",
  "long story", "it's complicated",
];

// Airbnb displacement pattern — local person currently at an Airbnb = almost always eviction flight
// Legitimate out-of-state travelers don't mention paying Airbnb rates locally
const AIRBNB_DISPLACEMENT_PHRASES = [
  "staying at an airbnb", "staying in an airbnb", "staying at airbnb", "staying in airbnb",
  "paying for airbnb", "been at an airbnb", "in an airbnb", "at an airbnb right now",
  "airbnb is too expensive", "airbnb is not worth it", "airbnb for too long",
  "hotel is too expensive", "been at a hotel", "staying in a hotel", "hotel room",
];

// Non-professional occupations — preferred tenants are healthcare workers, corporate, government
// These occupations correlate with instability, irregular income, or local housing issues
const NON_PROFESSIONAL_OCCUPATIONS = [
  "relocation/transition", "transitional", "in transition", "between jobs", "looking for work",
  "unemployed", "self-employed", "freelance", "gig", "doordash", "uber", "lyft", "delivery",
  "cleaning service", "cleaning business", "daycare", "babysitter", "caregiver at home",
  "personal assistant", "student", "hair stylist", "nail tech", "cosmetologist", "barber",
  "server", "waitress", "bartender", "retail", "warehouse", "cashier",
];

// Strong professional anchors — these occupations lower risk significantly
const PROFESSIONAL_ANCHORS = [
  "travel nurse", "registered nurse", "rn ", " rn,", "nurse practitioner", "np ", "crna",
  "physician", "doctor", "md ", " md,", "surgeon", "pharmacist", "physical therapist",
  "occupational therapist", "respiratory therapist", "radiology", "sonographer", "ultrasound",
  "engineer", "software", "attorney", "lawyer", "consultant", "corporate", "finance",
  "insurance adjuster", "claims adjuster", "federal", "government", "military", "contractor",
  "professor", "researcher", "clinical",
];

// Strip FF email thread history — keep only the newest message
function extractLatestMessage(body: string): string {
  const CUTOFFS = [
    "please reply above this line",
    "--- end ---",
    "reply directly to this email",
    "furnished finder\nwww.furnishedfinder.com",
    "stay safe & learn how to avoid scams",
    "you have a new reply on furnished finder",
    "can't view this email properly",
  ];
  let cut = body.length;
  const lower = body.toLowerCase();
  for (const marker of CUTOFFS) {
    const idx = lower.indexOf(marker);
    if (idx !== -1 && idx < cut) cut = idx;
  }
  // Also cut at the thread divider pattern: "Name - Date\nName - Date"
  // FF threads show prior messages as "Sender - MM/DD/YYYY..."
  const threadPattern = /\n[A-Za-z][\w. ]+ - \d{2}\/\d{2}\/\d{4}/;
  const threadMatch = threadPattern.exec(body.slice(0, cut));
  if (threadMatch && threadMatch.index < cut) cut = threadMatch.index;

  return body.slice(0, cut).trim();
}

function extractPhone(text: string): string | null {
  const match = text.match(/(?:\+?1[-.\s]?)?(\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})/);
  if (!match) return null;
  return match[0].trim();
}

function getAreaCode(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const local = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  return local.slice(0, 3);
}

function isMissouriNumber(phone: string): boolean {
  return MO_AREA_CODES.has(getAreaCode(phone));
}

function getAreaCodeLabel(phone: string): string {
  const MO_LABELS: Record<string, string> = {
    "314": "314 — St. Louis, MO",
    "417": "417 — Springfield, MO",
    "573": "573 — Central/SE Missouri",
    "636": "636 — St. Louis suburbs (MO)",
    "660": "660 — NW Missouri",
    "816": "816 — Kansas City, MO",
    "975": "975 — Kansas City, MO",
  };
  const ac = getAreaCode(phone);
  return MO_LABELS[ac] || `Area code ${ac}`;
}

interface RiskFlags {
  missouriNumber: boolean;
  urgentMoveIn: boolean;
  longStory: boolean;
  airbnbDisplacement: boolean;
  nonProfessional: boolean;
  triggers: string[];
  level: "none" | "watch" | "flag" | "critical";
}

function assessRisk(body: string, phone: string | null): RiskFlags {
  const lower = body.toLowerCase();
  const triggers: string[] = [];

  // 1. Missouri/local number
  const isMO = !!(phone && isMissouriNumber(phone));
  if (isMO) {
    triggers.push(`Local Missouri number (${getAreaCodeLabel(phone!)})`);
  }

  // 2. Urgency language
  const urgencyHit = URGENCY_PHRASES.find(p => lower.includes(p));
  if (urgencyHit) {
    triggers.push(`Urgent move-in ("${urgencyHit}")`);
  }

  // 3. Long personal story
  const storyHits = STORY_MARKERS.filter(m => lower.includes(m));
  const isLong = body.length > 500;
  const hasLongStory = storyHits.length >= 2 || (storyHits.length >= 1 && isLong);
  if (hasLongStory) {
    triggers.push(`Elaborate personal story (${storyHits.slice(0, 2).map(s => `"${s}"`).join(", ")})`);
  }

  // 4. Airbnb/hotel displacement — strong single signal
  // Legitimate relocating professionals have corporate housing arranged. A local person at an Airbnb
  // is almost always there because they were evicted — Airbnb requires no rental history check.
  const airbnbHit = AIRBNB_DISPLACEMENT_PHRASES.find(p => lower.includes(p));
  const hasAirbnbDisplacement = !!airbnbHit;
  if (hasAirbnbDisplacement) {
    triggers.push(`Currently at Airbnb/hotel ("${airbnbHit}") — eviction-flight pattern`);
  }

  // 5. Non-professional occupation — preferred tenants are healthcare, corporate, government.
  // Skip this check if they clearly identify as a professional (nurse, engineer, etc.)
  const isProfessional = PROFESSIONAL_ANCHORS.some(a => lower.includes(a));
  const nonProfHit = !isProfessional && NON_PROFESSIONAL_OCCUPATIONS.find(o => lower.includes(o));
  const isNonProfessional = !!nonProfHit;
  if (isNonProfessional) {
    triggers.push(`Non-professional occupation ("${nonProfHit}") — income stability concern`);
  }

  // Level scoring:
  // critical: Airbnb + local number (strongest combo), or 3+ triggers
  // flag: 2 triggers
  // watch: 1 trigger
  const level: RiskFlags["level"] =
    (hasAirbnbDisplacement && isMO) ? "critical" :
    triggers.length >= 3 ? "critical" :
    triggers.length >= 2 ? "flag" :
    triggers.length === 1 ? "watch" : "none";

  return {
    missouriNumber: isMO,
    urgentMoveIn: !!urgencyHit,
    longStory: hasLongStory,
    airbnbDisplacement: hasAirbnbDisplacement,
    nonProfessional: isNonProfessional,
    triggers,
    level,
  };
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
  phone?: string;
  riskFlags?: RiskFlags;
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

    // Fetch recent emails from FurnishedFinder (last 30 days), seen or unseen
    const since = new Date(); since.setDate(since.getDate() - 30);
    const searchResult = await client.search({
      since,
      from: "furnishedfinder",
    });

    const uids = Array.isArray(searchResult) ? searchResult.slice(-20) : [];

    for (const uid of uids) {
      const msg = await client.fetchOne(String(uid), {
        envelope: true,
        bodyStructure: true,
        source: true,
        flags: true,
      });

      if (!msg?.envelope) continue;
      const isUnread = !msg.flags?.has("\\Seen");

      const envelope = msg.envelope;

      // Identify FF system/marketing emails — read for intel but never reply
      const fromAddress = (envelope.from?.[0] as Record<string, string> | undefined);
      // ImapFlow envelope gives { name, address } — not { mailbox, host }
      const fromEmail = (fromAddress?.address || "").toLowerCase();
      const FF_SYSTEM_SENDERS = [
        "hello@communications.furnishedfinder.com",
        "noreply@furnishedfinder.com",
        "no-reply@furnishedfinder.com",
        "support@furnishedfinder.com",
        "notifications@furnishedfinder.com",
      ];
      const isFFSystem = FF_SYSTEM_SENDERS.some(b => fromEmail.includes(b) || fromEmail === b);
      if (isFFSystem) {
        // Extract body for intel, mark read, never reply
        let ffBody = "";
        if (msg.source) {
          try {
            const parsed = await simpleParser(msg.source);
            if (parsed.html) {
              ffBody = parsed.html
                .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
                .replace(/<\/?(tr|p|div|br|h[1-6])[^>]*>/gi, "\n")
                .replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ")
                .split("\n").map((l: string) => l.trim())
                .filter((l: string) => l.length >= 3 && !/^https?:\/\//.test(l) && (l.match(/[a-zA-Z]/g) || []).length >= 3)
                .join("\n").slice(0, 1000);
            } else {
              ffBody = (parsed.text || "").replace(/https?:\/\/\S+/g, "").trim().slice(0, 1000);
            }
          } catch { /* skip */ }
        }
        results.push({
          id: `${account.property.id}-sys-${uid}`,
          propertyId: account.property.id,
          property: account.property.name,
          senderName: "FurnishedFinder",
          senderEmail: fromEmail,
          subject: envelope.subject || "",
          body: ffBody,
          date: envelope.date?.toISOString() || new Date().toISOString(),
          status: "ff_intel" as any,
        });
        await client.messageFlagsAdd(String(uid), ["\\Seen"]);
        continue;
      }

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
          body = extractLatestMessage(body);
          const fromAddr = parsed.from?.value?.[0];
          senderName = fromAddr?.name || fromAddr?.address?.split("@")[0] || "";
          senderEmail = fromAddr?.address || "";
        } catch {
          // fallback to envelope
          const from = envelope.from?.[0] as Record<string, string> | undefined;
          senderName = from?.name || from?.mailbox || "";
          senderEmail = (from?.address || "");
        }
      }

      const isReply = subject.toLowerCase().startsWith("re:");

      // Extract phone and run full risk assessment
      const phone = extractPhone(body) || extractPhone(subject);
      const riskFlags = assessRisk(body, phone);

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
        ...(phone && { phone }),
        ...(riskFlags.level !== "none" && { riskFlags }),
      };

      try {
        if (isUnread) {
          const reply = await generateReply(senderName, body, account.property, isReply);

          // Do NOT auto-send — draft ready for Eddie to review and approve
          await client.messageFlagsAdd(String(uid), ["\\Seen"]);

          inquiry.status = "new";
          inquiry.frankReply = reply;

          const firstName = senderName.split(" ")[0] || senderName;
          const alertMsg = isReply
            ? `📩 <b>${firstName}</b> replied re: <b>${account.property.name}</b>.\n\n<b>Frank's draft reply:</b>\n${reply.slice(0, 600)}\n\n→ frank-teal.vercel.app/inbox`
            : `🏠 New inquiry for <b>${account.property.name}</b> from <b>${firstName}</b>.\n\n<b>Frank's draft reply:</b>\n${reply.slice(0, 600)}\n\n→ frank-teal.vercel.app/inbox`;

          await sendTelegramAlert(alertMsg);

          if (riskFlags.level !== "none") {
            const headlines: Record<string, string> = {
              critical: `🛑 <b>DO NOT APPROVE — Critical risk pattern</b>`,
              flag:     `🚨 <b>HIGH RISK — Manual review required</b>`,
              watch:    `⚠️ <b>Watch — One risk signal detected</b>`,
            };
            const notes: Record<string, string> = {
              critical: `Local person currently at an Airbnb/hotel — classic eviction-flight pattern. <b>Do not approve without full background check, rental history, and references.</b>`,
              flag:     `Multiple risk signals. <b>Do not approve without background check + rental history.</b>`,
              watch:    `One risk signal detected. Review before approving.`,
            };
            const triggerLines = riskFlags.triggers.map(t => `• ${t}`).join("\n");
            await sendTelegramAlert(
              `${headlines[riskFlags.level]}\n\n` +
              `Prospect: <b>${firstName}</b> · ${account.property.name}\n` +
              (phone ? `Phone: <b>${phone}</b>\n` : "") +
              `\nSignals:\n${triggerLines}\n\n` +
              `${notes[riskFlags.level]}`
            );
          }
        } else {
          // Already-read email — show in inbox without drafting again
          inquiry.status = "replied";
        }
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
