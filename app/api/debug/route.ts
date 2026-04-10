// @ts-nocheck
import { NextResponse } from "next/server";
import { ImapFlow } from "imapflow";

const ACCOUNTS = [
  { user: "auntiecomfortoasis@gmail.com", password: process.env.GMAIL_AUNTIE || "", label: "AUNTIE" },
  { user: "ayiteybm@gmail.com",          password: process.env.GMAIL_AYITEY || "", label: "AYITEY" },
  { user: "sybildobbs@gmail.com",        password: process.env.GMAIL_SYBIL  || "", label: "SYBIL"  },
];

async function diagnose(account: typeof ACCOUNTS[0]) {
  const result: Record<string, unknown> = {
    account: account.user,
    label: account.label,
    passwordSet: !!account.password,
    passwordLength: account.password.length,
    connected: false,
    error: null,
    totalInbox: 0,
    unseenCount: 0,
    recentSubjects: [] as string[],
    ffEmails: [] as string[],
  };

  if (!account.password) {
    result.error = "No password set in env";
    return result;
  }

  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user: account.user, pass: account.password },
    logger: false,
  });

  try {
    await client.connect();
    result.connected = true;

    const mb = await client.mailboxOpen("INBOX");
    result.totalInbox = mb.exists || 0;

    // Count unseen
    const unseen = await client.search({ seen: false });
    result.unseenCount = Array.isArray(unseen) ? unseen.length : 0;

    // Grab last 10 emails (any) for subject preview
    const since = new Date();
    since.setDate(since.getDate() - 60);
    const recentUids = await client.search({ since });
    const last10 = Array.isArray(recentUids) ? recentUids.slice(-10) : [];

    const subjects: string[] = [];
    for (const uid of last10) {
      const msg = await client.fetchOne(String(uid), { envelope: true });
      if (msg?.envelope?.subject) subjects.push(msg.envelope.subject);
    }
    result.recentSubjects = subjects;

    // Check for any FF-related emails (broader search)
    const ffUids = await client.search({ since, or: [{ from: "furnishedfinder" }, { subject: "furnishedfinder" }] }).catch(() => []);
    const ffList: string[] = [];
    for (const uid of (Array.isArray(ffUids) ? ffUids : []).slice(-5)) {
      const msg = await client.fetchOne(String(uid), { envelope: true });
      if (msg?.envelope) {
        const from = msg.envelope.from?.[0] as Record<string,string> | undefined;
        ffList.push(`[${msg.envelope.date?.toLocaleDateString()}] FROM: ${from?.mailbox}@${from?.host} — ${msg.envelope.subject}`);
      }
    }
    result.ffEmails = ffList;

    await client.logout();
  } catch (err) {
    result.error = String(err);
    try { await client.logout(); } catch { /* ignore */ }
  }

  return result;
}

export async function GET() {
  const results = await Promise.all(ACCOUNTS.map(diagnose));
  return NextResponse.json({ results }, { status: 200 });
}
