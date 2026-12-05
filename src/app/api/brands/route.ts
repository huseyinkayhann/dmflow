import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";

function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 6)
  );
}

export async function GET() {
  try {
    const user = await requireAuth();
    const { data: brands } = await db
      .from("Brand")
      .select("*")
      .eq("userId", user.id)
      .eq("isActive", true)
      .order("createdAt", { ascending: false });
    return NextResponse.json(brands ?? []);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { name, description } = await req.json();

    if (!name?.trim()) {
      return NextResponse.json({ error: "Marka adı gerekli" }, { status: 400 });
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const { data: brand, error } = await db
      .from("Brand")
      .insert({
        id,
        userId: user.id,
        name: name.trim(),
        slug: slugify(name.trim()),
        description: description?.trim() || null,
        createdAt: now,
        updatedAt: now,
      })
      .select()
      .single();

    if (error) {
      console.error(error);
      return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
    }

    return NextResponse.json(brand, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
