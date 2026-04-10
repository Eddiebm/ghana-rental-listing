export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";

// OpenRouter pricing for anthropic/claude-sonnet-4.5 (per 1M tokens)
const INPUT_COST_PER_M  = 3.0;
const OUTPUT_COST_PER_M = 15.0;

// Per-feature cost estimates based on average prompt sizes
// These help Eddie understand what each button click costs
const FEATURE_COSTS = [
  { feature: "Auto-reply to inquiry",    inputK: 1.5, outputK: 0.4,  frequency: "per new email" },
  { feature: "Follow Up scan",           inputK: 6.0, outputK: 1.2,  frequency: "per run (all 3 inboxes)" },
  { feature: "60-day Insights",          inputK: 3.0, outputK: 0.8,  frequency: "per run" },
  { feature: "Property Deep Dive",       inputK: 4.0, outputK: 1.2,  frequency: "per property" },
  { feature: "Market Scan",              inputK: 2.0, outputK: 0.9,  frequency: "per run" },
  { feature: "Outreach Draft",           inputK: 2.0, outputK: 0.6,  frequency: "per draft" },
];

function calcCost(inputTokens: number, outputTokens: number) {
  return (inputTokens / 1_000_000) * INPUT_COST_PER_M +
         (outputTokens / 1_000_000) * OUTPUT_COST_PER_M;
}

export async function GET() {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ error: "OPENROUTER_API_KEY not configured" }, { status: 500 });
  }

  try {
    // OpenRouter key info — returns total credit usage and remaining balance
    const keyRes = await fetch("https://openrouter.ai/api/v1/auth/key", {
      headers: { "Authorization": `Bearer ${apiKey}` },
    });

    if (!keyRes.ok) {
      return NextResponse.json({ error: `OpenRouter error: ${keyRes.status}` }, { status: 500 });
    }

    const keyData = await keyRes.json();
    const totalSpent: number = keyData.data?.usage ?? 0;       // dollars spent lifetime
    const creditLimit: number | null = keyData.data?.limit ?? null;
    const remaining = creditLimit != null ? creditLimit - totalSpent : null;

    // Estimate daily cost: OpenRouter doesn't give per-day breakdown via key endpoint.
    // We estimate based on typical inquiry volume:
    //   - 3 properties, average 2 new FF emails/day = 6 auto-replies/day
    //   - Each reply: ~1,500 input tokens + 400 output tokens
    const dailyAutoReplies   = 6;
    const replyInputTokens   = 1_500;
    const replyOutputTokens  = 400;
    const estimatedDailyCost = dailyAutoReplies * calcCost(replyInputTokens, replyOutputTokens);

    // Feature cost table
    const featureBreakdown = FEATURE_COSTS.map(f => ({
      ...f,
      costPerCall: calcCost(f.inputK * 1000, f.outputK * 1000),
    }));

    return NextResponse.json({
      provider: "OpenRouter",
      model: "anthropic/claude-sonnet-4.5",
      totalSpent,
      creditLimit,
      remaining,
      estimatedDailyCost,
      featureBreakdown,
      pricing: { inputPerM: INPUT_COST_PER_M, outputPerM: OUTPUT_COST_PER_M },
      keyLabel: keyData.data?.label ?? null,
    });

  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
