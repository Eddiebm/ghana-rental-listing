// @ts-nocheck
import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST() {
  try {
    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2000,
      messages: [
        {
          role: "user",
          content: `You are Frank, an AI leasing agent for furnished properties in St. Louis, MO.

The properties are:
- Florissant Comfort Home: 3BR/2BA, $2,000/mo (Florissant, MO)
- Ohio Ave St. Louis: 4BR/2BA, $2,895/mo (St. Louis, MO 63118)
- Tower Grove East: 3BR/1BA, $2,300/mo (Tower Grove East, St. Louis, MO)

All utilities + internet included (cap $150). Listed on FurnishedFinder.

Research and return a JSON array of 5 NEW high-value prospects in the St. Louis area that would regularly need furnished housing for workers. Focus on:
- Hospitals and healthcare systems not already on our list
- Travel nurse staffing agencies
- Companies known to relocate workers to St. Louis
- Insurance companies that house displaced clients
- Government contractors

For each prospect return:
{
  "company": "Company Name",
  "type": "hospital|healthcare|staffing|corporate|insurance|government|other",
  "address": "address if known",
  "contactEmail": "likely contact email if known, otherwise null",
  "notes": "why they're a good prospect and what their housing needs likely are"
}

Return ONLY valid JSON array, no other text.`,
        },
      ],
    });

    const text = response.content[0].type === "text" ? response.content[0].text : "";
    const prospects = JSON.parse(text);

    return NextResponse.json({ prospects });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
