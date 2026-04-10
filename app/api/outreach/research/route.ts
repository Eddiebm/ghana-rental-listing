// @ts-nocheck
import { NextResponse } from "next/server";
import { chat } from "@/lib/openrouter";

export async function POST() {
  try {
    const text = await chat(`You are Frank, an AI leasing agent for furnished properties in St. Louis, MO.

The properties are:
- Auntie Comfort's Oasis: 3BR/2BA, $2,000/mo (Florissant, MO)
- Ohio Ave St. Louis: 4BR/2BA, $2,895/mo (3831 Ohio Ave, St. Louis, MO 63118)
- Jessie and James Oasis: 3BR/1BA, $2,300/mo (3436 Humphrey St, St. Louis, MO 63116)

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

Return ONLY valid JSON array, no other text.`, 2000);

    const prospects = JSON.parse(text);
    return NextResponse.json({ prospects });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
