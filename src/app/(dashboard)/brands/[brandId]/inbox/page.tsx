export const dynamic = "force-dynamic";
import { requireAuth } from "@/lib/auth";
import { db } from "@/lib/supabase";
import { notFound } from "next/navigation";
import { MessageSquare } from "lucide-react";

export default async function InboxPage({ params }: { params: Promise<{ brandId: string }> }) {
  const { brandId } = await params;
  const user = await requireAuth();

  const { data: brand } = await db
    .from("Brand")
    .select("id, name")
    .eq("id", brandId)
    .eq("userId", user.id)
    .maybeSingle();

  if (!brand) notFound();

  const { data: conversations } = await db
    .from("Conversation")
    .select("id, status, lastMessageAt, isRead, contactId")
    .eq("brandId", brandId)
    .order("lastMessageAt", { ascending: false })
    .limit(50);

  const convList = conversations ?? [];

  return (
    <div className="flex h-full">
      {/* Conversation list */}
      <div className="w-80 border-r border-gray-800 flex flex-col">
        <div className="px-4 py-3 border-b border-gray-800">
          <h2 className="text-sm font-semibold text-white">Inbox</h2>
          <p className="text-xs text-gray-500 mt-0.5">{brand.name}</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          {convList.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-6">
              <MessageSquare className="w-8 h-8 text-gray-700 mb-3" />
              <p className="text-gray-500 text-sm">Henüz mesaj yok</p>
              <p className="text-gray-600 text-xs mt-1">Instagram veya Facebook kanalı bağla</p>
            </div>
          ) : (
            convList.map((conv: {
              id: string;
              status: string;
              isRead: boolean;
              lastMessageAt: string | null;
              contactId: string;
            }) => (
              <div
                key={conv.id}
                className={`flex items-center gap-3 px-4 py-3 border-b border-gray-800/50 hover:bg-gray-800/50 cursor-pointer transition ${!conv.isRead ? "bg-indigo-600/5" : ""}`}
              >
                <div className="w-9 h-9 rounded-full bg-gray-700 flex items-center justify-center shrink-0 text-xs font-medium text-gray-300">
                  ?
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-white font-medium truncate">
                      Kullanıcı
                    </p>
                    <span className={`text-xs px-1.5 py-0.5 rounded shrink-0 ml-2 ${
                      conv.status === "BOT" ? "bg-blue-500/10 text-blue-400" :
                      conv.status === "HUMAN" ? "bg-green-500/10 text-green-400" :
                      conv.status === "PENDING" ? "bg-yellow-500/10 text-yellow-400" :
                      "bg-gray-800 text-gray-500"
                    }`}>
                      {conv.status}
                    </span>
                  </div>
                </div>
                {!conv.isRead && (
                  <div className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Message area */}
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <MessageSquare className="w-12 h-12 text-gray-700 mx-auto mb-4" />
          <p className="text-gray-400 font-medium">Bir konuşma seç</p>
          <p className="text-gray-600 text-sm mt-1">Sol taraftan bir konuşmayı seç</p>
        </div>
      </div>
    </div>
  );
}
