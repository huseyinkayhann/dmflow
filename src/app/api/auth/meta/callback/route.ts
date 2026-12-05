import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import type { MetaPendingPage } from "@/lib/auth";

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

  // 3. Get pages with IG info
  const pagesRes = await fetch(
    `https://graph.facebook.com/v27.0/me/accounts?access_token=${userLLToken}&fields=id,name,access_token,instagram_business_account`
  );
  const pagesData = await pagesRes.json();
  const rawPages: Array<{
    id: string;
    name: string;
    access_token: string;
    instagram_business_account?: { id: string };
  }> = pagesData.data ?? [];

  // 4. For each page, resolve IG username
  const pendingPages: MetaPendingPage[] = [];
  for (const page of rawPages) {
    const entry: MetaPendingPage = {
      id: page.id,
      name: page.name,
      token: page.access_token,
    };
    if (page.instagram_business_account) {
      const igId = page.instagram_business_account.id;
      const igRes = await fetch(
        `https://graph.facebook.com/v27.0/${igId}?fields=id,name,username&access_token=${page.access_token}`
      );
      const ig = await igRes.json();
      entry.ig = { id: igId, name: ig.username ?? ig.name ?? igId };
    }
    pendingPages.push(entry);
  }

  // 5. Store in session, redirect to page selection UI
  const session = await getSession();
  session.metaPending = { brandId, pages: pendingPages };
  await session.save();

  return NextResponse.redirect(`${appUrl}/brands/${brandId}/connect`);
}
