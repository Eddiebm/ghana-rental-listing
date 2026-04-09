// @ts-nocheck
import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  const { company, type, contactName, notes } = await req.json();

  try {
    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      messages: [
        {
          role: "user",
          content: `You are Frank, an AI leasing agent for Eddie Bannerman-Menson's furnished properties in St. Louis, MO.

Properties available:
- Florissant Comfort Home: 3BR/2BA, $2,000/mo — great for small teams or individuals
- Ohio Ave St. Louis: 4BR/2BA, $2,895/mo — ideal for families or groups
- Tower Grove East: 3BR/1BA, $2,300/mo — close to major hospitals and Tower Grove Park

All properties: fully furnished, utilities + internet included (cap $150), available for 30-day minimum stays. Listed on FurnishedFinder.

Write a short, professional cold outreach email to ${company} (type: ${type}).
${contactName ? `Contact name: ${contactName}` : "No contact name — use a general greeting."}
${notes ? `Context: ${notes}` : ""}

The email should:
- Be concise (under 150 words)
- Explain we offer furnished housing perfect for their workers, nurses, contractors, or relocating staff
- Mention pricing and location
- End with a clear call to action (reply or call)
- Sound like a real person, not a template
- Sign off as "Frank | Bannerman-Menson Properties"

Write ONLY the email body, no subject line.`,
        },
      ],
    });

    const draft = response.content[0].type === "text" ? response.content[0].text : "";
    return NextResponse.json({ draft });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
