export const dynamic = "force-dynamic";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { Radio, Plus } from "lucide-react";

export default async function BroadcastsPage({ params }: { params: Promise<{ brandId: string }> }) {
  const { brandId } = await params;
  const user = await requireAuth();

  const { data: brand } = await db
    .from("Brand")
    .select("id, name")
    .eq("id", brandId)
    .eq("userId", user.id)
    .maybeSingle();

  if (!brand) notFound();

  const { data: broadcasts } = await db
    .from("Broadcast")
    .select("id, name, status, totalCount, sentCount, scheduledAt, sentAt, createdAt")
    .eq("brandId", brandId)
    .order("createdAt", { ascending: false });

  const broadcastList = broadcasts ?? [];

  const statusColors: Record<string, string> = {
    DRAFT: "bg-gray-800 text-gray-400",
    SCHEDULED: "bg-blue-500/10 text-blue-400",
    SENDING: "bg-yellow-500/10 text-yellow-400",
    SENT: "bg-green-500/10 text-green-400",
    PAUSED: "bg-orange-500/10 text-orange-400",
    FAILED: "bg-red-500/10 text-red-400",
  };

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white">Broadcast</h1>
            <p className="text-gray-400 text-sm mt-1">{brand.name} — Toplu mesaj kampanyaları</p>
          </div>
          <button className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium px-4 py-2 rounded-lg transition">
            <Plus className="w-4 h-4" />
            Yeni Kampanya
          </button>
        </div>

        {broadcastList.length === 0 ? (
          <div className="text-center py-24 border border-dashed border-gray-800 rounded-2xl">
            <Radio className="w-10 h-10 text-gray-700 mx-auto mb-4" />
            <h3 className="text-white font-medium mb-2">Henüz kampanya yok</h3>
            <p className="text-gray-500 text-sm">Toplu mesaj kampanyaları oluştur</p>
          </div>
        ) : (
          <div className="space-y-3">
            {broadcastList.map((b: { id: string; name: string; status: string; totalCount: number; sentCount: number }) => (
              <div key={b.id} className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-4 flex items-center justify-between">
                <div>
                  <p className="text-white font-medium text-sm">{b.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{b.sentCount}/{b.totalCount} gönderildi</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded ${statusColors[b.status] || "bg-gray-800 text-gray-500"}`}>
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
