export const dynamic = "force-dynamic";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { BookOpen, Plus } from "lucide-react";

export default async function RulesPage({ params }: { params: Promise<{ brandId: string }> }) {
  const { brandId } = await params;
  const user = await requireAuth();

  const { data: brand } = await db
    .from("Brand")
    .select("id, name")
    .eq("id", brandId)
    .eq("userId", user.id)
    .maybeSingle();

  if (!brand) notFound();

  const { data: rules } = await db
    .from("Rule")
    .select("id, name, isActive, trigger, hitCount, priority")
    .eq("brandId", brandId)
    .order("priority", { ascending: false });

  const ruleList = rules ?? [];

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">Kurallar</h1>
            <p className="text-gray-400 text-sm mt-1">{brand.name} — keyword trigger, bot yanıtları</p>
          </div>
          <button className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
            <Plus className="w-4 h-4" />
            Yeni Kural
          </button>
        </div>

        {ruleList.length === 0 ? (
          <div className="text-center py-24 border border-dashed border-gray-800 rounded-2xl">
            <BookOpen className="w-10 h-10 text-gray-700 mx-auto mb-4" />
            <h3 className="text-white font-medium mb-2">Henüz kural yok</h3>
            <p className="text-gray-500 text-sm">Keyword match, exact match gibi tetikleyiciler ekle</p>
          </div>
        ) : (
          <div className="space-y-3">
            {ruleList.map((r: { id: string; name: string; isActive: boolean; trigger: string; hitCount: number; priority: number }) => (
              <div key={r.id} className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4 flex items-center justify-between">
                <div>
                  <p className="text-white font-medium text-sm">{r.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{r.trigger} · {r.hitCount} kez tetiklendi</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-600">Öncelik: {r.priority}</span>
                  <span className={`text-xs px-2 py-0.5 rounded ${r.isActive ? "bg-green-500/10 text-green-400" : "bg-gray-800 text-gray-500"}`}>
                    {r.isActive ? "Aktif" : "Pasif"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
