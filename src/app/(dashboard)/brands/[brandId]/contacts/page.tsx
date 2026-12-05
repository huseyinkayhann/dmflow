export const dynamic = "force-dynamic";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { Users } from "lucide-react";

export default async function ContactsPage({ params }: { params: Promise<{ brandId: string }> }) {
  const { brandId } = await params;
  const user = await requireAuth();

  const { data: brand } = await db
    .from("Brand")
    .select("id, name")
    .eq("id", brandId)
    .eq("userId", user.id)
    .maybeSingle();

  if (!brand) notFound();

  const { data: contacts } = await db
    .from("Contact")
    .select("id, displayName, username, platform, createdAt, isOptedOut")
    .eq("brandId", brandId)
    .order("createdAt", { ascending: false })
    .limit(100);

  const contactList = contacts ?? [];

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Contacts</h1>
          <p className="text-gray-400 text-sm mt-1">{brand.name} — {contactList.length} kişi</p>
        </div>

        {contactList.length === 0 ? (
          <div className="text-center py-24 border border-dashed border-gray-800 rounded-2xl">
            <Users className="w-10 h-10 text-gray-700 mx-auto mb-4" />
            <h3 className="text-white font-medium mb-2">Henüz contact yok</h3>
            <p className="text-gray-500 text-sm">DM aldıkça contactlar otomatik eklenir</p>
          </div>
        ) : (
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-800">
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Kişi</th>
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Platform</th>
                  <th className="text-left text-xs text-gray-500 font-medium px-4 py-3">Durum</th>
                </tr>
              </thead>
              <tbody>
                {contactList.map((c: { id: string; displayName: string | null; username: string | null; platform: string; isOptedOut: boolean }) => (
                  <tr key={c.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-gray-700 flex items-center justify-center text-xs text-gray-300">
                          {(c.displayName || c.username || "?")[0].toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm text-white">{c.displayName || c.username || "Bilinmiyor"}</p>
                          {c.username && <p className="text-xs text-gray-500">@{c.username}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-gray-400">{c.platform}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded ${c.isOptedOut ? "bg-red-500/10 text-red-400" : "bg-green-500/10 text-green-400"}`}>
                        {c.isOptedOut ? "Opt-out" : "Aktif"}
                      </span>
                    </td>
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
