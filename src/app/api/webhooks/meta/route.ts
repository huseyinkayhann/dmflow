import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import crypto from "crypto";

// ── GET: Meta webhook verification ──────────────────────────────────────────
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.META_WEBHOOK_VERIFY_TOKEN) {
    return new NextResponse(challenge, { status: 200 });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

// ── POST: Incoming messages ──────────────────────────────────────────────────
export async function POST(req: NextRequest) {
  // Verify signature
  const rawBody = await req.text();
  const sig = req.headers.get("x-hub-signature-256") ?? "";
  const expected =
    "sha256=" +
    crypto
      .createHmac("sha256", process.env.META_APP_SECRET!)
      .update(rawBody)
      .digest("hex");

  if (sig !== expected) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  let body: MetaWebhookBody;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return new NextResponse("Bad Request", { status: 400 });
  }

  // Process each entry in background (respond 200 fast)
  processEntries(body).catch(console.error);

  return new NextResponse("OK", { status: 200 });
}

// ── Types ────────────────────────────────────────────────────────────────────
interface MetaWebhookBody {
  object: string; // "instagram" | "page"
  entry: MetaEntry[];
}

interface MetaEntry {
  id: string; // Page/IG account ID
  time: number;
  messaging?: MetaMessaging[];
  changes?: MetaChange[];
}

interface MetaMessaging {
  sender: { id: string };
  recipient: { id: string };
  timestamp: number;
  message?: {
    mid: string;
    text?: string;
    attachments?: { type: string; payload: { url?: string } }[];
  };
  read?: { watermark: number };
  delivery?: { watermark: number; mids: string[] };
}

interface MetaChange {
  field: string;
  value: {
    sender_id?: string;
    recipient_id?: string;
    timestamp?: number;
    message?: { mid: string; text?: string };
  };
}

// ── Core processing ──────────────────────────────────────────────────────────
async function processEntries(body: MetaWebhookBody) {
  const platform = body.object === "instagram" ? "INSTAGRAM" : "FACEBOOK";

  for (const entry of body.entry ?? []) {
    const pageId = entry.id;

    // Find the channel for this page
    const { data: channel } = await db
      .from("Channel")
      .select("id, brandId")
      .eq("externalPageId", pageId)
      .eq("platform", platform)
      .maybeSingle();

    if (!channel) continue;

    // Messenger / Instagram DM messages
    const messagingItems = entry.messaging ?? [];
    // Instagram webhook uses entry.changes instead
    const changeMessages: MetaMessaging[] = (entry.changes ?? [])
      .filter((c: MetaChange) => c.field === "messages" && c.value?.sender_id)
      .map((c: MetaChange) => ({
        sender: { id: c.value.sender_id! },
        recipient: { id: c.value.recipient_id! },
        timestamp: c.value.timestamp! * 1000,
        message: c.value.message,
      }));

    for (const msg of [...messagingItems, ...changeMessages]) {
      // Skip echo (messages sent by the page itself)
      if (msg.sender.id === pageId) continue;
      // Skip read/delivery receipts
      if (!msg.message) continue;

      await upsertMessage(channel, msg, platform);
    }
  }
}

async function upsertMessage(
  channel: { id: string; brandId: string },
  msg: MetaMessaging,
  platform: string
) {
  const senderId = msg.sender.id;
  const text = msg.message?.text ?? "";
  const mid = msg.message?.mid ?? crypto.randomUUID();
  const ts = new Date(msg.timestamp).toISOString();

  // Upsert contact
  const contactId = crypto.randomUUID();
  const { data: existingContact } = await db
    .from("Contact")
    .select("id")
    .eq("brandId", channel.brandId)
    .eq("externalId", senderId)
    .maybeSingle();

  const finalContactId = existingContact?.id ?? contactId;

  if (!existingContact) {
    await db.from("Contact").insert({
      id: contactId,
      brandId: channel.brandId,
      externalId: senderId,
      platform,
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // Upsert conversation
  const { data: existingConv } = await db
    .from("Conversation")
    .select("id")
    .eq("channelId", channel.id)
    .eq("contactId", finalContactId)
    .maybeSingle();

  let convId: string;
  if (existingConv) {
    convId = existingConv.id;
    await db
      .from("Conversation")
      .update({ lastMessageAt: ts, isRead: false, updatedAt: ts })
      .eq("id", convId);
  } else {
    convId = crypto.randomUUID();
    await db.from("Conversation").insert({
      id: convId,
      brandId: channel.brandId,
      channelId: channel.id,
      contactId: finalContactId,
      status: "BOT",
      isRead: false,
      lastMessageAt: ts,
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // Insert message (ignore duplicate mid)
  const { data: existingMsg } = await db
    .from("Message")
    .select("id")
    .eq("externalId", mid)
    .maybeSingle();

  if (!existingMsg) {
    await db.from("Message").insert({
      id: crypto.randomUUID(),
      conversationId: convId,
      externalId: mid,
      direction: "IN",
      contentType: "TEXT",
      content: text,
      sentAt: ts,
      createdAt: ts,
    });
  }
}
