import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/supabase";
import { getSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { name, email, password } = await req.json();

    if (!email || !password || password.length < 8) {
      return NextResponse.json({ error: "Geçersiz bilgiler" }, { status: 400 });
    }

    // Check if user exists
    const { data: existing } = await db
      .from("User")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ error: "Bu e-posta zaten kullanımda" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    const { data: user, error } = await db
      .from("User")
      .insert({ id, name, email, passwordHash, createdAt: now, updatedAt: now })
      .select("id, email, name")
      .single();

    if (error || !user) {
      console.error("Insert error:", error);
      return NextResponse.json({ error: "Kayıt başarısız" }, { status: 500 });
    }

    const session = await getSession();
    session.userId = user.id;
    session.email = user.email;
    session.name = user.name || undefined;
    await session.save();

    return NextResponse.json({ id: user.id, email: user.email });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
