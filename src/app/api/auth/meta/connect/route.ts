import { NextRequest, NextResponse } from "next/server";
import { getAppUrl } from "@/lib/app-url";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await requireAuth();

  const { searchParams } = new URL(req.url);
  const brandId = searchParams.get("brandId");

  if (!brandId) {
    return new NextResponse("Missing brandId", { status: 400 });
  }

  const appUrl = getAppUrl(req);
  const redirectUri = `${appUrl}/api/auth/meta/callback`;
  const state = Buffer.from(JSON.stringify({ brandId })).toString("base64url");

  const scopes = [
    "pages_messaging",
    "pages_read_engagement",
    "pages_manage_metadata",
    "pages_show_list",
    "instagram_manage_messages",
    "instagram_basic",
  ].join(",");

  const oauthUrl =
    `https://www.facebook.com/v27.0/dialog/oauth` +
    `?client_id=${process.env.META_APP_ID}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&scope=${encodeURIComponent(scopes)}` +
    `&state=${state}` +
    `&response_type=code`;

  return NextResponse.redirect(oauthUrl);
}
