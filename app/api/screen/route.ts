export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { chat } from "@/lib/openrouter";
import { rateLimit } from "@/lib/rate-limit";

const ACCOUNTS = [
  { id: "prop-1", user: "auntiecomfortoasis@gmail.com", password: process.env.GMAIL_AUNTIE || "", name: "Auntie Comfort's Oasis", rent: 2000, address: "Florissant, MO" },
  { id: "prop-2", user: "ayiteybm@gmail.com",           password: process.env.GMAIL_AYITEY || "", name: "Ohio Ave St. Louis",       rent: 2895, address: "3831 Ohio Ave, St. Louis, MO 63118" },
  { id: "prop-3", user: "sybildobbs@gmail.com",         password: process.env.GMAIL_SYBIL  || "", name: "Jessie and James Oasis",   rent: 2300, address: "3436 Humphrey St, St. Louis, MO 63116" },
];

async function sendTelegram(msg: string) {
  await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: "6417265616", text: msg, parse_mode: "HTML" }),
  }).catch(() => {});
}

async function sendEmail(account: typeof ACCOUNTS[0], to: string, toName: string, subject: string, body: string) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: account.user, pass: account.password },
  });
  await transporter.sendMail({
    from: `"Bannerman-Menson Properties" <${account.user}>`,
    to: `"${toName}" <${to}>`,
    subject,
    text: body,
  });
}

export async function POST(req: NextRequest) {
  const secret = process.env.ADMIN_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ip = req.headers.get("x-forwarded-for") ?? "unknown";
  if (!rateLimit(ip, 10, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  try {
    const raw = await req.json();
    const { propertyId, prospectName, prospectEmail, moveIn, moveOut, occupants,
            residentScore, eviction, criminal, incomeVerified } = raw ?? {};

    if (
      typeof propertyId !== "string" || !propertyId ||
      typeof prospectName !== "string" || !prospectName ||
      typeof prospectEmail !== "string" || !prospectEmail
    ) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    if (prospectName.length > 200 || prospectEmail.length > 200) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const account = ACCOUNTS.find(a => a.id === propertyId);
    if (!account) return NextResponse.json({ error: "Property not found" }, { status: 404 });

    const firstName = prospectName.split(" ")[0];
    const minIncome = account.rent * 2.5;

    // Frank's decision logic — hard rules first, then score
    let verdict: "approve" | "decline" | "review" = "approve";
    const reasons: string[] = [];

    if (eviction) {
      verdict = "decline";
      reasons.push("eviction on record");
    }
    if (criminal) {
      verdict = "decline";
      reasons.push("criminal record");
    }
    if (residentScore < 580) {
      verdict = "decline";
      reasons.push(`ResidentScore too low (${residentScore})`);
    }
    if (!incomeVerified) {
      if (verdict === "approve") verdict = "review";
      reasons.push("income not verified");
    }
    if (residentScore >= 580 && residentScore < 650 && verdict === "approve") {
      verdict = "review";
      reasons.push(`ResidentScore marginal (${residentScore})`);
    }

    // Build the appropriate email via Frank
    let emailBody = "";
    let subject = "";
    let telegramMsg = "";

    if (verdict === "approve") {
      subject = `Welcome to ${account.name} — Next Steps`;
      emailBody = await chat(
        `You are Frank, leasing agent for Bannerman-Menson Properties.
Write a warm approval email to ${prospectName} for ${account.name} at ${account.address}.
Rent: $${account.rent.toLocaleString()}/mo. Move-in: ${moveIn}. Move-out: ${moveOut}. Occupants: ${occupants}.

Tell them:
1. Their application has been approved — congratulations
2. Next step is to sign the lease and submit the security deposit ($${account.rent.toLocaleString()}) + first month's rent ($${account.rent.toLocaleString()}) — total $${(account.rent * 2).toLocaleString()} due before move-in
3. Payment via Zelle to the property email or bank transfer (tell them to reply to confirm preferred method)
4. Once payment is confirmed, they'll receive the signed lease and move-in instructions
5. Keep it warm, professional, and concise — no fluff

Sign off as Frank, Bannerman-Menson Properties.`, 600, "light");

      telegramMsg = `✅ <b>Approved — ${firstName}</b>\n${account.name}\nScore: ${residentScore} · Move-in: ${moveIn}\n\nLease + deposit instructions sent.`;

    } else if (verdict === "decline") {
      subject = `Your Application for ${account.name}`;
      emailBody = await chat(
        `You are Frank, leasing agent for Bannerman-Menson Properties.
Write a polite, professional decline email to ${prospectName} for ${account.name}.
Do NOT mention the specific reason. Say the property has been committed to another applicant.
Keep it brief, kind, and wish them well in their search.
Sign off as Frank, Bannerman-Menson Properties.`, 300, "light");

      telegramMsg = `❌ <b>Declined — ${firstName}</b>\n${account.name}\nReason: ${reasons.join(", ")}\n\nPolite decline sent.`;

    } else {
      // review — flag Eddie, hold on email
      telegramMsg = `⚠️ <b>Manual review needed — ${firstName}</b>\n${account.name}\nScore: ${residentScore}\nFlags: ${reasons.join(", ")}\n\nNo email sent yet. Your call.`;
    }

    if (verdict !== "review" && emailBody) {
      await sendEmail(account, prospectEmail, prospectName, subject, emailBody);
    }

    await sendTelegram(telegramMsg);

    return NextResponse.json({ verdict, reasons, emailSent: verdict !== "review" });

  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
