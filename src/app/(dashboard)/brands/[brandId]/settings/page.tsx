export const dynamic = "force-dynamic";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { Plus, CheckCircle, Unlink } from "lucide-react";

export default async function SettingsPage({ params }: { params: Promise<{ brandId: string }> }) {
  const { brandId } = await params;
  const user = await requireAuth();

  const { data: brand } = await db
    .from("Brand")
    .select("id, name, description")
    .eq("id", brandId)
    .eq("userId", user.id)
    .maybeSingle();

  if (!brand) notFound();

  const { data: channels } = await db
    .from("Channel")
    .select("id, platform, externalPageName, isActive, webhookVerified")
    .eq("brandId", brandId)
    .eq("isActive", true);

  const channelList = channels ?? [];
  const igChannel = channelList.find((c: { platform: string; isActive: boolean }) => c.platform === "INSTAGRAM" && c.isActive);
  const fbChannel = channelList.find((c: { platform: string; isActive: boolean }) => c.platform === "FACEBOOK" && c.isActive);

  return (
    <div className="p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Ayarlar</h1>
          <p className="text-gray-400 text-sm mt-1">{brand.name}</p>
        </div>

        {/* Channel connections */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-4">Kanal Bağlantıları</h2>
          <div className="space-y-3">
            {/* Instagram */}
            <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-xs">
                  IG
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Instagram DM</p>
                  {igChannel ? (
                    <p className="text-xs text-green-400">{igChannel.externalPageName}</p>
                  ) : (
                    <p className="text-xs text-gray-500">Bağlı değil</p>
                  )}
                </div>
              </div>
              {igChannel ? (
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1.5 text-green-400 text-xs"><CheckCircle className="w-4 h-4" />Bağlı</span>
                  <form method="POST" action="/api/auth/meta/disconnect">
                    <input type="hidden" name="channelId" value={igChannel.id} />
                    <input type="hidden" name="brandId" value={brandId} />
                    <button type="submit" className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-400 transition px-2 py-1 rounded-lg hover:bg-red-500/10">
                      <Unlink className="w-3 h-3" />Kes
                    </button>
                  </form>
                </div>
              ) : (
                <a href={`/api/auth/meta/connect?brandId=${brandId}`} className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition">
                  <Plus className="w-3.5 h-3.5" />
                  Bağla
                </a>
              )}
            </div>

            {/* Facebook */}
            <div className="flex items-center justify-between p-4 bg-gray-800/50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xs">
                  FB
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Facebook Messenger</p>
                  {fbChannel ? (
                    <p className="text-xs text-green-400">{fbChannel.externalPageName}</p>
                  ) : (
                    <p className="text-xs text-gray-500">Bağlı değil</p>
                  )}
                </div>
              </div>
              {fbChannel ? (
                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-1.5 text-green-400 text-xs"><CheckCircle className="w-4 h-4" />Bağlı</span>
                  <form method="POST" action="/api/auth/meta/disconnect">
                    <input type="hidden" name="channelId" value={fbChannel.id} />
                    <input type="hidden" name="brandId" value={brandId} />
                    <button type="submit" className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-400 transition px-2 py-1 rounded-lg hover:bg-red-500/10">
                      <Unlink className="w-3 h-3" />Kes
                    </button>
                  </form>
                </div>
              ) : (
                <a href={`/api/auth/meta/connect?brandId=${brandId}`} className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium px-3 py-1.5 rounded-lg transition">
                  <Plus className="w-3.5 h-3.5" />
                  Bağla
                </a>
              )}
            </div>
          </div>

          <div className="mt-4 p-3 bg-yellow-500/5 border border-yellow-500/20 rounded-lg">
            <p className="text-xs text-yellow-400">
              Kanal bağlamak için Meta Developer hesabı ve uygulama ID gereklidir. Settings &gt; Meta API kısmına uygulama bilgilerini gir.
            </p>
          </div>
        </div>

        {/* Brand info */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-white mb-4">Marka Bilgileri</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">Marka Adı</label>
              <div className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white text-sm">
                {brand.name}
              </div>
            </div>
            {brand.description && (
              <div>
                <label className="block text-xs text-gray-500 mb-1">Açıklama</label>
                <div className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-gray-300 text-sm">
                  {brand.description}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
