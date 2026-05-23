export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { rateLimit } from "@/lib/rate-limit";

const ACCOUNTS = [
  { id: "prop-1", user: "auntiecomfortoasis@gmail.com", password: process.env.GMAIL_AUNTIE || "" },
  { id: "prop-2", user: "ayiteybm@gmail.com",           password: process.env.GMAIL_AYITEY || "" },
  { id: "prop-3", user: "sybildobbs@gmail.com",         password: process.env.GMAIL_SYBIL  || "" },
];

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
    const body = await req.json();
    const { propertyId, to, toName, subject, body: emailBody } = body ?? {};

    if (
      typeof propertyId !== "string" || !propertyId ||
      typeof to !== "string" || !to ||
      typeof emailBody !== "string" || !emailBody
    ) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }
    if (emailBody.length > 10_000 || (subject && typeof subject === "string" && subject.length > 500)) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const account = ACCOUNTS.find(a => a.id === propertyId);
    if (!account) return NextResponse.json({ error: "Property not found" }, { status: 404 });
    if (!account.password) return NextResponse.json({ error: "Gmail credentials not configured" }, { status: 500 });

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: account.user, pass: account.password },
    });

    await transporter.sendMail({
      from: `"Bannerman-Menson Properties" <${account.user}>`,
      to: toName ? `"${toName}" <${to}>` : to,
      subject: subject?.startsWith("Re:") ? subject : `Re: ${subject ?? ""}`,
      text: emailBody,
    });

    return NextResponse.json({ sent: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
