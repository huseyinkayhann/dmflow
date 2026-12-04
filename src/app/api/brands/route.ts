import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 6);
}

export async function GET() {
  try {
    const user = await requireAuth();
    const brands = await prisma.brand.findMany({
      where: { userId: user.id, isActive: true },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(brands);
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

    const brand = await prisma.brand.create({
      data: {
        userId: user.id,
        name: name.trim(),
        slug: slugify(name.trim()),
        description: description?.trim() || null,
      },
    });

    return NextResponse.json(brand, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
