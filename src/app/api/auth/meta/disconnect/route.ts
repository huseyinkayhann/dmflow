import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const appUrl = (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "https://dm.goodpeople.tr").replace(/\/$/, "");

  try {
    const user = await requireAuth();
    const formData = await req.formData();
    const channelId = formData.get("channelId") as string;
    const brandId = formData.get("brandId") as string;

    // Verify brand belongs to user
    const { data: brand } = await db
      .from("Brand")
      .select("id")
      .eq("id", brandId)
      .eq("userId", user.id)
      .maybeSingle();

    if (!brand) {
      return NextResponse.redirect(`${appUrl}/brands/${brandId}/settings?error=not_found`);
    }

    await db.from("Channel")
      .update({ isActive: false, accessToken: null, updatedAt: new Date().toISOString() })
      .eq("id", channelId)
      .eq("brandId", brandId);

    return NextResponse.redirect(`${appUrl}/brands/${brandId}/settings`);
  } catch {
    return NextResponse.redirect(`${appUrl}/brands`);
  }
}
