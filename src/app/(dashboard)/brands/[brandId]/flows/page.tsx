export const dynamic = "force-dynamic";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { Zap, Plus } from "lucide-react";
import Link from "next/link";

export default async function FlowsPage({ params }: { params: Promise<{ brandId: string }> }) {
  const { brandId } = await params;
  const user = await requireAuth();

  const { data: brand } = await db
    .from("Brand")
    .select("id, name")
    .eq("id", brandId)
    .eq("userId", user.id)
    .maybeSingle();

  if (!brand) notFound();

  const { data: flows } = await db
    .from("Flow")
    .select("id, name, isActive, triggerType, updatedAt")
    .eq("brandId", brandId)
    .order("updatedAt", { ascending: false });

  const flowList = flows ?? [];

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">Flows</h1>
            <p className="text-gray-400 text-sm mt-1">{brand.name}</p>
          </div>
          <button className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
            <Plus className="w-4 h-4" />
            Yeni Flow
          </button>
        </div>

        {flowList.length === 0 ? (
          <div className="text-center py-24 border border-dashed border-gray-800 rounded-2xl">
            <Zap className="w-10 h-10 text-gray-700 mx-auto mb-4" />
            <h3 className="text-white font-medium mb-2">Henüz flow yok</h3>
            <p className="text-gray-500 text-sm">Görsel drag & drop flow builder çok yakında</p>
          </div>
        ) : (
          <div className="space-y-3">
            {flowList.map((f: { id: string; name: string; isActive: boolean; triggerType: string }) => (
              <div key={f.id} className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-600/20 flex items-center justify-center">
                    <Zap className="w-4 h-4 text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-white font-medium text-sm">{f.name}</p>
                    <p className="text-xs text-gray-500">{f.triggerType}</p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded ${f.isActive ? "bg-green-500/10 text-green-400" : "bg-gray-800 text-gray-500"}`}>
                  {f.isActive ? "Aktif" : "Pasif"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
