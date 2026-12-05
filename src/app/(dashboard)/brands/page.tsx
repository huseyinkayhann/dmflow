export const dynamic = "force-dynamic";
import Link from "next/link";
import { Plus, MessageSquare } from "lucide-react";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";

type Brand = {
  id: string;
  name: string;
};

export default async function BrandsPage() {
  const user = await requireAuth();

  const { data: brands } = await db
    .from("Brand")
    .select("id, name, slug, description, createdAt")
    .eq("userId", user.id)
    .eq("isActive", true)
    .order("createdAt", { ascending: false });

  const brandList = brands ?? [];

  return (
    <div className="p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Markalar</h1>
            <p className="text-gray-400 text-sm mt-1">Yönettiğin markaları buradan gör ve düzenle</p>
          </div>
          <Link
            href="/brands/new"
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
          >
            <Plus className="w-4 h-4" />
            Yeni Marka
          </Link>
        </div>

        {/* Brand grid */}
        {brandList.length === 0 ? (
          <div className="text-center py-24 border border-dashed border-gray-800 rounded-2xl">
            <MessageSquare className="w-10 h-10 text-gray-700 mx-auto mb-4" />
            <h3 className="text-white font-medium mb-2">Henüz marka yok</h3>
            <p className="text-gray-500 text-sm mb-6">İlk markayı ekleyerek başla</p>
            <Link
              href="/brands/new"
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
            >
              <Plus className="w-4 h-4" />
              Marka Ekle
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {brandList.map((brand: Brand) => (
              <Link
                key={brand.id}
                href={`/brands/${brand.id}/inbox`}
                className="bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-xl p-5 transition group"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-indigo-600/20 border border-indigo-600/30 flex items-center justify-center text-indigo-400 font-bold text-sm">
                    {brand.name[0].toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-white font-medium group-hover:text-indigo-400 transition">
                      {brand.name}
                    </h3>
                    <span className="text-xs text-gray-600">Kanal yok</span>
                  </div>
                </div>
                <div className="flex gap-4 text-sm">
                  <div>
                    <p className="text-gray-500 text-xs">Konuşmalar</p>
                    <p className="text-white font-medium">0</p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-xs">Contacts</p>
                    <p className="text-white font-medium">0</p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
