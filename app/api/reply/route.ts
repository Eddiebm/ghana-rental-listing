// @ts-nocheck
export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";

const ACCOUNTS = [
  { id: "prop-1", user: "auntiecomfortoasis@gmail.com", password: process.env.GMAIL_AUNTIE || "" },
  { id: "prop-2", user: "ayiteybm@gmail.com",           password: process.env.GMAIL_AYITEY || "" },
  { id: "prop-3", user: "sybildobbs@gmail.com",         password: process.env.GMAIL_SYBIL  || "" },
];

export async function POST(req: NextRequest) {
  try {
    const { propertyId, to, toName, subject, body } = await req.json();

    if (!propertyId || !to || !body) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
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
      subject: subject.startsWith("Re:") ? subject : `Re: ${subject}`,
      text: body,
    });

    return NextResponse.json({ sent: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
