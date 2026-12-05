import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await requireAuth();

  const { searchParams } = new URL(req.url);
  const brandId = searchParams.get("brandId");

  if (!brandId) {
    return new NextResponse("Missing brandId", { status: 400 });
  }

  const appUrl = (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "https://dm.goodpeople.tr").replace(/\/$/, "");
  const redirectUri = `${appUrl}/api/auth/meta/callback`;
  const state = Buffer.from(JSON.stringify({ brandId })).toString("base64url");

  const scopes = [
    "pages_messaging",
    "pages_read_engagement",
    "pages_manage_metadata",
    "pages_show_list",
    "instagram_manage_messages",
    "instagram_basic",
    "business_management",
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
