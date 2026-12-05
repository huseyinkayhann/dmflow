export const dynamic = "force-dynamic";
import { requireAuth } from "@/lib/auth";
import { getSession } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";

export default async function ConnectPage({ params }: { params: Promise<{ brandId: string }> }) {
  const { brandId } = await params;
  await requireAuth();

  const session = await getSession();
  const pending = session.metaPending;

  if (!pending || pending.brandId !== brandId) {
    redirect(`/brands/${brandId}/settings`);
  }

  const { pages } = pending;

  return (
    <div className="p-8">
      <div className="max-w-xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-2">Sayfa Seç</h1>
        <p className="text-gray-400 text-sm mb-6">
          Hangi Facebook sayfasını ve bağlı Instagram hesabını bağlamak istiyorsun?
        </p>

        <div className="space-y-3">
          {pages.map((page) => (
            <form key={page.id} method="POST" action="/api/auth/meta/save-channel">
              <input type="hidden" name="pageId" value={page.id} />
              <input type="hidden" name="brandId" value={brandId} />
              <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-white font-medium text-sm">{page.name}</p>
                  {page.ig && (
                    <p className="text-xs text-indigo-400 mt-0.5">
                      Instagram: @{page.ig.name}
                    </p>
                  )}
                  {!page.ig && (
                    <p className="text-xs text-gray-500 mt-0.5">Instagram bağlı değil</p>
                  )}
                </div>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium px-4 py-2 rounded-lg transition"
                >
                  Bağla
                </button>
              </div>
            </form>
          ))}
        </div>

        <a
          href={`/brands/${brandId}/settings`}
          className="block text-center text-xs text-gray-600 hover:text-gray-400 mt-6 transition"
        >
          İptal
        </a>
      </div>
    </div>
  );
}
