import { NextRequest, NextResponse } from "next/server";
import { getAppUrl } from "@/lib/app-url";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const channelId = formData.get("channelId") as string;
  const brandId = formData.get("brandId") as string;

  try {
    const user = await requireAuth();

    const { data: brand } = await db
      .from("Brand")
      .select("id")
      .eq("id", brandId)
      .eq("userId", user.id)
      .maybeSingle();

    if (brand) {
      await db.from("Channel")
        .update({ isActive: false, accessToken: null, updatedAt: new Date().toISOString() })
        .eq("id", channelId)
        .eq("brandId", brandId);
    }
  } catch {
    // ignore auth/db errors, still redirect
  }

  return NextResponse.redirect(`${getAppUrl(req)}/brands/${brandId}/settings`);
}
