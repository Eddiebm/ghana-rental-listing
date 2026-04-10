// @ts-nocheck
export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { ImapFlow } from "imapflow";
import { chat } from "@/lib/openrouter";
import { simpleParser } from "mailparser";

const ACCOUNTS = [
  {
    id: "prop-1",
    user: "auntiecomfortoasis@gmail.com",
    password: process.env.GMAIL_AUNTIE || "",
    property: { name: "Auntie Comfort's Oasis", beds: 3, baths: 2, rent: 2000, address: "Florissant, MO", link: "https://www.furnishedfinder.com/property/467891_1" },
  },
  {
    id: "prop-2",
    user: "ayiteybm@gmail.com",
    password: process.env.GMAIL_AYITEY || "",
    property: { name: "Ohio Ave St. Louis", beds: 4, baths: 2, rent: 2895, address: "Ohio Ave, St. Louis, MO 63118", link: "https://www.furnishedfinder.com/property/401550_1" },
  },
  {
    id: "prop-3",
    user: "sybildobbs@gmail.com",
    password: process.env.GMAIL_SYBIL || "",
    property: { name: "Jessie and James Oasis", beds: 3, baths: 1, rent: 2300, address: "3436 Humphrey St, St. Louis, MO 63116", link: "https://www.furnishedfinder.com/property/304446_1" },
  },
];

// Historical FF message context for Ohio Ave (prop-2)
// Drawn from FurnishedFinder Property 401550 message history
const OHIO_AVE_HISTORICAL_CONTEXT = `
HISTORICAL INQUIRIES FOR OHIO AVE ST. LOUIS (3831 Ohio Ave, St. Louis, MO 63118)
FurnishedFinder Property 401550 — listed as "Auntie Comfort's Oasis" in FF system

PROPERTY DETAILS:
- 4BR/2BA, $2,895/mo, full house (not a unit — the entire home)
- Dutchtown / Gravois Park, South St. Louis — near South Grand Blvd, Cherokee Street arts district
- Utilities + internet included (cap $150)
- Minimum stay: 30 days

ACTIVE HOT LEADS (April 2026 — need immediate response):
1. Breanna B (bossyanastasia@gmail.com, 314-799-4476) — April 9 to Aug 9, 4 months, 3 people, 1 dog (American terrier, service animal in training). Currently paying $4,500/mo at Airbnb — EXTREMELY motivated. Personal assistant for Dr. William Boyce (pathology). Submitted 4/8/26.
2. Keziah T (kezthomas15@gmail.com, 773-332-8858) — Aug 1 to Dec 31, 5 months, 3 students, no pets. Asking about location, parking, and whether 5 months is OK with 90-day min. Submitted 4/8/26.
3. Amanda I (irelandamanda@hotmail.com, 417-894-0785) — April 6 to July 6, 91 days, 3 people, contract work, no pets. Started her contract already. Submitted 4/5/26.

PAST NOTABLE INQUIRIES:
- Keisha Killiebrew (keishakilliebrew@yahoo.com, 757-372-0255) — 1-year lease, family of 4, relocating from Virginia. Structural engineer, remote worker. Very high-quality tenant. Submitted 3/2/26.
- Gary E (garyselder@hotmail.com, 727-278-7807) — April 17 to July 31, 2 people, travel nurse (interventional radiology), fiancée works remotely, 2 trained dogs. Submitted 3/13/26.
- Konnor B (konnorballance@gmail.com) — wanted to rent for employees; asked if available immediately. Corporate housing opportunity.
- Jack Roddy (Jack@HousHak.com, 618-304-5250) — insurance housing company, needed space for storm-displaced families (Arnold/South County tornadoes), 5+ people with pets.
- Kaivan Hill (kaivankhill@gmail.com) — State Farm adjuster in STL for tornado response; wanted 2-month stay.
- Serge Kozhukhar (sergekozhukhar@compass.com) — insurance adjuster relocating family of 3 adults + 2 cats; wanted first floor.
- Asia Hunter (tyejahjzael@gmail.com) — travel nurse with 2 other nurses + dog, July-Oct 2025, 3 people.
- Otavis Mason (otavismason@yahoo.com) — 10-year traveling healthcare professional, solo.
- Multiple SLU/Wash U students (grad assistants, med students, clinical rotations)

TOP PROSPECT TYPES:
- Travel nurses (biggest volume) — BJC, SSM Health, Christian Hospital, Barnes-Jewish
- Insurance housing (storm displacement, claims adjusters) — very urgent, less price-sensitive
- Relocation/transitional housing — corporate remote workers relocating to STL
- Corporate (employee housing for local businesses)

COMMON OBJECTIONS/QUESTIONS:
1. Parking — off-street? (Answer: carport for multiple cars, not a garage)
2. Fenced yard? (yes — should be in listing)
3. EV charger? (not standard, but could be arranged)
4. Pets allowed? (has been allowed case-by-case — need clear policy)
5. Is the 90-day minimum strict? (Dominique L — travel nurse — had a 49-day assignment, asked if flexible)
6. Exact address / distance to hospital

PATTERNS:
- Insurance housing companies and adjusters are the least price-sensitive and most urgent leads — prioritize
- Storm seasons (spring tornado season in STL) spike insurance housing demand dramatically
- Travel nurses from Barnes-Jewish, SSM, Christian Hospital are the core repeat audience
- Multiple people asked about renting single rooms vs. whole house — the whole house is the listing
- "3831 Ohio Ave" address was confirmed by Lydia H and owner responses
`.trim();

// Historical FF message context for Jessie and James Oasis (prop-3)
// Drawn from the complete FurnishedFinder message history for Property 304446
const HUMPHREY_HISTORICAL_CONTEXT = `
HISTORICAL INQUIRIES FOR JESSIE AND JAMES OASIS (3436 Humphrey St, St. Louis MO 63116)
Source: FurnishedFinder Property 304446 — full message history 2021–2026

ACTUAL LISTING DETAILS (current):
- Title: "Furnished 3BR Home | Tower Grove East | Utilities Included | Available Now"
- Neighborhood: Tower Grove East — walkable, near parks, grocery, restaurants, transit; minutes from major hospital systems
- Bedrooms: Blue Room, White Room, Pink Room (Pink convertible to office on request)
- Amenities: Full kitchen w/ stainless steel appliances, cozy living room, in-unit basement laundry, large veranda, fenced yard
- Pets: Welcome (fee applies)
- Utilities cap: $200/mo (NOT $150 — this property has a higher cap)
- Minimum stay: 90 days
- Occupancy: Up to 3 guests at base rate; additional occupants accommodated for small monthly increase
- Single-room rentals available (shared common spaces)
- Parking: Street only (no driveway/garage)

KEY LEAD TYPES THAT HAVE INQUIRED:
- Travel nurses: From Barnes-Jewish Hospital, St. Louis Children's Hospital, Christian Hospital, SSM Health — typically 8-13 week contracts, often need 2-3 people accommodated
- Insurance housing companies: Key Hosting Co (contacts: Marissa G, Anne L), Key Luxe Suites (contact: Savanah F), Assured Relo (contact: Melissa C) — these are repeat corporate bookers who pay directly
- Corporate housing: United Corporate Housing, Christopher Saul (finance professional, requested 1-year stay)
- Medical students / clinical rotations: SLU clinicals, summer interns from medical schools
- Traveling professionals on contract assignments

TOP QUESTIONS PROSPECTS ALWAYS ASK:
1. Parking — do you have a driveway/garage? (Answer: street parking only — must be stated upfront to avoid drop-offs)
2. Are pets allowed? (Answer: YES with fee — this is a selling point, list it prominently)
3. Is there a fenced backyard? (Answer: YES — great for pet owners, state this prominently)
4. Exact move-in availability
5. Whether all utilities are truly included (wifi, electric, gas)

NOTABLE MISSED OPPORTUNITIES / PATTERNS:
- Savanah F from Key Luxe Suites asked for full property details and address — conversation was not followed up properly
- Christopher Saul offered to stay for a full year — very high value lead, unclear if he was converted
- Amanda Ireland (irelandamanda@hotmail.com, 417-894-0785) — April 6 to May 6, 3 people, contract work, no pets — was told "Not available now" by previous manager Malena A — this was a live missed booking
- Previous property manager (Malena A) handled many inquiries and may have dropped leads without proper follow-through
- Multiple travel nurse agency inquiries that could become repeat/corporate clients if nurtured

PRICING CONTEXT:
- Listed at $2,300/mo. Past guests have not heavily objected to price, but travel nurses compare against per diem stipends (~$1,400-1,800/mo range from agencies)
- The 90-day minimum is longer than competitors — may filter out short-stay nurses; consider whether this is intentional
- Single-room rental option could unlock additional revenue from solo travelers sharing the space

PROPERTY NOTES:
- 3BR/1BA — single bathroom is a potential objection for 3+ person groups
- Fenced yard + pet-friendly is a major competitive advantage — NOT listed prominently enough on FF
- "Tower Grove East" branding is strong — close to BJC, Barnes-Jewish, Wash U Med
- The veranda is a genuine selling point — should be featured in photos and description
`.trim();

async function fetchRecentEmails(account: typeof ACCOUNTS[0]) {
  if (!account.password) return [];

  const client = new ImapFlow({
    host: "imap.gmail.com", port: 993, secure: true,
    auth: { user: account.user, pass: account.password },
    logger: false,
  });

  const results: string[] = [];

  try {
    await client.connect();
    await client.mailboxOpen("INBOX");

    const since = new Date();
    since.setDate(since.getDate() - 90);

    const uids = await client.search({ since, from: "furnishedfinder" });

    for (const uid of (Array.isArray(uids) ? uids.slice(-20) : [])) {
      const msg = await client.fetchOne(String(uid), { envelope: true, source: true });
      if (!msg?.envelope || !msg.source) continue;

      const subject = msg.envelope.subject || "";
      let body = "";
      let senderName = "";

      try {
        const parsed = await simpleParser(msg.source);
        senderName = parsed.from?.value?.[0]?.name || parsed.from?.value?.[0]?.address?.split("@")[0] || "Unknown";
        if (parsed.html) {
          body = parsed.html
            .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
            .replace(/<\/?(tr|p|div|br|h[1-6])[^>]*>/gi, "\n")
            .replace(/<[^>]+>/g, "")
            .replace(/&nbsp;/g, " ")
            .split("\n").map((l: string) => l.trim())
            .filter((l: string) => l.length >= 3 && !/^https?:\/\//.test(l) && (l.match(/[a-zA-Z]/g) || []).length >= 3)
            .join(" ").slice(0, 400);
        } else {
          body = (parsed.text || "").replace(/https?:\/\/\S+/g, "").slice(0, 400);
        }
      } catch { /* skip */ }

      const date = msg.envelope.date?.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) || "";
      results.push(`[${date}] From: ${senderName} | Subject: ${subject.slice(0, 80)} | ${body.slice(0, 200)}`);
    }

    await client.logout();
  } catch (err) {
    console.error(`IMAP error for ${account.user}:`, err);
  }

  return results;
}

export async function GET(req: NextRequest) {
  const propertyId = req.nextUrl.searchParams.get("propertyId") ?? "prop-3";

  const account = ACCOUNTS.find(a => a.id === propertyId);
  if (!account) {
    return NextResponse.json({ error: "Property not found" }, { status: 404 });
  }

  try {
    const recentEmails = await fetchRecentEmails(account);
    const recentEmailsText = recentEmails.length > 0
      ? recentEmails.join("\n")
      : "No recent emails found in the last 90 days.";

    const historicalContext =
      propertyId === "prop-3" ? `\n\n${HUMPHREY_HISTORICAL_CONTEXT}\n` :
      propertyId === "prop-2" ? `\n\n${OHIO_AVE_HISTORICAL_CONTEXT}\n` : "";

    const prompt = `You are Frank, an expert AI leasing agent and property strategist for Bannerman-Menson Properties in St. Louis, MO.

PROPERTY BEING ANALYZED:
- Name: ${account.property.name}
- Size: ${account.property.beds}BR/${account.property.baths}BA
- Rent: $${account.property.rent.toLocaleString()}/mo
- Address: ${account.property.address}
- Listing: ${account.property.link}
- All properties: fully furnished, utilities + internet included (cap $150), 30-day minimum
${historicalContext}
RECENT EMAILS (last 90 days from FurnishedFinder):
${recentEmailsText}

Analyze all of the above and produce a detailed strategic report for this property. Return ONLY valid JSON:
{
  "summary": "3-4 sentence executive summary of this property's performance and opportunity",
  "topLeadTypes": [
    { "type": "string", "priority": "high|medium|low", "notes": "why they're valuable and how to reach them" }
  ],
  "listingImprovements": [
    { "title": "string", "detail": "string" }
  ],
  "missedOpportunities": [
    { "who": "string", "what": "string", "action": "string" }
  ],
  "objections": [
    { "objection": "string", "fix": "string" }
  ],
  "pricingStrategy": "1-2 sentences on pricing",
  "outreachTargets": [
    { "company": "string", "reason": "string", "contact": "string or null" }
  ],
  "immediateActions": [
    "string"
  ]
}`;

    const text = await chat(prompt, 3000);

    // Extract the outermost JSON object — handles markdown fences and trailing text
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1) {
      return NextResponse.json({ error: "No JSON in response", raw: text.slice(0, 300) }, { status: 500 });
    }
    let clean = text.slice(start, end + 1);

    // Repair common model mistakes: trailing commas before } or ]
    clean = clean.replace(/,(\s*[}\]])/g, "$1");

    let analysis;
    try {
      analysis = JSON.parse(clean);
    } catch (err) {
      // Last resort: return raw so we can see what broke
      return NextResponse.json({
        error: "Parse error",
        detail: String(err),
        raw: clean.slice(0, 600),
      }, { status: 500 });
    }

    return NextResponse.json({
      analysis,
      property: account.property,
      recentEmailCount: recentEmails.length,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
