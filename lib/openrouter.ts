const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY!;

// Model tiers — OpenRouter routes to the right provider automatically
// light: short emails, simple drafts, template-style writing
// mid:   outreach drafts, follow-ups needing personality
// heavy: deep analysis, pattern recognition, complex reasoning
const MODELS = {
  light: "anthropic/claude-haiku-4-5",    // ~20x cheaper than Sonnet
  mid:   "anthropic/claude-haiku-4-5",    // same for now — upgrade to sonnet if quality dips
  heavy: "anthropic/claude-sonnet-4.5",   // full reasoning for analysis tasks
} as const;

export type ModelTier = keyof typeof MODELS;

export async function chat(
  prompt: string,
  maxTokens = 1200,
  tier: ModelTier = "heavy"
): Promise<string> {
  const model = MODELS[tier];

  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://frank-teal.vercel.app",
      "X-Title": "Frank AI Leasing Agent",
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      messages: [{ role: "user", content: prompt }],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenRouter error ${res.status}: ${err}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}
