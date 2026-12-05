export const dynamic = "force-dynamic";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { BarChart2, MessageSquare, Users, Bot, Clock } from "lucide-react";

export default async function AnalyticsPage({ params }: { params: Promise<{ brandId: string }> }) {
  const { brandId } = await params;
  const user = await requireAuth();

  const { data: brand } = await db
    .from("Brand")
    .select("id, name")
    .eq("id", brandId)
    .eq("userId", user.id)
    .maybeSingle();

  if (!brand) notFound();

  // Get last 7 days snapshots
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const { data: snapshots } = await db
    .from("AnalyticsSnapshot")
    .select("*")
    .eq("brandId", brandId)
    .gte("date", sevenDaysAgo.toISOString().split("T")[0])
    .order("date", { ascending: false });

  const snapshotList = snapshots ?? [];

  const totals = snapshotList.reduce(
    (acc: { messages: number; contacts: number; aiReplies: number }, s: { messagesIn: number; messagesOut: number; newContacts: number; aiReplies: number }) => ({
      messages: acc.messages + s.messagesIn + s.messagesOut,
      contacts: acc.contacts + s.newContacts,
      aiReplies: acc.aiReplies + s.aiReplies,
    }),
    { messages: 0, contacts: 0, aiReplies: 0 }
  );

  const stats = [
    { label: "Toplam Mesaj (7g)", value: totals.messages, icon: MessageSquare, color: "text-blue-400" },
    { label: "Yeni Contact (7g)", value: totals.contacts, icon: Users, color: "text-green-400" },
    { label: "AI Yanıt (7g)", value: totals.aiReplies, icon: Bot, color: "text-purple-400" },
  ];

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Analitik</h1>
          <p className="text-gray-400 text-sm mt-1">{brand.name} — Son 7 gün</p>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <stat.icon className={`w-4 h-4 ${stat.color}`} />
                <p className="text-xs text-gray-500">{stat.label}</p>
              </div>
              <p className="text-2xl font-bold text-white">{stat.value}</p>
            </div>
          ))}
        </div>

        {snapshotList.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-gray-800 rounded-2xl">
            <BarChart2 className="w-10 h-10 text-gray-700 mx-auto mb-4" />
            <p className="text-gray-500 text-sm">Henüz analitik veri yok</p>
            <p className="text-gray-600 text-xs mt-1">Veriler günlük olarak güncellenir</p>
          </div>
        ) : (
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Tarih</th>
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Mesaj Gelen</th>
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Mesaj Giden</th>
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">AI Yanıt</th>
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Yeni Contact</th>
                </tr>
              </thead>
              <tbody>
                {snapshotList.map((s: { id: string; date: string; messagesIn: number; messagesOut: number; aiReplies: number; newContacts: number }) => (
                  <tr key={s.id} className="border-b border-gray-800/50">
                    <td className="px-4 py-3 text-sm text-white">{s.date}</td>
                    <td className="px-4 py-3 text-sm text-gray-300">{s.messagesIn}</td>
                    <td className="px-4 py-3 text-sm text-gray-300">{s.messagesOut}</td>
                    <td className="px-4 py-3 text-sm text-purple-400">{s.aiReplies}</td>
                    <td className="px-4 py-3 text-sm text-green-400">{s.newContacts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
