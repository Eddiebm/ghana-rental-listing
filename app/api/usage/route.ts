import { NextResponse } from "next/server";

export async function GET() {
  const apiKey = process.env.ANTHROPIC_ADMIN_KEY || process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ error: "No API key configured — add ANTHROPIC_ADMIN_KEY to .env.local" }, { status: 500 });
  }

  try {
    // Fetch month-to-date usage
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      .toISOString()
      .split("T")[0];
    const today = now.toISOString().split("T")[0];

    const [monthRes, todayRes] = await Promise.all([
      fetch(
        `https://api.anthropic.com/v1/usage?start_date=${startOfMonth}&end_date=${today}&group_by=day`,
        {
          headers: {
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
        }
      ),
      fetch(
        `https://api.anthropic.com/v1/usage?start_date=${today}&end_date=${today}&group_by=day`,
        {
          headers: {
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
        }
      ),
    ]);

    const monthData = await monthRes.json();
    const todayData = await todayRes.json();

    // Calculate costs (Sonnet 4.6 pricing)
    const INPUT_COST_PER_M = 3.0;
    const OUTPUT_COST_PER_M = 15.0;

    function calcCost(inputTokens: number, outputTokens: number) {
      return (inputTokens / 1_000_000) * INPUT_COST_PER_M + (outputTokens / 1_000_000) * OUTPUT_COST_PER_M;
    }

    // Month totals
    const monthUsage = monthData.data || [];
    const monthInputTokens = monthUsage.reduce((s: number, d: {input_tokens?: number}) => s + (d.input_tokens || 0), 0);
    const monthOutputTokens = monthUsage.reduce((s: number, d: {output_tokens?: number}) => s + (d.output_tokens || 0), 0);
    const monthRequests = monthUsage.reduce((s: number, d: {request_count?: number}) => s + (d.request_count || 0), 0);
    const monthCost = calcCost(monthInputTokens, monthOutputTokens);

    // Today totals
    const todayUsage = todayData.data || [];
    const todayInputTokens = todayUsage.reduce((s: number, d: {input_tokens?: number}) => s + (d.input_tokens || 0), 0);
    const todayOutputTokens = todayUsage.reduce((s: number, d: {output_tokens?: number}) => s + (d.output_tokens || 0), 0);
    const todayRequests = todayUsage.reduce((s: number, d: {request_count?: number}) => s + (d.request_count || 0), 0);
    const todayCost = calcCost(todayInputTokens, todayOutputTokens);

    // Daily breakdown for chart
    const daily = monthUsage.map((d: {
      start_time?: string;
      input_tokens?: number;
      output_tokens?: number;
      request_count?: number;
    }) => ({
      date: d.start_time?.split("T")[0] || "",
      inputTokens: d.input_tokens || 0,
      outputTokens: d.output_tokens || 0,
      requests: d.request_count || 0,
      cost: calcCost(d.input_tokens || 0, d.output_tokens || 0),
    }));

    return NextResponse.json({
      today: {
        inputTokens: todayInputTokens,
        outputTokens: todayOutputTokens,
        requests: todayRequests,
        cost: todayCost,
      },
      month: {
        inputTokens: monthInputTokens,
        outputTokens: monthOutputTokens,
        requests: monthRequests,
        cost: monthCost,
      },
      daily,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
