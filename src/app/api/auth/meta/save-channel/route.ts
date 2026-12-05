import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const appUrl = (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "https://dm.goodpeople.tr").replace(/\/$/, "");

  const formData = await req.formData();
  const pageId = formData.get("pageId") as string;
  const brandId = formData.get("brandId") as string;

  const session = await getSession();
  const pending = session.metaPending;

  if (!pending || pending.brandId !== brandId) {
    return NextResponse.redirect(new URL(`/brands/${brandId}/settings?error=session_expired`, req.url));
  }

  const page = pending.pages.find((p) => p.id === pageId);
  if (!page) {
    return NextResponse.redirect(new URL(`/brands/${brandId}/connect`, req.url));
  }

  // Subscribe Facebook page to webhook
  await fetch(`https://graph.facebook.com/v27.0/${page.id}/subscribed_apps`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      subscribed_fields: "messages,messaging_postbacks,messaging_seen",
      access_token: page.token,
    }),
  });

  // Save Facebook channel
  await upsertChannel({
    brandId,
    platform: "FACEBOOK",
    externalPageId: page.id,
    externalPageName: page.name,
    accessToken: page.token,
  });

  // Save Instagram if connected
  if (page.ig) {
    await fetch(`https://graph.facebook.com/v27.0/${page.ig.id}/subscribed_apps`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        subscribed_fields: "messages",
        access_token: page.token,
      }),
    });

    await upsertChannel({
      brandId,
      platform: "INSTAGRAM",
      externalPageId: page.ig.id,
      externalPageName: page.ig.name,
      accessToken: page.token,
    });
  }

  // Clear pending from session
  session.metaPending = undefined;
  await session.save();

  return NextResponse.redirect(new URL(`/brands/${brandId}/settings?connected=1`, req.url));
}

async function upsertChannel(data: {
  brandId: string;
  platform: string;
  externalPageId: string;
  externalPageName: string;
  accessToken: string;
}) {
  const now = new Date().toISOString();
  const { data: existing } = await db
    .from("Channel")
    .select("id")
    .eq("brandId", data.brandId)
    .eq("platform", data.platform)
    .maybeSingle();

  if (existing) {
    await db.from("Channel").update({
      externalPageId: data.externalPageId,
      externalPageName: data.externalPageName,
      accessToken: data.accessToken,
      isActive: true,
      webhookVerified: true,
      updatedAt: now,
    }).eq("id", existing.id);
  } else {
    await db.from("Channel").insert({
      id: crypto.randomUUID(),
      brandId: data.brandId,
      platform: data.platform,
      externalPageId: data.externalPageId,
      externalPageName: data.externalPageName,
      accessToken: data.accessToken,
      isActive: true,
      webhookVerified: true,
      createdAt: now,
      updatedAt: now,
    });
  }
}
