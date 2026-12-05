import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const stateRaw = searchParams.get("state");
  const error = searchParams.get("error");

  const appUrl = (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "https://dm.goodpeople.tr").replace(/\/$/, "");

  if (error || !code || !stateRaw) {
    return NextResponse.redirect(`${appUrl}/brands?error=meta_denied`);
  }

  let brandId: string;
  try {
    ({ brandId } = JSON.parse(Buffer.from(stateRaw, "base64url").toString()));
  } catch {
    return NextResponse.redirect(`${appUrl}/brands?error=invalid_state`);
  }

  const redirectUri = `${appUrl}/api/auth/meta/callback`;

  // 1. Exchange code → short-lived token
  const tokenRes = await fetch(
    `https://graph.facebook.com/v27.0/oauth/access_token` +
      `?client_id=${process.env.META_APP_ID}` +
      `&client_secret=${process.env.META_APP_SECRET}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&code=${code}`
  );
  const tokenData = await tokenRes.json();
  if (!tokenData.access_token) {
    return NextResponse.redirect(`${appUrl}/brands/${brandId}/settings?error=token_failed`);
  }

  // 2. Exchange → long-lived token
  const llRes = await fetch(
    `https://graph.facebook.com/v27.0/oauth/access_token` +
      `?grant_type=fb_exchange_token` +
      `&client_id=${process.env.META_APP_ID}` +
      `&client_secret=${process.env.META_APP_SECRET}` +
      `&fb_exchange_token=${tokenData.access_token}`
  );
  const { access_token: userLLToken } = await llRes.json();

  // 3. Get pages (each page has its own never-expiring token)
  const pagesRes = await fetch(
    `https://graph.facebook.com/v27.0/me/accounts?access_token=${userLLToken}&fields=id,name,access_token,instagram_business_account`
  );
  const pagesData = await pagesRes.json();
  const pages: Array<{
    id: string;
    name: string;
    access_token: string;
    instagram_business_account?: { id: string };
  }> = pagesData.data ?? [];

  for (const page of pages) {
    const pageToken = page.access_token;

    // Subscribe page to webhook
    await fetch(
      `https://graph.facebook.com/v27.0/${page.id}/subscribed_apps`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          subscribed_fields: "messages,messaging_postbacks,messaging_seen",
          access_token: pageToken,
        }),
      }
    );

    // Save Facebook channel
    await upsertChannel({
      brandId,
      platform: "FACEBOOK",
      externalPageId: page.id,
      externalPageName: page.name,
      accessToken: pageToken,
    });

    // Check for connected Instagram account
    if (page.instagram_business_account) {
      const igId = page.instagram_business_account.id;
      const igRes = await fetch(
        `https://graph.facebook.com/v27.0/${igId}?fields=id,name,username&access_token=${pageToken}`
      );
      const ig = await igRes.json();

      // Subscribe Instagram to webhook
      await fetch(
        `https://graph.facebook.com/v27.0/${igId}/subscribed_apps`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            subscribed_fields: "messages",
            access_token: pageToken,
          }),
        }
      );

      await upsertChannel({
        brandId,
        platform: "INSTAGRAM",
        externalPageId: igId,
        externalPageName: ig.username ?? ig.name ?? igId,
        accessToken: pageToken,
      });
    }
  }

  return NextResponse.redirect(`${appUrl}/brands/${brandId}/settings?connected=1`);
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
