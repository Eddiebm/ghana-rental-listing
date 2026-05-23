export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { chat } from "@/lib/openrouter";
import { rateLimit } from "@/lib/rate-limit";

const PROPERTIES = [
  {
    id: "prop-1",
    name: "Auntie Comfort's Oasis",
    beds: 3, baths: 2, rent: 2000,
    neighborhood: "Florissant, MO",
    zip: "63031",
  },
  {
    id: "prop-2",
    name: "Ohio Ave St. Louis",
    beds: 4, baths: 2, rent: 2895,
    neighborhood: "Dutchtown / Gravois Park, St. Louis, MO",
    zip: "63118",
  },
  {
    id: "prop-3",
    name: "Jessie and James Oasis",
    beds: 3, baths: 1, rent: 2300,
    neighborhood: "Tower Grove East, St. Louis, MO",
    zip: "63116",
  },
];

export async function GET(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") ?? "unknown";
  if (!rateLimit(ip, 10, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const prompt = `You are a furnished housing market analyst. Analyze the St. Louis, MO short-term/mid-term furnished rental market as of April 2026.

Use your knowledge of FurnishedFinder, Furnished.com, Airbnb (30+ day stays), corporate housing rates, and travel nurse housing stipends in the St. Louis metro area.

For each of the following properties, estimate the going market rate for comparable furnished rentals nearby, and assess whether the owner's current price is below market, at market, or above market.

PROPERTIES TO ANALYZE:
${PROPERTIES.map(p => `- ${p.name}: ${p.beds}BR/${p.baths}BA, currently listed at $${p.rent.toLocaleString()}/mo, in ${p.neighborhood} (ZIP ${p.zip})`).join("\n")}

All three properties: fully furnished, all utilities + internet included, 30-90 day minimum stay, near major hospital systems.

For each property return:
- Comparable market range (low–high $/mo for similar furnished units in that area)
- Positioning: "below_market", "at_market", or "above_market"
- Recommended price: what you'd list it at to maximize occupancy without leaving money on the table
- Key competitors or platforms driving comps in that zip code
- One specific pricing insight or opportunity

Return ONLY valid JSON:
{
  "scannedAt": "ISO date string",
  "market": "1-2 sentence overview of the STL furnished rental market right now",
  "properties": [
    {
      "id": "prop-1",
      "name": "string",
      "currentRent": number,
      "marketLow": number,
      "marketHigh": number,
      "positioning": "below_market|at_market|above_market",
      "recommendedRent": number,
      "competitors": ["string"],
      "insight": "string"
    }
  ]
}`;

    const text = await chat(prompt, 1800, "heavy");

    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    const clean = start !== -1 && end !== -1 ? text.slice(start, end + 1) : text;

    let scan;
    try {
      scan = JSON.parse(clean);
    } catch {
      return NextResponse.json({ error: "Parse error", raw: text.slice(0, 400) }, { status: 500 });
    }

    return NextResponse.json({ scan, fetchedAt: new Date().toISOString() });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
