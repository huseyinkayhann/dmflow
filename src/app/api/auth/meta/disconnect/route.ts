import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const appUrl = (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "https://dm.goodpeople.tr").replace(/\/$/, "");
  const user = await requireAuth();

  const formData = await req.formData();
  const channelId = formData.get("channelId") as string;
  const brandId = formData.get("brandId") as string;

  // Verify ownership
  const { data: channel } = await db
    .from("Channel")
    .select("id, Brand(userId)")
    .eq("id", channelId)
    .eq("brandId", brandId)
    .maybeSingle();

  if (!channel) {
    return NextResponse.redirect(`${appUrl}/brands/${brandId}/settings?error=not_found`);
  }

  await db.from("Channel").update({ isActive: false, accessToken: null }).eq("id", channelId);

  return NextResponse.redirect(`${appUrl}/brands/${brandId}/settings`);
}
